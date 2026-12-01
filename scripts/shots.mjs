// Build web versions of the raw screenshots in art/shots/raw/ (see scripts/shots-capture.mjs).
// Output: public/shots/<file>-<w>.avif|webp + public/shots/manifest.json,
// plus contact sheets in art/shots/raw/sheet-*.jpg for a quick visual check.
// Usage: node scripts/shots.mjs            (all)
//        node scripts/shots.mjs --sheet    (contact sheets only)
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const RAW = path.resolve('art/shots/raw');
const OUT = path.resolve('public/shots');
const KB = 1024;

// Shots reviewed on the contact sheet and dropped (broken, empty, popup, or weak)
const DROP = new Set([
  'letterlock-desktop-mid.png', 'letterlock-desktop-full.png', // one-screen game, same as hero
  'custompc-desktop-full.png', // scroll-driven 3D page, full capture = hero
  'yellowsports-desktop-mid.png', // mostly empty dark band
  'aljawhara-desktop-mid.png', 'aljawhara-desktop-full.png', // app login screen, same as hero
  'hr-settlements.png', 'hr-attendance.png', 'hr-bahrainisation-dept.png', 'hr-ask.png', // weaker duplicates of kept screens
  'hr-mobile-leave.png', 'hr-ar-payroll-run.png',
]);

// kind -> sizes [width, byte budget]
const SIZES = {
  desktop: [[2048, 250 * KB], [1024, 110 * KB]],
  mobile: [[780, 250 * KB], [390, 110 * KB]],
  full: [[1440, 250 * KB]],
};

async function encode(input, w, fmt, budget) {
  const steps = fmt === 'avif' ? [62, 56, 50, 44, 38, 32, 28] : [84, 78, 72, 66, 60, 54, 48, 42];
  let buf, q;
  for (q of steps) {
    const img = sharp(input).resize({ width: w, kernel: 'lanczos3', withoutEnlargement: true });
    buf = fmt === 'avif'
      ? await img.avif({ quality: q, effort: 6, chromaSubsampling: '4:4:4' }).toBuffer()
      : await img.webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer();
    if (buf.length <= budget) break;
  }
  return { buf, q };
}

async function sheet(items, file, layout) {
  const tiles = [];
  let x = 0, y = 0, rowH = 0;
  const W = layout.width;
  const label = (t, w) => Buffer.from(
    `<svg width="${w}" height="16"><rect width="${w}" height="16" fill="#000" opacity=".7"/><text x="4" y="12" font-size="11" font-family="Arial" fill="#fff">${t}</text></svg>`,
  );
  for (const group of layout.groups(items)) {
    for (const { m, w, h, dx, dy } of group.tiles) {
      const src = path.join(RAW, m.file);
      const img = await sharp(src).resize({ width: w, height: h, fit: 'contain', background: '#222', position: 'top' }).toBuffer();
      tiles.push({ input: img, left: x + dx, top: y + dy }, { input: label(m.file.replace('.png', ''), w), left: x + dx, top: y + dy });
    }
    x += group.w + 8;
    rowH = Math.max(rowH, group.h);
    if (x + group.w > W) { x = 0; y += rowH + 8; rowH = 0; }
  }
  const H = y + rowH + (x ? 0 : 0) + 8;
  await sharp({ create: { width: W, height: H, channels: 3, background: '#555' } })
    .composite(tiles).jpeg({ quality: 70 }).toFile(path.join(RAW, file));
}

async function sheets(meta) {
  const sites = meta.filter((m) => m.slug !== 'ralhr');
  const bySlug = [...new Set(sites.map((m) => m.slug))].map((s) => sites.filter((m) => m.slug === s));
  await sheet(bySlug, 'sheet-sites.jpg', {
    width: 1700,
    groups: (g) => g.map((list) => {
      const f = (k) => list.find((m) => m.file.endsWith(k));
      const tiles = [
        f('desktop-hero.png') && { m: f('desktop-hero.png'), w: 288, h: 180, dx: 0, dy: 0 },
        f('desktop-mid.png') && { m: f('desktop-mid.png'), w: 288, h: 180, dx: 0, dy: 184 },
        f('mobile-hero.png') && { m: f('mobile-hero.png'), w: 168, h: 364, dx: 292, dy: 0 },
        f('desktop-full.png') && { m: f('desktop-full.png'), w: 96, h: 364, dx: 464, dy: 0 },
      ].filter(Boolean);
      return { w: 560, h: 364, tiles };
    }),
  });
  const hr = meta.filter((m) => m.slug === 'ralhr');
  await sheet(hr, 'sheet-hr.jpg', {
    width: 1480,
    groups: (g) => g.map((m) => (m.kind === 'mobile'
      ? { w: 104, h: 225, tiles: [{ m, w: 104, h: 225, dx: 0, dy: 0 }] }
      : { w: 360, h: 225, tiles: [{ m, w: 360, h: 225, dx: 0, dy: 0 }] })),
  });
}

async function main() {
  const meta = JSON.parse(await fs.readFile(path.join(RAW, 'meta.json'), 'utf8')).filter((m) => !DROP.has(m.file));
  await sheets(meta);
  if (process.argv.includes('--sheet')) return;
  await fs.mkdir(OUT, { recursive: true });
  for (const f of await fs.readdir(OUT)) if (/\.(avif|webp)$/.test(f)) await fs.unlink(path.join(OUT, f));
  const images = [];
  let total = 0;
  for (const m of meta) {
    const src = path.join(RAW, m.file);
    const base = m.file.replace(/\.png$/, '');
    const variants = [];
    for (const [w, budget] of SIZES[m.kind]) {
      for (const fmt of ['avif', 'webp']) {
        const { buf, q } = await encode(src, w, fmt, budget);
        const info = await sharp(buf).metadata();
        const name = `${base}-${info.width}.${fmt}`;
        await fs.writeFile(path.join(OUT, name), buf);
        total += buf.length;
        variants.push({ format: fmt, w: info.width, h: info.height, path: `/shots/${name}`, bytes: buf.length, quality: q });
        if (buf.length > budget) console.log(`over budget: ${name} ${(buf.length / KB).toFixed(0)}KB at q${q}`);
      }
    }
    const big = variants[0];
    images.push({ id: base, project: m.project, slug: m.slug, label: m.label, kind: m.kind, url: m.url, w: big.w, h: big.h, variants });
    console.log(`${base}: ${variants.map((v) => `${v.w}.${v.format} ${(v.bytes / KB).toFixed(0)}KB`).join(', ')}`);
  }
  await fs.writeFile(
    path.join(OUT, 'manifest.json'),
    JSON.stringify({ generated: new Date().toISOString().slice(0, 10), note: 'Real screenshots at deviceScaleFactor 2. RAL HR = demo tenant data.', images }, null, 2),
  );
  console.log(`TOTAL ${images.length} shots, ${(total / KB / KB).toFixed(2)} MB`);
}

await main();
