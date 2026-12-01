// Phone checks for the v2 journey (HANDOFF-mobile.md): node scripts/perf/mobile-shots.mjs <stills|shots|webkit|all> <base> <outDir>
// stills = re-render public/journey/*-tall.webp (+ dist); shots = 390x844 + 360x780 EN/AR sheets; webkit = iPhone UA (WKQ="&tier=2" env to force, WKL=ar/ for AR).
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
const [mode, base, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const WT = fileURLToPath(new URL("../../", import.meta.url)); // repo root
const req = createRequire(WT + "package.json");
const KEYS = { idea: 0.16, scope: 0.285, web: 0.43, apps: 0.555, auto: 0.665, hr: 0.78, launch: 0.88, end: 0.975 };
const RESTS = [0, ...Object.values(KEYS)];
const GPUARGS = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];
const ANDROID = (m) => `Mozilla/5.0 (Linux; Android 14; ${m}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36`;
const IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const errsOf = (pg) => { const e = []; pg.on("console", (m) => { if (m.type() === "error") e.push(m.text().slice(0, 160)); }); pg.on("pageerror", (x) => e.push("pageerror " + x.message.slice(0, 160))); return e; };
const spoof = (dev) => {
  Object.defineProperty(Navigator.prototype, "hardwareConcurrency", { get: () => dev.cores, configurable: true });
  if (dev.mem) Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => dev.mem, configurable: true });
  for (const C of [self.WebGLRenderingContext, self.WebGL2RenderingContext]) {
    if (!C) continue;
    const g = C.prototype.getParameter;
    C.prototype.getParameter = function (p) { return p === 0x9246 ? dev.gpu : g.call(this, p); };
  }
};
async function sheet(browser, files, path, cols, w = 1200) {
  const pg = await browser.newPage({ viewport: { width: w, height: 600 } });
  const imgs = files.map((f) => `<img style="width:100%;display:block" src="data:image/${f.endsWith("webp") ? "webp" : "jpeg"};base64,${fs.readFileSync(f).toString("base64")}">`).join("");
  await pg.setContent(`<body style="margin:0;background:#333;display:grid;grid-template-columns:repeat(${cols},1fr);gap:3px;width:${w}px">${imgs}</body>`);
  await pg.waitForTimeout(300);
  await pg.screenshot({ path, type: "jpeg", quality: 72, fullPage: true });
  await pg.close();
}
const info = (pg) => pg.evaluate(() => ({ ptier: document.documentElement.dataset.ptier, mode: window.__journey?.mode(), stats: window.__journey?.stats() }));

async function stills() {
  const { chromium } = req("playwright-core");
  const b = await chromium.launch({ channel: "msedge", headless: true, args: GPUARGS });
  const enc = await b.newPage();
  const files = [], errLists = [];
  // r4: EN and AR each get their own tall stills (AR frames and labels its world differently)
  for (const lang of ["", "ar/"]) {
    const pg = await b.newPage({ viewport: { width: 390, height: 844 } });
    errLists.push(errsOf(pg));
    await pg.goto(`${base}/${lang}?jdebug&tier=3`, { waitUntil: "load" });
    await pg.waitForFunction(() => window.__journey?.ready(), null, { timeout: 30000 });
    await pg.waitForTimeout(9000);
    for (const [k, p] of Object.entries(KEYS)) {
      await pg.evaluate((v) => window.__journey.goto(v), p);
      await pg.waitForTimeout(2600);
      const raw = await pg.evaluate(() => window.__journey.still(1080, 2340));
      const url = await enc.evaluate(async (u) => {
        const im = new Image(); im.src = u; await im.decode();
        const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
        c.getContext("2d").drawImage(im, 0, 0);
        return c.toDataURL("image/webp", 0.74);
      }, raw);
      const buf = Buffer.from(url.split(",")[1], "base64");
      const name = `${k}-tall${lang ? "-ar" : ""}.webp`;
      for (const d of ["public/journey/", "dist/journey/"]) fs.writeFileSync(`${WT}${d}${name}`, buf);
      fs.writeFileSync(`${out}/${name}`, buf);
      files.push(`${out}/${name}`);
      console.log(`still ${name} ${Math.round(buf.length / 1024)} KB`);
    }
    await pg.close();
  }
  const errs = errLists.flat();
  await sheet(b, files, `${out}/stills-sheet.jpg`, 8, 1000);
  console.log("stills errors:", errs.slice(0, 4).join(" | ") || "none");
  await b.close();
}

