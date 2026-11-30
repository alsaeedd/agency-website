#!/usr/bin/env node
// Kit A verify: headed Edge (real GPU) over every proof view x tier -> fps (+ 4x CPU throttle on studio),
// rubric pixel metrics, a small JPEG per view and a contact sheet in art/3d/out/a/shots/, plus measure.json.
//   node art/3d/scenes/a/measure.mjs [--views=slab,studio] [--tiers=desktop]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const OUT = path.join(REPO, 'art', '3d', 'out', 'a', 'shots');
fs.mkdirSync(OUT, { recursive: true });
const opt = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const VIEWS = opt('views', 'slab,tunnel,blueprint,studio,devices').split(',');
const TIERS = opt('tiers', 'desktop,mobile').split(',');
let pw;
for (const m of ['playwright', '@playwright/test', 'playwright-core']) { try { pw = await import(m); break; } catch { /* next */ } }
const PORT = 5198;
const vite = spawn(process.execPath, [path.join(REPO, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: REPO, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const browser = await pw.chromium.launch({ channel: 'msedge', headless: false, args: ['--window-size=1300,820', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const results = [];
try {
  for (const tier of TIERS) {
    const page = await browser.newPage({ viewport: tier === 'mobile' ? { width: 390, height: 844 } : { width: 1280, height: 720 } });
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const cdp = await page.context().newCDPSession(page);
    for (const view of VIEWS) {
      const url = `http://localhost:${PORT}/art/3d/scenes/a/proof.html?view=${view}&measure=1${tier === 'mobile' ? '&tier=mobile' : ''}`;
      await page.goto(url);
      try { await page.waitForFunction(() => window.__stats && window.__stats.ready, null, { timeout: 60000 }); } catch { results.push({ view, tier, error: errs.slice(-3) }); continue; }
      await page.waitForTimeout(3500);
      const perf = await page.evaluate(() => window.__sample(3000));
      let throttled = null;
      if (view === 'studio' && tier === 'desktop') {
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        throttled = await page.evaluate(() => window.__sample(2500));
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      }
      const metrics = await page.evaluate(() => window.__metrics());
      const st = await page.evaluate(() => window.__stats);
      const file = path.join(OUT, `${view}-${tier}.jpg`);
      await page.screenshot({ path: file, type: 'jpeg', quality: 70 });
      results.push({ view, tier, ...perf, cpu4x: throttled, glbKB: st.glbKB, tris: st.tris, calls: st.calls, loadMs: st.loadMs, metrics, errors: errs.splice(0) });
      console.log(`${view}/${tier}: ${perf.fps} fps p95 ${perf.p95}ms${throttled ? ` (4x cpu ${throttled.fps})` : ''}, ${st.glbKB} KB, ${st.tris} tris, ${st.calls} calls | ${JSON.stringify(metrics)}`);
    }
    await page.close();
  }
  // contact sheet: 3 columns, 420 px wide tiles
  const tiles = results.filter((r) => !r.error).map((r) => ({ label: `${r.view} ${r.tier} ${r.fps}fps`, src: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(OUT, `${r.view}-${r.tier}.jpg`)).toString('base64'), mobile: r.tier === 'mobile' }));
  const sheet = await browser.newPage({ viewport: { width: 1290, height: 400 } });
  await sheet.setContent(`<body style="margin:0;background:#000;display:flex;flex-wrap:wrap;gap:6px;padding:6px;font:12px sans-serif;color:#d1c4e9">${tiles.map((t) => `<figure style="margin:0;width:420px"><img src="${t.src}" style="width:${t.mobile ? 160 : 420}px;display:block"><figcaption>${t.label}</figcaption></figure>`).join('')}</body>`);
  await sheet.screenshot({ path: path.join(OUT, 'contact.jpg'), type: 'jpeg', quality: 72, fullPage: true });
  fs.writeFileSync(path.join(OUT, 'measure.json'), JSON.stringify(results, null, 2));
} finally {
  await browser.close();
  vite.kill();
}
