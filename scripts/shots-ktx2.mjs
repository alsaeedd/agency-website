/**
 * Screenshots -> GPU-ready KTX2 (UASTC + zstd, mip chain baked in) plus a tiny JPEG thumb per shot.
 *
 *   npm run build:shots          (run after scripts/shots.mjs, which rewrites public/shots/manifest.json)
 *   node scripts/shots-ktx2.mjs --only id,id --force
 *
 * Why: a WebP decoded to RGBA is 2.6 to 10 MB per GPU upload plus a mipmap build on the main thread, which is a
 * long frame mid scroll. KTX2 transcodes in the basis workers and uploads compressed (BC7 on desktops, ASTC on
 * phones) with its mips already made, in well under a frame, and the mips plus anisotropy keep text sharp.
 * The thumb (about 3 KB) uploads instantly at load so a device never shows the dark skeleton while scrolling.
 * Block formats want every mip level a multiple of 4 wide and high, so sizes snap to 64 or 128 and the chain stops
 * early (5 or 6 levels); the engine still fits by the manifest's true aspect, so the snap (under 1.5 %) never shows.
 * Needs KTX-Software 4.4+ (`ktx`, auto-found like art/3d/build.mjs) and ffmpeg on PATH.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.join(ROOT, 'public', 'shots');
const TMP = path.join(os.tmpdir(), 'ral-shots-ktx2');
const LOCAL = process.env.LOCALAPPDATA || '';
for (const bin of [path.join(LOCAL, 'Programs', 'KTX-Software', 'app', 'bin'), 'C:/Program Files/KTX-Software/bin']) {
  if (fs.existsSync(bin)) process.env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;
}
// thumb = the instant stand-in
// hi = desktops (any tier), lo = phones. Budgets: hi about 10 MB, lo about 5 MB over every shot. On a phone a laptop
// screen is about 300 CSS px (600 device px at DPR 2), so 576 wide lands near 1:1 and phone mockups need 320; desktops get 1024/768.
const SIZES = { desktop: { hi: 1024, lo: 576, thumb: 160 }, mobile: { hi: 448, lo: 320, thumb: 96 }, full: { hi: 768, lo: 576, thumb: 160 } };
const args = process.argv.slice(2);
const only = args.includes('--only') ? new Set(args[args.indexOf('--only') + 1].split(',')) : null;
const force = args.includes('--force');

const run = (cmd, a) => new Promise((res, rej) => {
  const p = spawn(cmd, a, { stdio: ['ignore', 'ignore', 'pipe'] });
  let e = '';
  p.stderr.on('data', (d) => { e += d; });
  p.on('error', rej);
  p.on('close', (c) => (c ? rej(new Error(`${cmd} exit ${c}: ${e.slice(-500)}`)) : res()));
});
// most mip levels (max 6) where every level stays a multiple of 4, with the height within 5 % of the true aspect (UV mapping hides the squash, only a few rows of resolution move)
const snap = (W, aspect) => {
  for (let L = 6; L >= 3; L--) {
    const m = 4 << (L - 1);
    if (W % m) continue;
    const H = Math.max(m, Math.round((W * aspect) / m) * m);
    if (Math.abs(H / (W * aspect) - 1) < 0.05) return { W, H, L };
  }
  return { W, H: Math.round((W * aspect) / 4) * 4, L: 1 };
};

const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8'));
fs.mkdirSync(TMP, { recursive: true });
const jobs = [];
for (const img of man.images) {
  if (only && !only.has(img.id)) continue;
  const S = SIZES[img.kind];
  const src = img.variants.filter((v) => v.format === 'webp').sort((a, b) => b.w - a.w)[0];
  if (!S || !src) continue;
  const srcFile = path.join(ROOT, 'public', src.path);
  const aspect = img.h / img.w;
  jobs.push(async () => {
    const out = [];
    for (const use of ['hi', 'lo']) {
      const { W, H, L } = snap(Math.min(S[use], src.w), aspect);
      const rel = `/shots/${img.id}-${W}.ktx2`, file = path.join(ROOT, 'public', rel);
      if (force || !fs.existsSync(file) || fs.statSync(file).mtimeMs < fs.statSync(srcFile).mtimeMs) {
        const png = path.join(TMP, `${img.id}-${W}.png`);
        await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', srcFile, '-vf', `scale=${W}:${H}:flags=lanczos`, '-pix_fmt', 'rgb24', png]);
        await run('ktx', ['create', '--format', 'R8G8B8_SRGB', '--assign-tf', 'srgb', '--encode', 'uastc', '--uastc-quality', '2',
          '--uastc-rdo', '--uastc-rdo-l', '4', '--uastc-rdo-d', '32768', '--zstd', '20', '--generate-mipmap', '--mipmap-filter', 'lanczos4', '--levels', String(L), png, file]);
        fs.rmSync(png, { force: true });
      }
      out.push({ use, w: W, h: H, levels: L, path: rel, bytes: fs.statSync(file).size });
    }
    const tw = Math.min(S.thumb, src.w), th = Math.round((tw * aspect) / 2) * 2;
    const trel = `/shots/${img.id}-thumb.jpg`, tfile = path.join(ROOT, 'public', trel);
    if (force || !fs.existsSync(tfile) || fs.statSync(tfile).mtimeMs < fs.statSync(srcFile).mtimeMs) {
      await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', srcFile, '-vf', `scale=${tw}:${th}:flags=lanczos`, '-q:v', '4', tfile]);
    }
    img.ktx2 = out;
    img.thumb = { w: tw, h: th, path: trel, bytes: fs.statSync(tfile).size };
    console.log(img.id.padEnd(28), out.map((o) => `${o.w}x${o.h} L${o.levels} ${(o.bytes / 1024).toFixed(0)}K`).join('  '), `thumb ${(img.thumb.bytes / 1024).toFixed(1)}K`);
  });
}
let next = 0;
await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => { while (next < jobs.length) await jobs[next++](); }));
fs.writeFileSync(path.join(DIR, 'manifest.json'), `${JSON.stringify(man, null, 2)}\n`);
const tot = (use) => man.images.reduce((s, i) => s + (i.ktx2?.find((o) => o.use === use)?.bytes || 0), 0) / 1048576;
console.log(`total hi ${tot('hi').toFixed(1)} MB, lo ${tot('lo').toFixed(1)} MB over ${man.images.length} shots`);
