#!/usr/bin/env node
/**
 * Builder-B runner (scenes 4-7). Bakes art/3d/scenes/b/<name>.py in Blender, then unlit + dedup/prune/weld
 * + KTX2 + meshopt into public/3d/b/<name>.glb (desktop) and <name>-mobile.glb, and writes
 * public/3d/b/assets.json (files, bytes, tris, screen meshes, suggested transforms).
 * Does not touch the shared art/3d/build.mjs or public/3d/manifest.json.
 *   node art/3d/scenes/b/build.mjs [--only=phones,graph] [--skip-blender] [--samples=192]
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
const OUT = path.resolve(HERE, '../../out');
const PUB = path.join(REPO, 'public', '3d', 'b');
const argv = process.argv.slice(2);
const opt = (k, d = '') => (argv.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=')[1];
const BUDGET = { desktop: 2.5e6, mobile: 1.0e6 };

const ASSETS = {
  phones: { scene: 4, bake: 2048, tiers: { desktop: [2048, 'etc1s'], mobile: [1024, 'etc1s'] } }, // 2x2 atlas: four models, each at the old per-phone density
  graph: { scene: 5, bake: 2048, tiers: { desktop: [1024, 'etc1s'], mobile: [512, 'etc1s'] } },
  ralhr: { scene: 6, bake: 2048, tiers: { desktop: [2048, 'etc1s'], mobile: [1024, 'etc1s'] } },
  system: { scene: 7, bake: 2048, tiers: { desktop: [2048, 'etc1s'], mobile: [1024, 'etc1s'] } },
};

// Runtime hints. Units: metres, glTF space (+Y up, camera looks down -Z). Screens: texture.flipY = false.
const r3 = (v) => Math.round(v * 1000) / 1000;
const phoneLine = [0, 1, 2, 3, 4].map((k) => {
  const t = k / 4;
  return { pos: [r3(-2.2 + 3.4 * t), r3(0.35 * Math.sin(t * Math.PI) - 0.1), r3(-7 + 7.6 * t)], rotY: r3(0.75 - 1.15 * t), rotZ: r3(0.14 * (1 - t)) };
});
const graphNodes = Array.from({ length: 14 }, (_, i) => ({
  pos: [r3(2.4 * Math.sin(i * 1.7)), r3(1.3 * Math.cos(i * 1.3)), r3(-2.3 * i)], glyph: ['Mail', 'Chat', 'Sheet', 'Person'][i % 4],
}));
const graphEdges = [...Array.from({ length: 13 }, (_, i) => [i, i + 1]), ...[0, 2, 4, 6, 8, 10].map((i) => [i, i + 3])];
// Cards rise in an arc out of the monitor and stack mid-air, staying left of the right-hand copy column.
const cards = Array.from({ length: 12 }, (_, k) => {
  const t = k / 11;
  return { pos: [r3(-0.55 + 1.25 * t), r3(-0.35 + 1.45 * Math.sin(t * 1.35)), r3(-0.7 + 1.1 * t)], rotY: r3(0.35 - 0.6 * t), rotZ: r3(0.1 * Math.sin(k * 1.3)) };
});
const PAYSLIP = { shot: 'shots/hr-payslip-1024', repeat: [0.318, 0.68], offset: [0.198, 0.32] };
const HR_TINT = [0.5, 0.46, 0.6]; // RAL HR UI is a light theme: multiply so it never reads as a white screen (any hr-* shot)

const LAYOUT = {
  phones: {
    instance: 'Four models S4_P0..S4_P3 (iPhone, Galaxy S, Pixel, Galaxy Z Flip looks), each with _Screen, _Cam, _Dot, all centred on the origin: one model per S4 phone (plain meshes); S6 reuses S4_P1',
    screens: { S4_P0_Screen: { aspect: '390x844 (S4_P3: 22:9, cover-fit)', shots: ['hr-mobile-pay-780', 'palmandplate-mobile-hero-780', 'yellowsports-mobile-hero-780', 'knightsgate-mobile-hero-780', 'letterlock-mobile-hero-780'], tintHr: HR_TINT } },
    transforms: phoneLine, camera: { pos: [0.6, -0.7, 4.4], lookAt: [0, 0.35, -1.5], fovDeg: 38 },
    notes: 'Spiral line toward camera, nearest phone large and sharp on the right, low camera looking up. Mint dot pulses (emissive), screen tint 0.9.',
  },
  graph: {
    instance: 'S5_Node x nodes; S5_Glyph_<type> on top of each node (same matrix); S5_Tube + S5_TubeCore per edge',
    tube: 'Axis +Y, base at origin, length 1: position = a, quaternion (0,1,0)->(b-a), scale (1,|b-a|,1). TubeCore UV v runs along the tube: scroll v for the mint pulse',
    screens: {}, nodes: graphNodes, edges: graphEdges, camera: { ride: 'edge 0->1->2 spline, 24mm (fov ~53 deg), 0.4 above the tube' },
    notes: 'Glyphs are custom strokes (mail, chat, sheet, person), not brand logos. Tube glass: transparent, opacity ~0.35.',
  },
  ralhr: {
    instance: 'S6_Card + S6_Card_Screen share one local frame: InstancedMesh x12 (or 2x12 for two arcs)',
    screens: {
      S6_Monitor_Screen: { aspect: '1440x900', shots: ['hr-payroll-2048', 'hr-dashboard-2048'], tint: HR_TINT },
      S6_Card_Screen: { aspect: '3:4', ...PAYSLIP, tint: HR_TINT },
    },
    transforms: { desk: { pos: [-1.55, -0.85, -0.9], rotY: 0.5 }, cards },
    phone: 'Reuse scenes 4 S4_P1 with hr-mobile-pay-780 on the screen',
    notes: 'Monitor three-quarter on the left, cards arc out to the right; keep cards out of the copy column. Card glass: transparent, opacity ~0.9.',
  },
  system: {
    instance: 'Single static mesh S7_City + overlays. S7_Mark emissive: fade it in to "light" the mark. S7_Path UV v runs 0 (start) to 1 (centre): scroll a pulse along it',
    screens: {
      S7_Screen_Laptop: { aspect: '1.6', shots: ['knightsgate-desktop-hero-2048'] },
      S7_Screen_Phone0: { aspect: '390x844', shots: ['palmandplate-mobile-hero-780'] },
      S7_Screen_Phone1: { aspect: '390x844', shots: ['letterlock-mobile-hero-780'] },
      S7_Screen_Phone2: { aspect: '390x844', shots: ['custompc-mobile-hero-780'] },
      S7_Screen_Phone3: { aspect: '390x844', shots: ['hr-mobile-pay-780'] },
      S7_Screen_HR: { aspect: '1440x900', shots: ['hr-dashboard-2048'], tint: HR_TINT },
      S7_Screen_Card0: { aspect: '3:4', ...PAYSLIP, tint: HR_TINT },
      S7_Screen_Card1: { aspect: '3:4', ...PAYSLIP, tint: HR_TINT },
      S7_Screen_Card2: { aspect: '3:4', ...PAYSLIP, tint: HR_TINT },
    },
    camera: { from: { pos: [0, 3.2, 11.5], lookAt: [0, 0, 0] }, to: { pos: [0, 17.5, 0.01], lookAt: [0, 0, 0] }, fovDeg: 27, note: 'rising crane to top-down, 50mm, tilt-shift blur at the frame edges' },
    notes: 'Round organic disc + spiral path + night city: deliberately not a chip (no square centre, no orthogonal traces).',
  },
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
  fs.mkdirSync(path.join(OUT, 'logs'), { recursive: true });
  const t0 = Date.now();
  const sizes = [...new Set(Object.values(ASSETS[name].tiers).map((t) => t[0]))].join(',');
  const r = spawnSync(blender, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', path.join(HERE, `${name}.py`),
    '--', `size=${ASSETS[name].bake}`, `sizes=${sizes}`, `samples=${opt('samples', '192')}`], { encoding: 'utf8', maxBuffer: 64 << 20 });
  fs.writeFileSync(path.join(OUT, 'logs', `b_${name}.log`), `${r.stdout}\n${r.stderr}`);
  if (r.status !== 0) throw new Error(`blender ${name} failed (art/3d/out/logs/b_${name}.log)`);
  for (const l of r.stdout.split('\n')) if (l.startsWith('[ral3d]')) console.log('  ' + l.trim().slice(0, 160));
  console.log(`  blender ${name}: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

const ktx = (codec, size) => (codec === 'uastc'
  ? toktx({ mode: Mode.UASTC, level: 2, rdo: true, rdoLambda: 2, zstd: 18, filter: 'lanczos4' })
  : toktx({ mode: Mode.ETC1S, quality: 200, compression: 2, filter: 'lanczos4' })); // tiers are downscaled in Blender (export_tiers)

async function main() {
  await MeshoptEncoder.ready;
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const names = opt('only') ? opt('only').split(',') : Object.keys(ASSETS);
  const blender = findBlender();
  fs.mkdirSync(PUB, { recursive: true });
  const jsonPath = path.join(PUB, 'assets.json');
  const out = fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, 'utf8')) : { scenes: {} };

  for (const name of names) {
    console.log(`> ${name}`);
    if (!argv.includes('--skip-blender')) bake(name, blender);
    const entry = { scene: ASSETS[name].scene, files: {}, ...LAYOUT[name] };
    for (const [tier, [size, codec]] of Object.entries(ASSETS[name].tiers)) {
      const doc = await io.read(path.join(OUT, 'raw', `${name}@${size}.glb`));
      const unlit = doc.createExtension(KHRMaterialsUnlit);
      for (const m of doc.getRoot().listMaterials()) {
        m.setExtension('KHR_materials_unlit', unlit.createUnlit()).setMetallicFactor(0).setRoughnessFactor(1);
      }
      await doc.transform(dedup(), prune({ keepAttributes: true }), weld(), ktx(codec, size), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
      const file = tier === 'desktop' ? `${name}.glb` : `${name}-${tier}.glb`;
      await io.write(path.join(PUB, file), doc);
      let tris = 0;
      for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) tris += (p.getIndices()?.getCount() ?? 0) / 3;
      entry.files[tier] = { file: `3d/b/${file}`, bytes: fs.statSync(path.join(PUB, file)).size, texture: size, codec, tris };
      entry.meshes = doc.getRoot().listNodes().map((n) => n.getName()).filter(Boolean);
      console.log(`  ${file}: ${(entry.files[tier].bytes / 1024).toFixed(0)} KB, ${tris} tris`);
    }
    if (name === 'system' && fs.existsSync(path.join(OUT, 'system_stations.json'))) {
      entry.islands = JSON.parse(fs.readFileSync(path.join(OUT, 'system_stations.json'), 'utf8'))
        .map((s) => ({ ...s, pos: s.pos.map(r3), rotY: r3(s.rotY) }));
    }
    out.scenes[name] = entry;
  }
  out.totals = {};
  for (const tier of ['desktop', 'mobile']) {
    const bytes = Object.values(out.scenes).reduce((s, e) => s + (e.files[tier]?.bytes ?? 0), 0);
    out.totals[tier] = { bytes, budget: BUDGET[tier], ok: bytes <= BUDGET[tier] };
    console.log(`TOTAL ${tier}: ${(bytes / 1e6).toFixed(2)} MB / ${BUDGET[tier] / 1e6} MB ${bytes <= BUDGET[tier] ? 'OK' : 'OVER'}`);
  }
  out.basis = '3d/basis/ (shared transcoder from the main build)';
  fs.writeFileSync(jsonPath, JSON.stringify(out, null, 1));
}

main().catch((e) => { console.error(e); process.exit(1); });
