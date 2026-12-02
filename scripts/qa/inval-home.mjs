// node inval-home.mjs <url> <desktop|mid> <outDir>  invalidation tracking while wheel-scrolling the whole page
import fs from "fs"; import path from "path";
import { chromium } from "playwright";
const [url, prof = "desktop", out = "inv"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const mob = prof !== "desktop";
const br = await chromium.launch({ channel: "msedge", headless: true });
const ctx = await br.newContext(mob ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" } : { viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
if (process.env.CSS) await page.addInitScript((css) => document.addEventListener("DOMContentLoaded", () => { const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st); }), process.env.CSS);
await page.addInitScript(() => { const f = () => { const s = [...document.querySelectorAll("main section[id], section[id]")].find((e) => { const r = e.getBoundingClientRect(); return r.top <= innerHeight / 2 && r.bottom > innerHeight / 2; }); console.timeStamp("S:" + (s ? s.id : "-")); requestAnimationFrame(f); }; requestAnimationFrame(f); }); const cdp = await ctx.newCDPSession(page);
await page.goto(url, { waitUntil: "load" }); await page.waitForTimeout(5000);
if (mob) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
console.log("ptier", await page.evaluate(() => document.documentElement.dataset.ptier));
const tp = path.join(out, `inval-${prof}.json`);
await br.startTracing(page, { path: tp, categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.invalidationTracking", "disabled-by-default-devtools.timeline.frame"] });
const H = await page.evaluate(() => document.documentElement.scrollHeight);
const marks = [];
for (let y = 0, t = Date.now(); Date.now() - t < 40000 && y < H; y += 120) {
  await page.mouse.wheel(0, 120); await page.waitForTimeout(40);
  if (y % 2400 === 0) marks.push([Date.now(), await page.evaluate(() => { const s = [...document.querySelectorAll("section[id]")].find((e) => { const r = e.getBoundingClientRect(); return r.top <= innerHeight / 2 && r.bottom > innerHeight / 2; }); return s ? s.id : "?"; })]);
}
await br.stopTracing(); await br.close();
const ev = JSON.parse(fs.readFileSync(tp, "utf8")).traceEvents;
const frames = ev.filter((e) => e.name === "BeginFrame" || e.name === "DrawFrame").length;
const m = new Map(), paints = new Map(); let layouts = 0, layoutMs = 0, paintMs = 0, paintN = 0;
const key = (e) => { const d = e.args?.data || {}; return `${e.name.replace("InvalidationTracking", "")} | ${d.nodeName || "?"} | ${d.reason || d.changedAttribute || d.changedClass || d.changedPseudo || (d.invalidationList ? JSON.stringify(d.invalidationList[0]).slice(0, 60) : "")}`; };
for (const e of ev) {
  if (/InvalidationTracking/.test(e.name)) m.set(key(e), (m.get(key(e)) || 0) + 1);
  if (e.name === "Layout" && e.ph === "X") { layouts++; layoutMs += (e.dur || 0) / 1000; }
  if (e.name === "Paint" && e.ph === "X") { paintN++; paintMs += (e.dur || 0) / 1000; const d = e.args?.data || {}; const k = `layer ${d.layerId} node ${d.nodeId} clip ${JSON.stringify(d.clip || []).slice(0, 50)}`; paints.set(k, (paints.get(k) || 0) + 1); }
}
console.log(prof, "frames", frames, "Layout", layouts, layoutMs.toFixed(0) + "ms", "Paint", paintN, paintMs.toFixed(0) + "ms", "sections", marks.map((x) => x[1]).join(","));
console.log([...m].sort((a, b) => b[1] - a[1]).slice(0, 22).map(([k, c]) => c + "x " + k.slice(0, 170)).join("\n"));
console.log("-- top paints\n" + [...paints].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, c]) => c + "x " + k).join("\n"));

// per section: frames (rAF stamps) vs #document paints
const nm = new Map(); for (const e of ev) { const d = e.args?.data || {}; if (d.nodeId && d.nodeName) nm.set(d.nodeId, d.nodeName); }
const tl = ev.filter((e) => (e.name === "TimeStamp" && /^S:/.test(e.args?.data?.message || "")) || (e.name === "Paint" && e.ph === "X")).sort((a, b) => a.ts - b.ts);
let cur = "-"; const per = new Map(); const g = (k) => per.get(k) || per.set(k, { fr: 0, doc: 0, docMs: 0, other: 0 }).get(k);
for (const e of tl) { if (e.name === "TimeStamp") { cur = e.args.data.message.slice(2); g(cur).fr++; } else { const n = nm.get(e.args?.data?.nodeId) || "?"; if (n === "#document") { g(cur).doc++; g(cur).docMs += (e.dur || 0) / 1000; } else g(cur).other++; } }
console.log("section frames docPaints docMs otherPaints\n" + [...per].map(([k, v]) => k + " " + v.fr + " " + v.doc + " " + v.docMs.toFixed(0) + " " + v.other).join("\n"));
