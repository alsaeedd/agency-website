// Journey smoke + key frames: node scripts/perf/journey-shots.mjs <outDir> [baseUrl] [p1,p2,...]
// Loads ?jdebug, waits for the engine, jumps to rests, saves screenshots,
// prints engine stats and console errors (three.js shader compile errors land here).
import { chromium } from "playwright-core";
const out = process.argv[2] ?? ".";
const base = process.argv[3] ?? "http://localhost:4318";
const points = (process.argv[4] ?? "0,0.29,0.432,0.975").split(",").map(Number);
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const pg = await b.newPage({ viewport: { width: 960, height: 540 } });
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
await pg.goto(`${base}/?jdebug&tier=3`, { waitUntil: "load" });
await pg.waitForFunction(() => window.__journey?.ready(), null, { timeout: 20000 }).catch(() => errs.push("engine never ready"));
await pg.waitForTimeout(5000);
for (const [i, p] of points.entries()) {
  await pg.evaluate((v) => window.__journey.goto(v), p);
  await pg.waitForTimeout(2200);
  await pg.screenshot({ path: `${out}/s${i}.png` });
}
console.log("stats", JSON.stringify(await pg.evaluate(() => window.__journey?.stats())));
console.log("class", await pg.evaluate(() => document.querySelector(".jr")?.className));
console.log(errs.length, "console msgs");
console.log(errs.filter((e) => !e.includes("useProgram")).slice(0, 6).join("\n---\n") || "no console errors");
await b.close();
