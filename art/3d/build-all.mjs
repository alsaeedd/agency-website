/**
 * npm run build:3d: kit A (scenes 0-3 + logo), kit B (scenes 4-7), then
 * merge public/3d/a/assets.json + public/3d/b/assets.json into public/3d/manifest.json as "a/<name>" and
 * "b/<name>" entries (existing keys are kept; same { desktop|mobile: { file, bytes, tris, texture, nodes } } shape).
 *
 *   npm run build:3d                          everything (Blender bakes + compression)
 *   npm run build:3d -- --skip-blender        recompress only, all kits
 *   npm run build:3d -- --kit=a --only=logo   one kit (--only is per kit)
 *   npm run build:3d -- --manifest-only       just re-merge the kit assets.json files
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PUB = path.join(ROOT, 'public/3d');
const argv = process.argv.slice(2);
const kitArg = (argv.find((a) => a.startsWith('--kit=')) || '').split('=')[1];
// 'shared' (art/3d/build.mjs: root laptop/logo/phone.glb) is no longer used by the site; run it with --kit=shared
const kits = kitArg ? kitArg.split(',') : ['a', 'b'];
const pass = argv.filter((a) => !a.startsWith('--kit=') && a !== '--manifest-only');
const SCRIPTS = { shared: 'art/3d/build.mjs', a: 'art/3d/scenes/a/build.mjs', b: 'art/3d/scenes/b/build.mjs' };

if (!argv.includes('--manifest-only')) {
  for (const k of kits) {
    const t0 = Date.now();
    console.log(`\n=== build:3d ${k} (${SCRIPTS[k]}) ===`);
    const r = spawnSync(process.execPath, [path.join(ROOT, SCRIPTS[k]), ...pass], { stdio: 'inherit', cwd: ROOT });
    if (r.status !== 0) { console.error(`build:3d ${k} failed (${r.status})`); process.exit(r.status || 1); }
    console.log(`=== ${k} done in ${((Date.now() - t0) / 1000).toFixed(0)} s ===`);
  }
}

const rel = (f) => f.replace(/^\/?(3d\/)?/, '');
const size = (f) => { try { return fs.statSync(path.join(PUB, f)).size; } catch { return null; } };
const manPath = path.join(PUB, 'manifest.json');
const manifest = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : {};
for (const k of Object.keys(manifest)) if (/^[ab]\//.test(k)) delete manifest[k];
const totals = {};
const add = (key, kit, scene, tiers) => {
  manifest[key] = { kit, scene, meta: `${kit}/assets.json` };
  for (const [tier, t] of Object.entries(tiers)) {
    const bytes = size(t.file) ?? t.bytes;
    manifest[key][tier] = { file: t.file, bytes, tris: t.tris, texture: t.texture, nodes: t.nodes };
    totals[tier] = (totals[tier] || 0) + bytes;
  }
};

const A = JSON.parse(fs.readFileSync(path.join(PUB, 'a/assets.json'), 'utf8'));
for (const [name, a] of Object.entries(A.assets)) {
  const nodes = (a.screens || []).map((s) => s.mesh);
  const tiers = {};
  for (const tier of Object.keys(a.files)) {
    tiers[tier] = { file: rel(a.files[tier]), bytes: a.bytes?.[tier], tris: a.tris?.[tier], texture: a.texture?.[tier] ?? null, nodes };
  }
  add(`a/${name}`, 'a', a.scene, tiers);
}
const B = JSON.parse(fs.readFileSync(path.join(PUB, 'b/assets.json'), 'utf8'));
for (const [name, b] of Object.entries(B.scenes)) {
  const nodes = Object.keys(b.screens || {});
  const tiers = {};
  for (const [tier, f] of Object.entries(b.files)) {
    tiers[tier] = { file: rel(f.file), bytes: f.bytes, tris: f.tris, texture: f.texture ? `${f.texture}px ${f.codec}` : null, nodes };
  }
  add(`b/${name}`, 'b', b.scene, tiers);
}
fs.writeFileSync(manPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest: ${Object.keys(manifest).length} entries; kits A+B ${Object.entries(totals).map(([t, v]) => `${t} ${(v / 1e6).toFixed(2)} MB`).join(', ')}`);