async function shots() {
  const { chromium } = req("playwright-core");
  const b = await chromium.launch({ channel: "msedge", headless: true, args: GPUARGS });
  const mid = { cores: 8, mem: 8, gpu: "Adreno (TM) 730" }, low = { cores: 8, mem: 4, gpu: "Mali-G57 MC2" };
  const combos = [["m390-en", 390, 844, 3, "", mid], ["m390-ar", 390, 844, 3, "ar", mid], ["m360-en", 360, 780, 2, "", mid], ["m360-ar", 360, 780, 2, "ar", mid], ["low360-en", 360, 780, 2, "", low]];
  for (const [id, w, h, dpr, lang, dev] of combos) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true, userAgent: ANDROID("Pixel 7") });
    await ctx.addInitScript(spoof, dev);
    const pg = await ctx.newPage();
    const errs = errsOf(pg);
    await pg.goto(`${base}/${lang ? lang + "/" : ""}?jdebug`, { waitUntil: "load" });
    await pg.waitForFunction(() => window.__journey && window.__journey.mode() !== "boot", null, { timeout: 30000 }).catch(() => errs.push("never left boot"));
    await pg.waitForTimeout(7000);
    const files = [];
    for (const [i, p] of RESTS.entries()) {
      await pg.evaluate((v) => window.__journey.goto(v), p);
      await pg.waitForTimeout(1900);
      const f = `${out}/${id}-${i}.jpg`;
      await pg.screenshot({ path: f, type: "jpeg", quality: 70, scale: "css" });
      files.push(f);
    }
    const inf = await info(pg);
    console.log(id, JSON.stringify({ ptier: inf.ptier, mode: inf.mode, dpr: inf.stats?.dpr, calls: inf.stats?.calls, tris: inf.stats?.tris }), "errors:", errs.slice(0, 3).join(" | ") || "none");
    await sheet(b, files, `${out}/${id}-sheet.jpg`, 9, 1800);
    await ctx.close();
  }
  await b.close();
}

async function wk() {
  const pc = createRequire("C:/Users/Suhaib/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/")("playwright-core");
  let b;
  try { b = await pc.webkit.launch({ headless: true }); } catch (e) { b = await pc.webkit.launch({ headless: true, executablePath: "C:/Users/Suhaib/AppData/Local/ms-playwright/webkit-2359/Playwright.exe" }); }
  const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IOS });
  await ctx.addInitScript(() => { window.__tev = []; addEventListener("ral:tier", (e) => window.__tev.push(e.detail)); });
  const pg = await ctx.newPage();
  const errs = errsOf(pg);
  const nav = await (async () => { await pg.goto(`${base}/${process.env.WKL || ""}?jdebug${process.env.WKQ || ""}`, { waitUntil: "load" }); return pg.evaluate(() => ({ t0: document.documentElement.dataset.ptier, hc: navigator.hardwareConcurrency, dm: navigator.deviceMemory ?? null, gl2: !!document.createElement("canvas").getContext("webgl2"), tev: window.__tev })); })();
  await pg.waitForFunction(() => window.__journey && window.__journey.mode() !== "boot", null, { timeout: 40000 }).catch(() => errs.push("never left boot"));
  await pg.waitForTimeout(8000);
  const files = [];
  for (const [i, p] of [0, 0.285, 0.43, 0.78, 0.975].entries()) {
    await pg.evaluate((v) => window.__journey.goto(v), p);
    await pg.waitForTimeout(2500);
    const f = `${out}/wk${process.env.WKL ? "-ar" : ""}-${i}.jpg`;
    await pg.screenshot({ path: f, type: "jpeg", quality: 70, scale: "css" });
    files.push(f);
  }
  const inf = await info(pg);
  await sheet(b, files, `${out}/wk${process.env.WKL ? "-ar" : ""}-sheet.jpg`, 5, 1300);
  console.log("webkit" + (process.env.WKL ? " ar" : " en"), JSON.stringify({ nav, ptier: inf.ptier, mode: inf.mode, stats: inf.stats }), "errors:", errs.slice(0, 4).join(" | ") || "none");
  await b.close();
  const { chromium } = req("playwright-core");
  const c = await chromium.launch({ channel: "msedge", headless: true });
  await sheet(c, files, `${out}/wk-sheet.jpg`, 5, 1000);
  await c.close();
}

const run = async (n, f) => { try { await f(); } catch (e) { console.log(n, "FAILED", String(e).slice(0, 300)); } };
if (mode === "stills" || mode === "all") await run("stills", stills);
if (mode === "shots" || mode === "all") await run("shots", shots);
if (mode === "webkit" || mode === "all") await run("webkit", wk);
