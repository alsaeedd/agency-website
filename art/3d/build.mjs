#!/usr/bin/env node
/**
 * RAL 3D build: Blender (procedural model + Cycles bake + raw GLB) -> gltf-transform
 * (unlit baked materials, meshopt geometry, KTX2 textures per tier) -> public/3d/.
 *
 *   npm run build:3d                    all assets, bake + compress
 *   npm run build:3d -- --skip-blender  recompress existing art/3d/out/raw/*.glb only
 *   npm run build:3d -- --only=logo     one asset
 *   npm run build:3d -- --samples=256   bake quality (default 128, GPU)
 *
 * Needs: Blender 4.2+ (BLENDER_BIN or auto-found), KTX-Software 4.4+ (`ktx` on PATH or auto-found).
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
const REPO = path.resolve(HERE, '../..');
const RAW = path.join(HERE, 'out', 'raw');
const LOGS = path.join(HERE, 'out', 'logs');
const PUB = path.join(REPO, 'public', '3d');
const argv = process.argv.slice(2);
const flag = (k) => argv.includes(`--${k}`);
const opt = (k, d) => (argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;

// The logo is the hero: UASTC on desktop (no banding on its glow gradients). Everything else ETC1S.
const ASSETS = {
  logo: { bake: 2048, tiers: { desktop: { size: 1024, codec: 'uastc' }, mobile: { size: 512, codec: 'etc1s' } } },
  laptop: { bake: 2048, tiers: { desktop: { size: 2048, codec: 'etc1s' }, mobile: { size: 1024, codec: 'etc1s' } } },
  phone: { bake: 2048, tiers: { desktop: { size: 1024, codec: 'etc1s' }, mobile: { size: 512, codec: 'etc1s' } } },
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

function bakeAsset(name, blender) {
  fs.mkdirSync(LOGS, { recursive: true });
  const t0 = Date.now();
  const r = spawnSync(blender, ['-b', '--factory-startup', '--python-exit-code', '1',
    '-P', path.join(HERE, 'blender', `${name}.py`), '--', `size=${ASSETS[name].bake}`, `sizes=${[...new Set(Object.values(ASSETS[name].tiers).map((t) => t.size))].join(',')}`, `samples=${opt('samples', '128')}`],
  { encoding: 'utf8', maxBuffer: 64 << 20 });
  fs.writeFileSync(path.join(LOGS, `${name}.log`), `${r.stdout}\n${r.stderr}`);
  if (r.status !== 0) throw new Error(`blender ${name} failed (see art/3d/out/logs/${name}.log)`);
  for (const l of r.stdout.split('\n')) if (l.startsWith('[ral3d]')) console.log('  ' + l.trim());
  console.log(`  blender ${name}: ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

const ktx = (c, size) => c === 'uastc'
  ? toktx({ mode: Mode.UASTC, level: 2, rdo: true, rdoLambda: 2, zstd: 18, filter: 'lanczos4' })
  : toktx({ mode: Mode.ETC1S, quality: 200, compression: 2, filter: 'lanczos4' });

async function main() {
  await MeshoptEncoder.ready;
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const names = opt('only', '') ? opt('only').split(',') : Object.keys(ASSETS);
  const blender = findBlender();
  fs.mkdirSync(PUB, { recursive: true });
  const manPath = path.join(PUB, 'manifest.json');
  const manifest = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : {};

  for (const name of names) {
    console.log(`> ${name}`);
    if (!flag('skip-blender')) bakeAsset(name, blender);
    manifest[name] = {};
    for (const [tier, { size, codec }] of Object.entries(ASSETS[name].tiers)) {
      const doc = await io.read(path.join(RAW, `${name}@${size}.glb`));
      const unlit = doc.createExtension(KHRMaterialsUnlit);
      for (const m of doc.getRoot().listMaterials()) {
        m.setExtension('KHR_materials_unlit', unlit.createUnlit()).setMetallicFactor(0).setRoughnessFactor(1);
      }
      // keepAttributes: screen UVs have no texture in the file (swapped at runtime) and must survive prune.
      await doc.transform(dedup(), prune({ keepAttributes: true }), weld(), ktx(codec, size), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
      const file = tier === 'desktop' ? `${name}.glb` : `${name}-${tier}.glb`;
      await io.write(path.join(PUB, file), doc);
      let tris = 0;
      for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) tris += (p.getIndices()?.getCount() ?? 0) / 3;
      const bytes = fs.statSync(path.join(PUB, file)).size;
      const meshes = doc.getRoot().listNodes().filter((n) => n.getMesh()).map((n) => n.getName());
      manifest[name][tier] = { file, bytes, tris, texture: `${size}px ${codec}`, nodes: meshes };
      console.log(`  ${file}: ${(bytes / 1024).toFixed(0)} KB, ${tris} tris, ${size}px ${codec}`);
    }
  }
  fs.writeFileSync(manPath, JSON.stringify(manifest, null, 2) + '\n');
  // KTX2Loader needs the Basis transcoder at runtime; ship the copy that matches our three version.
  const basis = path.join(REPO, 'node_modules', 'three', 'examples', 'jsm', 'libs', 'basis');
  fs.mkdirSync(path.join(PUB, 'basis'), { recursive: true });
  for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) fs.copyFileSync(path.join(basis, f), path.join(PUB, 'basis', f));
}

main().catch((e) => { console.error(e); process.exit(1); });
