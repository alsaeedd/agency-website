#!/usr/bin/env node
/**
 * Kit A (journey scenes 0-3 + the glass logo): Blender bake -> raw GLB per tier -> gltf-transform
 * (unlit, dedup/prune/weld, KTX2, meshopt) -> public/3d/a/ + public/3d/a/assets.json.
 * Does not touch the shared art/3d/build.mjs or public/3d/manifest.json (the integrator wires those).
 *
 *   node art/3d/scenes/a/build.mjs                    all kit A assets
 *   node art/3d/scenes/a/build.mjs --only=laptop,logo
 *   node art/3d/scenes/a/build.mjs --skip-blender     recompress art/3d/out/a/raw only
 *   node art/3d/scenes/a/build.mjs --samples=256      bake quality (default 160, GPU)
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRMaterialsUnlit } from '@gltf-transform/extensions';
import { dedup, prune, weld, meshopt } from '@gltf-transform/functions';
import { toktx, Mode } from '@gltf-transform/cli';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../../..');
const OUT = path.join(REPO, 'art', '3d', 'out', 'a');
const RAW = path.join(OUT, 'raw');
const LOGS = path.join(OUT, 'logs');
const PUB = path.join(REPO, 'public', '3d', 'a');
const argv = process.argv.slice(2);
const flag = (k) => argv.includes(`--${k}`);
const opt = (k, d) => (argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;

const E = 'etc1s', U = 'uastc';
const TALL = 'tall full-page shot: texture.repeat.y = 900 / shotHeight, scroll offset.y from 0 to 1 - repeat.y (flipY=false)';
// Blender (x, y, z) -> glTF (x, z, -y). Desk bake positions, so runtime shadows/spill line up.
const DESK_LAYOUT = {
  monitors: [[-15, 0, -1.6], [-7, 0, -1.6], [1, 0, -1.6]].map((position) => ({ asset: 'monitor', position })),
  laptop: { asset: 'laptop', position: [9.5, 0, 0.4], rotation: [0, -0.1396, 0] },
  phone: { asset: 'phone', position: [13.4, 0.039, 2.0], rotation: [-1.5708, 0.3491, 0], order: 'YXZ', note: 'lying flat, screen up' },
};
const ASSETS = {
  slab: { scene: 0, codec: [E, E], screens: [{ mesh: 'Slab_Text', aspect: 14, use: 'canvas texture with the typed prompt, transparent, additive' }],
    transform: { position: [0, 0, 0], scale: 1 }, notes: 'Slab_Caret is mint: blink its visibility. Slab_Floor carries the baked glow pool and fades to #0c0715; mirror the slab below it for the reflection.' },
  tunnel: { scene: 1, codec: [U, U], screens: [],
    transform: { position: [0, 0, 0], scale: 2.4 }, notes: 'meshopt quantization keeps a scale on each node: bake node.matrixWorld into the geometry before instancing. InstancedMesh kit:~120 Tunnel_Ring (radius 1 around +Z, random roll) every 0.5 units down -Z, ~360 Tunnel_Node. Unlit, additive; pulses via setColorAt. 1 in ~50 nodes may go mint (#4af5c0, live only).' },
  blueprint: { scene: 2, codec: [U, U], screens: [],
    cells: [0, 1, 2, 3, 4, 5].map((k) => ({ id: ['landing', 'dashboard', 'cards', 'mobile', 'form', 'table'][k], offset: [(k % 2) * 0.5, Math.floor(k / 2) * 0.3125], repeat: [1, 1] })),
    transform: { position: [0, 0, 0], scale: 1 }, notes: 'Blueprint_Panel UVs cover cell 0; other cells via texture.offset (glTF UV, flipY=false). Additive + DoubleSide, black is clear.' },
  laptop: { scene: 2, also: [3], codec: [E, E], screens: [{ mesh: 'Laptop_Screen', aspect: 1.6, use: 'desktop hero 1440x900 (or ' + TALL + ')' }],
    transform: { position: [0, 0, 0], scale: 1 }, notes: 'Laptop_Lid pivots on the hinge: rotation.x 0 = closed, baked open. Laptop_Wire + Laptop_LidWire are LINES for the scene 2 blueprint wipe (clip solid vs wire with a moving plane); hide them in scene 3.' },
  monitor: { scene: 3, codec: [E, E], screens: [{ mesh: 'Monitor_Screen', aspect: 1.6, use: 'desktop hero 1440x900 or ' + TALL }],
    transform: { position: [0, 0, 0], scale: 1 }, notes: 'Reuse one GLB for all three monitors (clone, share geometry + texture).' },
  desk: { scene: 3, codec: [E, E], screens: [], layout: DESK_LAYOUT,
    transform: { position: [0, 0, 0], scale: 1 }, notes: 'Desk top surface is y = 0; shadows, AO and screen spill of the layout below are baked in.' },
  phone: { scene: 3, codec: [E, E], screens: [{ mesh: 'Phone_Screen', aspect: 390 / 844, use: 'mobile 390x844' }],
    transform: { position: [0, 0, 0], scale: 1 }, notes: 'Upright, screen faces +Z. Desk pose in desk.layout.phone.' },
  logo: { scene: 7, codec: [U, E], screens: [],
    transform: { position: [0, 0, 0], scale: 1 }, notes: 'Deep dark glass RAL mark (proof-asset fix). Not part of the scene 0-3 budget.' },
};

const LOCAL = process.env.LOCALAPPDATA || '';
function findBlender() {
  if (process.env.BLENDER_BIN) return process.env.BLENDER_BIN;
  for (const root of [path.join(LOCAL, 'Programs', 'Blender'), 'C:/Program Files/Blender Foundation']) {
    if (!fs.existsSync(root)) continue;
    for (const d of fs.readdirSync(root).sort().reverse()) {
      const exe = path.join(root, d, 'blender.exe');
      if (fs.existsSync(exe)) return exe;
    }
  }
  return 'blender';
}
for (const bin of [path.join(LOCAL, 'Programs', 'KTX-Software', 'app', 'bin'), 'C:/Program Files/KTX-Software/bin']) {
  if (fs.existsSync(bin)) process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;
}

function bake(name, blender) {
  const t0 = Date.now();
  const r = spawnSync(blender, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', path.join(HERE, `${name}.py`), '--', `samples=${opt('samples', '160')}`],
    { encoding: 'utf8', maxBuffer: 64 << 20 });
  fs.writeFileSync(path.join(LOGS, `${name}.log`), `${r.stdout}\n${r.stderr}`);
  for (const l of (r.stdout || '').split('\n')) if (l.startsWith('[ral3d]')) console.log('  ' + l.trim());
  if (r.status !== 0) throw new Error(`blender ${name} failed (art/3d/out/a/logs/${name}.log)`);
  console.log(`  blender ${name}: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

const ktx = (c) => c === U
  ? toktx({ mode: Mode.UASTC, level: 2, rdo: true, rdoLambda: 2, zstd: 18, filter: 'lanczos4' })
  : toktx({ mode: Mode.ETC1S, quality: 200, compression: 2, filter: 'lanczos4' });

async function main() {
  await MeshoptEncoder.ready;
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const names = opt('only', '') ? opt('only').split(',') : Object.keys(ASSETS);
  const blender = findBlender();
  for (const d of [PUB, LOGS, RAW]) fs.mkdirSync(d, { recursive: true });
  const jPath = path.join(PUB, 'assets.json');
  const prev = fs.existsSync(jPath) ? JSON.parse(fs.readFileSync(jPath, 'utf8')).assets || {} : {};
  const failed = [];

  for (const name of names) {
    console.log(`> ${name}`);
    try {
      if (!flag('skip-blender')) bake(name, blender);
      const { codec, ...meta } = ASSETS[name];
      const entry = { ...meta, files: {}, bytes: {}, tris: {}, lines: {}, textures: {} };
      for (const [i, tier] of ['desktop', 'mobile'].entries()) {
        const doc = await io.read(path.join(RAW, `${name}@${tier}.glb`));
        const unlit = doc.createExtension(KHRMaterialsUnlit);
        for (const m of doc.getRoot().listMaterials()) m.setExtension('KHR_materials_unlit', unlit.createUnlit()).setMetallicFactor(0).setRoughnessFactor(1);
        const tex = doc.getRoot().listTextures().map((t) => t.getSize()?.join('x')).filter(Boolean);
        // keepAttributes: screen UVs have no texture in the file (swapped at runtime) and must survive prune.
        await doc.transform(dedup(), prune({ keepAttributes: true }), weld(), ktx(codec[i]), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
        const file = tier === 'desktop' ? `${name}.glb` : `${name}-mobile.glb`;
        await io.write(path.join(PUB, file), doc);
        let tris = 0, lines = 0;
        for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
          const n = p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount();
          if (p.getMode() === 4) tris += n / 3; else if (p.getMode() === 1) lines += n / 2;
        }
        entry.files[tier] = `/3d/a/${file}`;
        entry.bytes[tier] = fs.statSync(path.join(PUB, file)).size;
        entry.tris[tier] = tris;
        entry.lines[tier] = lines;
        entry.textures[tier] = tex.map((s) => `${s} ${codec[i]}`);
        entry.nodes = doc.getRoot().listNodes().filter((n) => n.getMesh()).map((n) => n.getName());
        console.log(`  ${file}: ${(entry.bytes[tier] / 1024).toFixed(0)} KB, ${tris} tris, ${lines} lines, ${entry.textures[tier].join(' + ')}`);
      }
      prev[name] = entry;
    } catch (e) {
      console.error(`  FAILED ${name}: ${e.message}`);
      failed.push(name);
    }
  }
  const total = (filter) => Object.fromEntries(['desktop', 'mobile'].map((t) => [t, Object.entries(prev).filter(([, a]) => filter(a)).reduce((s, [, a]) => s + (a.bytes?.[t] || 0), 0)]));
  const out = {
    kit: 'a', units: '1 unit = 10 cm, glTF Y-up, fronts face +Z', basis: '/3d/basis/', shots: '/shots/manifest.json',
    screenRule: 'Screens are unlit MeshBasicMaterial, map.flipY = false, sRGB, colour ~0xe6e6e6 so shots never read as white. ' + TALL,
    budget: { scenes0to3: { desktop: 2.5e6, mobile: 1e6 } },
    totals: { scenes0to3: total((a) => a.scene <= 3), all: total(() => true) },
    assets: prev,
  };
  fs.writeFileSync(jPath, JSON.stringify(out, null, 2) + '\n');
  const t = out.totals.scenes0to3;
  console.log(`scenes 0-3: desktop ${(t.desktop / 1e6).toFixed(2)} MB / 2.5, mobile ${(t.mobile / 1e6).toFixed(2)} MB / 1.0`);
  if (failed.length) { console.error(`failed: ${failed.join(', ')}`); process.exit(1); }
}

main().catch((e) => { console.error(e); process.exit(1); });
