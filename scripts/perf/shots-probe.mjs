/**
 * 3D screenshot probe: node scripts/perf/shots-probe.mjs <origin> <label> [outDir]
 * 1. A continuous fling from the top (phone 390x844 DPR 3, 4x CPU, ?tier=2&live; desktop headed) on / and /ral-hr/:
 *    counts drawn frames where an on-screen device shows the dark skeleton (window.__ralProbe, read by engine.ts)
 *    and the time until every screenshot is uploaded (ral:shots-done mark).
 * 2. 1:1 rest crops for sharpness (390 DPR 3 and 1920 DPR 1) into <outDir>/crops.
 * Playwright loads like feel.mjs: repo node_modules, PW_MODULE, then the feel cache in the temp dir.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const require = createRequire(import.meta.url);
const pw = (() => {
  const tries = [() => require("playwright"), () => require(path.join(os.tmpdir(), "feel-pw", "node_modules", "playwright"))];
  if (process.env.PW_MODULE) tries.unshift(() => require(process.env.PW_MODULE));
  for (const t of tries) { try { return t(); } catch { /* next */ } }
  throw new Error("playwright not found: run feel.mjs once (it installs it) or set PW_MODULE");
})();
const [origin, label, outDir = os.tmpdir()] = process.argv.slice(2);
const CROPS = path.join(outDir, "crops");
fs.mkdirSync(CROPS, { recursive: true });
const UA = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA };
const res = [];
for (const prof of ["mid", "desktop"]) {
  const mid = prof === "mid";
  const browser = await pw.chromium.launch({ channel: "msedge", headless: false, args: mid ? [] : ["--window-size=1920,1080"] });
  for (const page0 of ["/", "/ral-hr/"]) {
    const ctx = await browser.newContext(mid ? phone : { viewport: null });
    await ctx.addInitScript(() => { window.__ralProbe = { frames: 0, blank: 0, slots: {} }; });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    if (mid) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(origin + page0 + (mid ? "?tier=2&live" : ""), { waitUntil: "load" });
    const t0 = await page.evaluate(() => performance.now());
    const end = Date.now() + 20000;
    let lastY = -1, same = 0;
    while (Date.now() < end) {
      if (mid) await cdp.send("Input.synthesizeScrollGesture", { x: 195, y: 650, yDistance: -1800, speed: 2400, gestureSourceType: "touch" }).catch(() => {});
      else { for (let i = 0; i < 20; i++) { await page.mouse.wheel(0, 100); await page.waitForTimeout(25); } }
      const y = await page.evaluate(() => scrollY);
      if (y === lastY && ++same >= 2) break;
      if (y !== lastY) same = 0;
      lastY = y;
    }
    await page.waitForFunction(() => performance.getEntriesByName("ral:shots-done").length, null, { timeout: 30000 }).catch(() => {});
    const r = await page.evaluate((t0) => {
      const m = performance.getEntriesByName("ral:shots-done")[0];
      const p = window.__ralProbe;
      const shotBytes = performance.getEntriesByType("resource").filter((e) => e.name.includes("/shots/") && !e.name.endsWith(".json"))
        .reduce((s, e) => s + (e.encodedBodySize || e.transferSize || 0), 0);
      const top = Object.entries(p.slots).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k}:${v}`).join(" ");
      return { shotsDoneMs: m ? Math.round(m.startTime) : null, afterScrollStartMs: m ? Math.round(m.startTime - t0) : null,
        frames: p.frames, blankFrames: p.blank, shotMB: +(shotBytes / 1048576).toFixed(2), top };
    }, t0);
    res.push({ label, prof, page: page0, ...r });
    console.log(JSON.stringify(res[res.length - 1]));
    await ctx.close();
  }
  // rest crops, 1:1 device pixels, home page: the hero (letters) and one journey screen chapter (edges + screenshot text)
  const ctx = await browser.newContext(mid ? phone : { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(origin + "/" + (mid ? "?tier=2&live" : "?tier=3&live"), { waitUntil: "load" });
  await page.waitForFunction(() => performance.getEntriesByName("ral:shots-done").length, null, { timeout: 30000 }).catch(() => {});
  const W = mid ? 390 : 1920, H = mid ? 844 : 1080;
  for (const [name, frac] of [["hero", 0], ["journey", 0.12]]) {
    await page.evaluate((f) => window.scrollTo(0, Math.round(document.documentElement.scrollHeight * f)), frac);
    await page.waitForTimeout(3500);
    const st = await page.evaluate(() => window.__journey?.stats?.() ?? null);
    console.log(JSON.stringify({ label, prof, rest: name, dpr: st?.dpr, scale: st?.scale, tier: st?.tier, devicePixelRatio: await page.evaluate(() => devicePixelRatio), canvas: await page.evaluate(() => { const c = document.querySelector("canvas"); return c ? `${c.width}x${c.height} css ${c.clientWidth}x${c.clientHeight}` : null; }) }));
    await page.screenshot({ path: path.join(CROPS, `${label}-${W}-${name}.png`), clip: { x: 0, y: 0, width: W, height: H } });
  }
  await ctx.close();
  await browser.close();
}
fs.writeFileSync(path.join(outDir, `probe-${label}.json`), JSON.stringify(res, null, 1));
