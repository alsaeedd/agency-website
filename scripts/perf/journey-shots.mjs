// Journey smoke + key frames: node scripts/perf/journey-shots.mjs <outDir> [baseUrl] [p1,p2,...] [WxH] [lang]
// Loads ?jdebug, waits for the engine, jumps to rests, saves screenshots,
// prints engine stats and console errors (three.js shader compile errors land here).
// With WxH it also writes sheet.jpg: every shot in a 4-column grid at 1/3 size.
import { chromium } from "playwright-core";
const out = process.argv[2] ?? ".";
const base = process.argv[3] ?? "http://localhost:4318";
const points = (process.argv[4] || "0,0.29,0.432,0.975").split(",").map(Number);
const [vw, vh] = (process.argv[5] ?? "960x540").split("x").map(Number);
const lang = process.argv[6] ?? "";
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const pg = await b.newPage({ viewport: { width: vw, height: vh }, hasTouch: vw < 700, isMobile: false });
const errs = [];
const clean = (t) => t.split("\n").filter((l) => !/^\s*\d+:/.test(l)).join(" | ").slice(0, 1200);
pg.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errs.push(m.type() + ": " + clean(m.text())); });
pg.on("pageerror", (e) => errs.push("pageerror: " + e.message.slice(0, 400)));
// Surface GLSL compile/link errors directly (parallel compile hides them from three's own log).
await pg.addInitScript(() => {
  const P = WebGL2RenderingContext.prototype, cs = P.compileShader, lp = P.linkProgram;
  P.compileShader = function (s) {
    cs.call(this, s);
    if (!this.getShaderParameter(s, this.COMPILE_STATUS)) {
      const src = this.getShaderSource(s).split("\n"), log = this.getShaderInfoLog(s);
      const ln = +(/ERROR: \d+:(\d+)/.exec(log)?.[1] ?? 0);
      console.error("GLSL " + log.trim().slice(0, 300) + " || " + src.slice(Math.max(0, ln - 3), ln + 1).join(" / "));
    }
  };
  P.linkProgram = function (p) { lp.call(this, p); if (!this.getProgramParameter(p, this.LINK_STATUS)) console.error("LINK " + this.getProgramInfoLog(p)); };
});
await pg.goto(`${base}/${lang ? lang + "/" : ""}?jdebug&tier=3`, { waitUntil: "load" });
await pg.waitForFunction(() => window.__journey?.ready(), null, { timeout: 20000 }).catch(() => errs.push("engine never ready"));
await pg.waitForTimeout(5000);
const shots = [];
for (const [i, p] of points.entries()) {
  await pg.evaluate((v) => window.__journey.goto(v), p);
  await pg.waitForTimeout(2200);
  const path = `${out}/s${i}.png`;
  await pg.screenshot({ path });
  shots.push((await import("node:fs")).readFileSync(path).toString("base64"));
}
console.log("stats", JSON.stringify(await pg.evaluate(() => window.__journey?.stats())));
console.log("class", await pg.evaluate(() => document.querySelector(".jr")?.className));
console.log(errs.length, "console msgs");
console.log(errs.filter((e) => !e.includes("useProgram")).slice(0, 6).join("\n---\n") || "no console errors");
if (process.argv[5]) {
  const dv = vw < 800 ? 2 : 3, tw = Math.round(vw / dv), th = Math.round(vh / dv), cols = 4;
  const sp = await b.newPage({ viewport: { width: tw * cols + 6 * (cols + 1), height: (th + 6) * Math.ceil(shots.length / cols) + 6 } });
  await sp.setContent(`<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${cols},${tw}px);gap:6px;padding:6px">${shots
    .map((s, i) => `<div style="position:relative"><img style="width:${tw}px;height:${th}px;display:block" src="data:image/png;base64,${s}"><b style="position:absolute;left:4px;top:2px;color:#ff0;font:12px monospace">${i} p${points[i]}</b></div>`)
    .join("")}</body>`);
  await sp.screenshot({ path: `${out}/sheet.jpg`, type: "jpeg", quality: 80 });
}
await b.close();
