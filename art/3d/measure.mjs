// Opens art/3d/proof.html in headed Microsoft Edge, samples fps at 1x and 4x CPU throttle per tier,
// saves small screenshots. Usage: node art/3d/measure.mjs [outDir]
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = process.argv[2] || path.join(REPO, 'art', '3d', 'out');
const PORT = 5199;
let pw;
for (const m of ['playwright', '@playwright/test', 'playwright-core']) { try { pw = await import(m); break; } catch { /* next */ } }
if (!pw) throw new Error('install playwright-core (system Edge is used, no browser download needed)');

const vite = spawn(process.execPath, [path.join(REPO, 'node_modules/vite/bin/vite.js'), '--port', String(PORT), '--strictPort'], { cwd: REPO, stdio: 'ignore' });
const base = `http://localhost:${PORT}/art/3d/proof.html`;
for (let i = 0; i < 60; i++) { try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 500)); }

const browser = await pw.chromium.launch({ channel: 'msedge', headless: false, args: ['--window-size=1300,820', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const cdp = await page.context().newCDPSession(page);
const sample = async (ms) => page.evaluate(async (ms) => {
  const f0 = window.__stats.frames, t = performance.now();
  await new Promise((r) => setTimeout(r, ms));
  return { fps: Math.round(((window.__stats.frames - f0) * 1000) / (performance.now() - t)), cpuMs: window.__stats.cpuMs };
}, ms);
const results = {};
try {
  for (const tier of ['desktop', 'mobile']) {
    await page.goto(base + (tier === 'mobile' ? '?tier=mobile' : ''));
    await page.waitForFunction(() => window.__stats && window.__stats.ready, null, { timeout: 60000 });
    await page.waitForTimeout(2000);
    const x1 = await sample(5000);
    await page.screenshot({ path: path.join(OUT, `proof-${tier}.jpg`), type: 'jpeg', quality: 72 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.waitForTimeout(1000);
    const x4 = await sample(5000);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const s = await page.evaluate(() => window.__stats);
    results[tier] = { fps1x: x1.fps, cpuMs1x: x1.cpuMs, fps4x: x4.fps, cpuMs4x: x4.cpuMs, gpuMB: s.gpuMB, texMB: s.texMB, netKB: s.netKB, tris: s.tris, calls: s.calls, loadMs: s.loadMs };
  }
  results.gpu = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'n/a'; });
  results.refreshNote = 'fps is rAF, capped by the display refresh rate';
  console.log(JSON.stringify(results, null, 1));
} finally {
  await browser.close();
  vite.kill();
}
