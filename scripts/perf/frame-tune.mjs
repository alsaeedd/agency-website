// v2 phone tool (HANDOFF-mobile.md): node scripts/perf/frame-tune.mjs <base> <outDir> ...
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import fs from "node:fs";
const WT = fileURLToPath(new URL("../../", import.meta.url));
const req = createRequire(WT + "package.json");
const { chromium } = req("playwright-core");
const [base, out, varFile, sizeArg = "390x844", langArg = "en,ar", TW = 150] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const V = JSON.parse(fs.readFileSync(varFile, "utf8"));
const REST = { hero: 0, idea: 0.16, scope: 0.285, web: 0.43, apps: 0.555, auto: 0.665, hr: 0.78, launch: 0.88, end: 0.975 };
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const spoof = (dev) => {
  Object.defineProperty(Navigator.prototype, "hardwareConcurrency", { get: () => dev.cores, configurable: true });
  Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => dev.mem, configurable: true });
  for (const C of [self.WebGLRenderingContext, self.WebGL2RenderingContext]) {
    if (!C) continue; const g = C.prototype.getParameter;
    C.prototype.getParameter = function (p) { return p === 0x9246 ? dev.gpu : g.call(this, p); };
  }
};
const b = await chromium.launch({ channel: "msedge", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const rows = {};
for (const size of sizeArg.split(",")) {
  const [w, h] = size.split("x").map(Number);
  for (const lang of langArg.split(",")) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: ANDROID });
    await ctx.addInitScript(spoof, { cores: 8, mem: 8, gpu: "Adreno (TM) 730" });
    const pg = await ctx.newPage();
    const errs = []; pg.on("pageerror", (e) => errs.push(e.message.slice(0, 150))); pg.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 150)));
    await pg.goto(`${base}/${lang === "ar" ? "ar/" : ""}?jdebug`, { waitUntil: "load" });
    await pg.waitForFunction(() => window.__journey && window.__journey.mode() !== "boot", null, { timeout: 30000 }).catch(() => errs.push("boot"));
    await pg.waitForTimeout(6000);
    for (const [ch, vars] of Object.entries(V)) for (const [i, v] of vars.entries()) {
      await pg.evaluate(({ ch, v }) => { const t = window.__pf?.[ch]; if (!t || !v.p) return; for (const k of Object.keys(t)) delete t[k]; Object.assign(t, v.p || {}); }, { ch, v });
      const at = v.at ?? REST[ch];
      await pg.evaluate((x) => window.__journey.goto(x), Math.max(0, at - 0.01)); await pg.waitForTimeout(250);
      await pg.evaluate((x) => window.__journey.goto(x), at); await pg.waitForTimeout(1700);
      const f = `${out}/${ch}-${i}-${lang}-${w}.jpg`;
      await pg.screenshot({ path: f, type: "jpeg", quality: 60, scale: "css" });
      (rows[process.env.BYLANG ? lang + w : ch] ||= []).push({ label: `${v.l || i} ${lang} ${w}`, f });
    }
    const inf = await pg.evaluate(() => ({ ptier: document.documentElement.dataset.ptier, mode: window.__journey.mode(), st: window.__journey.stats() }));
    console.log(lang, size, JSON.stringify({ ptier: inf.ptier, mode: inf.mode, dpr: inf.st?.dpr }), "errs:", errs.slice(0, 3).join(" | ") || "none");
    await ctx.close();
  }
}
const html = `<body style="margin:0;background:#222;color:#fff;font:11px sans-serif">${Object.entries(rows).map(([ch, it]) => `<div style="display:flex;gap:4px;margin:4px">${it.map((x) => `<figure style="margin:0;width:${TW}px"><img style="width:${TW}px;display:block" src="data:image/jpeg;base64,${fs.readFileSync(x.f).toString("base64")}"><figcaption>${ch} ${x.label}</figcaption></figure>`).join("")}</div>`).join("")}</body>`;
const sp = await b.newPage({ viewport: { width: 1300, height: 400 } });
await sp.setContent(html); await sp.waitForTimeout(300);
await sp.screenshot({ path: `${out}/sheet.jpg`, type: "jpeg", quality: 72, fullPage: true });
await b.close();
