// v2 phone tool (HANDOFF-mobile.md): node scripts/perf/fade-test.mjs <base> <outDir> ...
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import fs from "node:fs";
const WT = fileURLToPath(new URL("../../", import.meta.url));
const { chromium } = createRequire(WT + "package.json")("playwright-core");
const [base, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const UA = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const spoof = (dev) => {
  Object.defineProperty(Navigator.prototype, "hardwareConcurrency", { get: () => dev.cores, configurable: true });
  Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => dev.mem, configurable: true });
  for (const C of [self.WebGLRenderingContext, self.WebGL2RenderingContext]) { if (!C) continue; const g = C.prototype.getParameter; C.prototype.getParameter = function (p) { return p === 0x9246 ? dev.gpu : g.call(this, p); }; }
};
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const helper = await b.newPage();
const lum = (buf) => helper.evaluate(async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement("canvas"); c.width = 60; c.height = 130; const x = c.getContext("2d"); x.drawImage(im, 0, 0, 60, 130); const d = x.getImageData(0, 0, 60, 100).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return Math.round(s / (d.length / 4) / 3 * 10) / 10; }, "data:image/jpeg;base64," + buf.toString("base64"));
const rows = [];
for (const [lang, at] of [["", 0.43], ["ar/", 0.665], ["", 0.78]]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: UA });
  await ctx.addInitScript(spoof, { cores: 8, mem: 8, gpu: "Adreno (TM) 730" });
  const pg = await ctx.newPage();
  await pg.goto(`${base}/${lang}?jdebug`, { waitUntil: "load" });
  await pg.waitForFunction(() => window.__journey && window.__journey.mode() === "3d", null, { timeout: 30000 });
  await pg.waitForTimeout(5000);
  await pg.evaluate((p) => { const r = document.querySelector(".jr"); window.scrollTo(0, r.getBoundingClientRect().top + scrollY + p * (r.offsetHeight - innerHeight)); }, at); await pg.waitForTimeout(3000);
  const st = () => pg.evaluate(() => ({ y: Math.round(scrollY), h: document.documentElement.scrollHeight, top: Math.round(document.querySelector(".jr-slot, .jr")?.getBoundingClientRect().top ?? -1), cls: document.querySelector(".jr")?.className.replace(/\s+/g, " ") }));
  const s0 = await st();
  const frames = [];
  const t0 = Date.now();
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent("ral:tier", { detail: { tier: 1, reason: "test" } })));
  while (Date.now() - t0 < 3200) {
    const buf = await pg.screenshot({ type: "jpeg", quality: 55, scale: "css" });
    frames.push({ t: Date.now() - t0, L: await lum(buf), s: await st(), buf });
  }
  const mode = await pg.evaluate(() => window.__journey?.mode?.());
  const L0 = frames[0].L, minL = Math.min(...frames.map((f) => f.L));
  const jumps = frames.filter((f) => f.s.y !== s0.y || f.s.top !== s0.top || f.s.h !== s0.h).length;
  console.log(`${lang || "en/"}@${at}: frames ${frames.length}, lum first ${L0} min ${minL} last ${frames.at(-1).L}, scroll/layout changes ${jumps}, before ${JSON.stringify(s0)}, after ${JSON.stringify(frames.at(-1).s)}, mode ${mode}`);
  const pick = frames.filter((_, i) => i % Math.max(1, Math.floor(frames.length / 7)) === 0).slice(0, 8);
  pick.forEach((f, i) => fs.writeFileSync(`${out}/f-${at}-${i}.jpg`, f.buf));
  rows.push(pick.map((f, i) => ({ f: `${out}/f-${at}-${i}.jpg`, l: `${at} t${f.t} L${f.L}` })));
  await ctx.close();
}
const st = fs.readdirSync(`${SPST()}`).filter((x) => x.endsWith("-tall.webp")).map((x) => ({ f: `${SPST()}/${x}`, l: x, t: "webp" }));
function SPST() { return out.replace(/fade$/, "st"); }
rows.unshift(st);
const html = `<body style="margin:0;background:#222;color:#fff;font:10px sans-serif">${rows.map((r) => `<div style="display:flex;gap:4px;margin:4px">${r.map((x) => `<figure style="margin:0;width:110px"><img style="width:110px;display:block" src="data:image/${x.t || "jpeg"};base64,${fs.readFileSync(x.f).toString("base64")}"><figcaption>${x.l}</figcaption></figure>`).join("")}</div>`).join("")}</body>`;
await helper.setViewportSize({ width: 960, height: 400 }); await helper.setContent(html); await helper.waitForTimeout(400);
await helper.screenshot({ path: `${out}/sheet.jpg`, type: "jpeg", quality: 70, fullPage: true });
await b.close();
