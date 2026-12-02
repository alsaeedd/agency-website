// node qa-phone.mjs <outDir> [paths...]  phone QA 390x844 DPR3 touch, real touch scroll slow + fast
import { chromium } from "playwright";
import fs from "node:fs";
const out = process.argv[2] || "qa-out";
const paths = process.argv.slice(3).length ? process.argv.slice(3) : ["/", "/ar/", "/ral-hr/", "/ar/ral-hr/"];
fs.mkdirSync(out, { recursive: true });
const S3 = ["knightsgate-desktop-full", "palmandplate-desktop-full", "kaakbsemsom-desktop-full", "custompc-desktop-hero", "aljawhara-mobile-hero"];
const b = await chromium.launch({ channel: "msedge", headless: false, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const sheetFiles = [];
for (const path of paths) {
  const tag = path.replace(/\//g, "_") || "_";
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36" });
  const pg = await ctx.newPage();
  const errs = [], warns = [];
  pg.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 140)); if (m.type() === "warning") warns.push(m.text().slice(0, 140)); });
  pg.on("pageerror", (x) => errs.push("pageerror " + x.message.slice(0, 140)));
  await pg.goto(`http://localhost:4317${path}?jdebug&tier=2&live`, { waitUntil: "load" });
  await pg.waitForFunction(() => !window.__journey || window.__journey.mode() !== "boot", null, { timeout: 60000 }).catch(() => errs.push("never left boot"));
  await pg.waitForTimeout(7000);
  const cdp = await ctx.newCDPSession(pg);
  const res = { path, mode: await pg.evaluate(() => window.__journey?.mode() ?? "none") };
  for (const [pass, speed, step] of [["slow", 0, 300], ["fast", 0, 520]]) {
    await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(1200);
    // in-page per-frame recorder
    await pg.evaluate((s3) => {
      const jr = document.querySelector("#journey"), wk = document.querySelector(".wk"), pin = document.querySelector(".wk-pin");
      const cl = document.querySelector("#clients"), drift = document.querySelector(".cl-drift"), track = document.querySelector(".cl-track");
      const rec = (window.__rec = { f: [], stop: false });
      const abs = (e) => e.getBoundingClientRect().top + scrollY;
      const tick = () => {
        if (rec.stop) return;
        const y = scrollY, H = innerHeight;
        const r = { y };
        if (jr) { const t = abs(jr); r.jp = (y - t) / (jr.offsetHeight - H); }
        if (window.__scr) r.un = window.__scr.filter((s) => s3.includes(s.slot) && s.mat.uniforms.uHas.value < 0.5).length;
        if (wk && pin) { const a = wk.getBoundingClientRect(), p = pin.getBoundingClientRect(); r.wkT = a.top; r.wkB = a.bottom; r.pT = p.top; r.pB = p.bottom; }
        if (cl && drift) { const a = cl.getBoundingClientRect(); if (a.bottom > 0 && a.top < H) { r.dx = new DOMMatrix(getComputedStyle(drift).transform).m41; r.tx = new DOMMatrix(getComputedStyle(track).transform).m41; } }
        rec.f.push(r);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, S3);
    const total = await pg.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const shots = [];
    let guard = 0;
    while ((await pg.evaluate(() => scrollY)) < total - 5 && guard++ < 400) {
      // real touch drag (synthesizeScrollGesture touch does not scroll in emulation): slow = hold before release (no fling), fast = flick
      const n = pass === "slow" ? 14 : 5, y0 = 720;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 195, y: y0 }] });
      for (let i = 1; i <= n; i++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: 195, y: y0 - (step * i) / n }] });
        await pg.waitForTimeout(pass === "slow" ? 30 : 12);
        if (i % (pass === "slow" ? 7 : 3)) continue;
        const st = await pg.evaluate(() => { const jr = document.querySelector("#journey"); const wk = document.querySelector(".wk");
          return { jp: jr ? (scrollY - (jr.getBoundingClientRect().top + scrollY)) / (jr.offsetHeight - innerHeight) : -1, wkB: wk ? wk.getBoundingClientRect().bottom : 9e9 }; });
        const inCh3 = st.jp > 0.36 && st.jp < 0.50 && pass === "slow" && shots.filter((s) => s.k === "c").length < 14;
        const atWkEnd = st.wkB > -200 && st.wkB < 1000 && shots.filter((s) => s.k === "w" && s.pass === pass).length < 4;
        if (inCh3 || atWkEnd) { const f = `${out}/${tag}-${pass}-${shots.length}.jpg`; await pg.screenshot({ path: f, type: "jpeg", quality: 55, scale: "css" }); shots.push({ k: inCh3 ? "c" : "w", pass, f, jp: +st.jp.toFixed(3), wkB: Math.round(st.wkB) }); }
      }
      if (pass === "slow") await pg.waitForTimeout(120);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await pg.waitForTimeout(pass === "slow" ? 60 : 350);
    }
    await pg.waitForTimeout(600);
    const f = await pg.evaluate(() => { window.__rec.stop = true; return window.__rec.f; });
    // analysis
    const ch3 = f.filter((r) => r.jp > 0.372 && r.jp < 0.492 && r.un !== undefined);
    const dark = ch3.filter((r) => r.un > 0).length;
    let wkJump = 0, wkStuck = 0, wkGap = 0;
    for (let i = 1; i < f.length; i++) {
      const a = f[i - 1], c = f[i];
      if (c.pT === undefined || a.pT === undefined) continue;
      const dy = c.y - a.y, dp = c.pT - a.pT;
      // pin either stays put (stuck phase, dp~0) or moves with the page (dp ~ -dy); anything else is a jump
      if (Math.abs(dp) > 2 && Math.abs(dp + dy) > 2) wkJump++;
      if (c.pB > c.wkB + 1) wkStuck++; // pin hanging past its section = stuck
      if (c.wkB < 844 && c.wkB > 0 && c.pB < c.wkB - 2) wkGap++; // blank band between pin bottom and section end
    }
    const cl = f.filter((r) => r.dx !== undefined);
    let clCorr = 0;
    for (let i = 1; i < cl.length; i++) if (cl[i].y !== cl[i - 1].y && cl[i].dx !== cl[i - 1].dx) clCorr++;
    const moving = cl.filter((r, i) => i && r.y !== cl[i - 1].y).length;
    const trackRun = new Set(cl.map((r) => Math.round(r.tx))).size;
    res[pass] = { frames: f.length, ch3Frames: ch3.length, ch3Unfilled: dark, wkFrames: f.filter((r) => r.pT !== undefined).length, wkJump, wkStuck, wkGap,
      clFrames: cl.length, clDriftWithScroll: `${clCorr}/${moving}`, clDriftRange: cl.length ? [Math.min(...cl.map((r) => r.dx)), Math.max(...cl.map((r) => r.dx))].map((v) => +v.toFixed(1)) : null, clTrackDistinct: trackRun };
    sheetFiles.push(...shots.map((s) => s.f));
    res[pass].shots = shots.map((s) => `${s.k}${s.jp >= 0 ? s.jp : ""}/${s.wkB}`).join(" ");
  }
  // devices intersection probe at the ch03 rests (home only)
  if (await pg.evaluate(() => !!window.__s3)) {
    const gaps = [];
    for (const p of [0.38, 0.392, 0.41, 0.432, 0.45, 0.472, 0.49]) {
      await pg.evaluate((v) => window.__journey.goto(v), p); await pg.waitForTimeout(900);
      const r = await pg.evaluate(() => window.__s3());
      gaps.push(Math.min(...r.pairs.map((x) => x.gap)));
    }
    await pg.evaluate(() => window.__journey.goto(null));
    res.s3MinGap = gaps;
  }
  // contact chips
  await pg.evaluate(() => { const bt = document.querySelector(".navbar-contact-btn"); bt && bt.click(); });
  await pg.waitForTimeout(1200);
  res.chips = await pg.evaluate(() => Array.from(document.querySelectorAll(".contact-chip")).map((e) => e.textContent.trim()).join("|"));
  res.overflowX = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  res.dir = await pg.evaluate(() => document.documentElement.dir || "ltr");
  res.errors = errs.length ? errs.slice(0, 4) : 0;
  res.warns = warns.filter((w) => !/GPU stall|WebGL/.test(w)).slice(0, 4);
  console.log(JSON.stringify(res));
  await ctx.close();
}
// one reduced contact sheet for all shots
const sp = await b.newPage({ viewport: { width: 1400, height: 600 } });
const imgs = sheetFiles.map((f) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/jpeg;base64,${fs.readFileSync(f).toString("base64")}"><span style="position:absolute;top:0;left:2px;color:#ff0;font:10px monospace;background:#000">${f.split("/").pop()}</span></div>`).join("");
await sp.setContent(`<body style="margin:0;background:#333;display:grid;grid-template-columns:repeat(12,1fr);gap:2px;width:1400px">${imgs}</body>`);
await sp.waitForTimeout(400);
await sp.screenshot({ path: `${out}/sheet.jpg`, type: "jpeg", quality: 60, fullPage: true });
await b.close();
