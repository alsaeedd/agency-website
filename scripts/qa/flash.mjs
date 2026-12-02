// node flash.mjs <url> <outDir> [desktop]  per section: paints at idle and while scrolling (LayerTree.layerPainted) + paint-flash screenshots
import fs from "fs";
import { chromium } from "playwright";
const [url, out = "flash", prof = "mid"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const mob = prof !== "desktop";
const br = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await br.newContext(mob ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" } : { viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
if (process.env.CSS) await page.addInitScript((css) => document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); }), process.env.CSS);
const cdp = await ctx.newCDPSession(page);
await page.goto(url, { waitUntil: "load" }); await page.waitForTimeout(5000);
await cdp.send("DOM.enable"); await cdp.send("LayerTree.enable");
let layers = new Map(); cdp.on("LayerTree.layerTreeDidChange", (e) => { for (const l of e.layers || []) layers.set(l.layerId, l); });
let painted = []; cdp.on("LayerTree.layerPainted", (e) => painted.push({ id: e.layerId, w: e.clip.width, h: e.clip.height, x: e.clip.x, y: e.clip.y }));
await cdp.send("Overlay.enable"); await cdp.send("Overlay.setShowPaintRects", { result: true });
const ptier = await page.evaluate(() => document.documentElement.dataset.ptier);
const secs = await page.evaluate(() => [...document.querySelectorAll("section[id], footer")].map((s) => ({ id: s.id || s.tagName, top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight })));
const shots = [];
const summ = (arr) => { const m = new Map(); for (const p of arr) { const k = `${p.id}:${Math.round(p.w)}x${Math.round(p.h)}`; m.set(k, (m.get(k) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, c]) => c + "x" + k).join(" "); };
console.log("ptier", ptier);
for (const s of secs) {
  for (const f of [0.3, 0.7]) {
    const y = Math.max(0, Math.round(s.top + (s.h - (mob ? 844 : 900)) * f));
    await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(1500);
    painted = []; await page.waitForTimeout(2000); const idle = painted.slice();
    painted = [];
    for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 50); await page.waitForTimeout(60); if (i === 4) { const fp = `${out}/${s.id}-${f}.jpg`; await page.screenshot({ path: fp, type: "jpeg", quality: 50, scale: "css" }); shots.push(fp); } }
    await page.waitForTimeout(100);
    const scr = painted.slice();
    console.log(`${s.id}@${f} idle2s ${idle.length} [${summ(idle)}] | scroll8 ${scr.length} [${summ(scr)}]`);
  }
}
// layer id -> owner node
const ids = new Set(); for (const s of [...layers.values()]) if (s.backendNodeId) ids.add(s.layerId);
const sp = await br.newPage({ viewport: { width: 1400, height: 600 } });
await sp.setContent(`<body style="margin:0;background:#333;display:grid;grid-template-columns:repeat(8,1fr);gap:2px;width:1400px">${shots.map((f) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${fs.readFileSync(f).toString("base64")}"><span style="position:absolute;top:0;left:0;background:#000;color:#ff0;font:11px monospace">${f.split("/").pop()}</span></div>`).join("")}</body>`);
await sp.screenshot({ path: `${out}/flash-sheet.jpg`, type: "jpeg", quality: 60, fullPage: true });
await br.close();
