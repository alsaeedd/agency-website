#!/usr/bin/env node
// Headed Edge proof run for scenes 4-7: fps, bytes, tris per scene x tier, a small JPEG per run, two montages,
// and automatic pixel checks for rubric #3 (highlight vs midtone), #4 (glow / blown white) and #5 (palette split).
//   node art/3d/scenes/b/measure.mjs [--only=4,7] [--throttle=4]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../../..');
const OUTD = path.resolve(HERE, '../../out/b-proof');
const PORT = 5207;
const argv = process.argv.slice(2);
const opt = (k, d) => (argv.find((a) => a.startsWith(`--${k}=`)) || `=${d}`).split('=')[1];
let pw;
for (const m of ['playwright', '@playwright/test', 'playwright-core']) { try { pw = await import(m); break; } catch { /* next */ } }
fs.mkdirSync(OUTD, { recursive: true });
// Resolve vite through Node (worktrees have no node_modules of their own; it lives in a parent folder).
const viteBin = path.join(path.dirname(createRequire(import.meta.url).resolve('vite/package.json')), 'bin', 'vite.js');
const vite = spawn(process.execPath, [viteBin, '--port', String(PORT), '--strictPort'], { cwd: REPO, stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { await fetch(`http://localhost:${PORT}/`); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }

const RUNS = [];
for (const s of opt('only', '4,5,6,7').split(',').map(Number)) {
  RUNS.push({ scene: s, tier: 'desktop', vp: { width: 1280, height: 720 }, t: s === 7 ? 0.45 : undefined });
  if (s === 7) RUNS.push({ scene: 7, tier: 'desktop', vp: { width: 1280, height: 720 }, t: 1, tag: 'top' });
  RUNS.push({ scene: s, tier: 'mobile', vp: { width: 390, height: 844 }, t: s === 7 ? 0.8 : undefined, mobile: true });
}

// Pixel stats on the rendered frame (runs in the page on the screenshot bytes).
const pixelStats = async (page, b64) => page.evaluate(async (src) => {
  const img = new Image(); img.src = src; await img.decode();
  const c = document.createElement('canvas'); c.width = 320; c.height = Math.round(320 * img.height / img.width);
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data; const n = d.length / 4;
  const L = []; let voidP = 0, mid = 0, accent = 0, mint = 0, glow = 0, white = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255; const l = 0.2126 * r + 0.7152 * gg + 0.0722 * b; L.push(l);
    if (gg > r * 1.25 && gg > b * 0.9 && gg > 0.3) mint++;
    else if (l < 0.07) voidP++;
    else if (l < 0.3) mid++;
    else accent++;
    if (l > 0.75) glow++; if (r > 0.96 && gg > 0.96 && b > 0.96) white++;
  }
  L.sort((a, b) => a - b);
  const pct = (x) => Math.round((x / n) * 1000) / 10;
  return { void: pct(voidP), mids: pct(mid), accent: pct(accent), mint: pct(mint), glow: pct(glow), white: pct(white),
    hiToMid: Math.round((L[Math.floor(n * 0.99)] / Math.max(L[Math.floor(n * 0.5)], 0.004)) * 10) / 10 };
}, 'data:image/jpeg;base64,' + b64);

const browser = await pw.chromium.launch({ channel: 'msedge', headless: false, args: ['--ignore-gpu-blocklist'] });
const results = [];
try {
  for (const r of RUNS) {
    const ctx = await browser.newContext({ viewport: r.vp, deviceScaleFactor: r.mobile ? 2 : 1, isMobile: !!r.mobile, hasTouch: !!r.mobile });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('  pageerror', e.message));
    const cdp = await ctx.newCDPSession(page);
    if (r.mobile) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +opt('throttle', 4) });
    await page.goto(`http://localhost:${PORT}/art/3d/scenes/b/proof.html?scene=${r.scene}&tier=${r.tier}${r.t !== undefined ? `&t=${r.t}` : ''}`);
    await page.waitForFunction(() => window.__stats?.ready || window.__stats?.error, null, { timeout: 60000 });
    await page.waitForTimeout(2500);
    const f0 = await page.evaluate(() => window.__stats.frames); await page.waitForTimeout(3000);
    const s = await page.evaluate(() => window.__stats);
    const fps = Math.round(((s.frames - f0) / 3) * 10) / 10;
    const buf = await page.screenshot({ type: 'jpeg', quality: 70, scale: 'css' });
    const file = `s${r.scene}-${r.tier}${r.tag ? '-' + r.tag : ''}.jpg`;
    fs.writeFileSync(path.join(OUTD, file), buf);
    const px = await pixelStats(page, buf.toString('base64'));
    const row = { run: file, fps, KB: Math.round(s.bytes / 1024), tris: s.tris, calls: s.calls, loadMs: s.loadMs, err: s.error, ...px };
    results.push(row); console.log(JSON.stringify(row));
    await ctx.close();
  }
  // Two montages so a reviewer looks at 2 images, not 10.
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  for (const [name, re, w] of [['montage-desktop', /desktop/, 'calc(50% - 4px)'], ['montage-mobile', /mobile/, 'calc(25% - 4px)']]) {
    const imgs = results.filter((x) => re.test(x.run)).map((x) => `<figure><img src="data:image/jpeg;base64,${fs.readFileSync(path.join(OUTD, x.run)).toString('base64')}"><figcaption>${x.run} ${x.fps}fps</figcaption></figure>`).join('');
    await page.setContent(`<style>body{margin:0;background:#000;display:flex;flex-wrap:wrap;gap:4px;font:12px monospace;color:#aaa}figure{margin:0;width:${w};position:relative}img{width:100%;display:block}figcaption{position:absolute;top:2px;left:4px}</style>${imgs}`);
    await page.screenshot({ path: path.join(OUTD, `${name}.jpg`), type: 'jpeg', quality: 70, fullPage: true });
  }
} finally {
  await browser.close();
  vite.kill();
}
fs.writeFileSync(path.join(OUTD, 'results.json'), JSON.stringify(results, null, 1));
