/**
 * Layout audit for the v2 pages (RAL HR, insights hub, article, guide, compliance, 404) x 12 viewports x EN/AR.
 * Checks: horizontal overflow, clipped text, overlapping text, tap targets under 40px,
 * broken images / failed requests, console errors. Optional contact-sheet montages.
 *
 * Run:  npm run build && npx vite preview --port 4317 --strictPort
 *       node scripts/layout-audit.mjs <outDir> [--shots] [--only ralhr,hub] [--base http://localhost:4317] [--pool 1]
 *       node scripts/layout-audit.mjs --sheet docs/redesign/v2/qa --base http://localhost:4317 [--headed]
 * qa1: serial by default (--pool 1; r6's 4-wide pool ran out of RAM and timed out: its 12 "crashes" were the harness, not pages),
 * and every job retries up to 3 times. --sheet writes contact sheets (home + RAL HR, 390 + 1440, EN + AR) and exits.
 * Writes <outDir>/report.json and <outDir>/summary.txt (and <outDir>/montage-<type>.jpg with --shots).
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const pw = (() => { try { return require("playwright"); } catch { return require("playwright-core"); } })();
const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const OUT = path.resolve(args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1]?.startsWith("--") !== true) || "layout-audit");
const BASE = flag("--base") || "http://localhost:4317";
const SHOTS = args.includes("--shots");
const ONLY = (flag("--only") || "").split(",").filter(Boolean);

const PAGES = [
  ["ralhr", "/ral-hr/"],
  ["hub", "/insights/"],
  ["article", "/insights/fair-game-board-hex-maths/"],
  ["guide", "/insights/wps-payroll-bahrain-guide/"],
  ["compliance", "/bahrain-hr-compliance/wps/"],
  ["404", "/404.html"],
].filter(([t]) => !ONLY.length || ONLY.includes(t));
const VPS = [[320, 640], [360, 740], [375, 812], [390, 844], [414, 896], [768, 1024], [1024, 768], [1024, 1366], [1280, 800], [1440, 900], [1920, 1080], [2560, 1440]];
const FULL = new Set([390, 1440]);

const SHEET = flag("--sheet");
if (SHEET) {
  fs.mkdirSync(SHEET, { recursive: true });
  const b = await pw.chromium.launch({ channel: process.env.PW_CHANNEL || "msedge", headless: !args.includes("--headed") });
  for (const [name, p] of [["home", "/"], ["ralhr", "/ral-hr/"]]) for (const [w, h] of [[390, 844], [1440, 900]]) for (const lang of ["en", "ar"]) {
    const mobile = w < 768;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(BASE + (lang === "ar" ? "/ar" : "") + p, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(1500);
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    const n = Math.min(16, Math.max(2, Math.ceil(H / (h * 0.9))));
    const imgs = [];
    for (let i = 0; i < n; i++) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(((H - h) * i) / (n - 1)));
      await page.waitForTimeout(800);
      imgs.push((await page.screenshot({ type: "jpeg", quality: 50 })).toString("base64"));
    }
    await ctx.close();
    const cw = mobile ? 195 : 360, per = mobile ? 8 : 4, W = cw * per + (per + 1) * 16;
    const sp = await b.newPage({ viewport: { width: W, height: 400 } });
    await sp.setContent(`<body style="margin:0;background:#111;width:${W}px;display:flex;flex-wrap:wrap;gap:16px;padding:16px;box-sizing:border-box">${imgs.map((d) => `<img style="width:${cw}px;display:block;outline:2px solid #8b7fb8;outline-offset:3px" src="data:image/jpeg;base64,${d}">`).join("")}</body>`);
    await sp.waitForTimeout(300);
    await sp.screenshot({ path: path.join(SHEET, `${name}-${lang}-${w}.jpg`), type: "jpeg", quality: 55, fullPage: true });
    await sp.close();
    console.log(`sheet ${name}-${lang}-${w}.jpg (${n} frames)`);
  }
  await b.close();
  process.exit(0);
}

fs.mkdirSync(path.join(OUT, "shots"), { recursive: true });

/* Runs in the page. Returns issues found at the current (fully scrolled) state. */
function inspect() {
  const W = innerWidth, sy = scrollY;
  const sel = (el) => {
    const parts = [];
    for (let e = el, i = 0; e && e.nodeType === 1 && i < 4; i++, e = e.parentElement) {
      let s = e.tagName.toLowerCase();
      if (e.id) { parts.unshift(s + "#" + e.id); break; }
      const c = [...e.classList].slice(0, 2).join(".");
      if (c) s += "." + c;
      parts.unshift(s);
    }
    return parts.join(">");
  };
  const vis = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const clipInfo = new Map();
  // Clip rect (viewport coords) from overflow ancestors; scroller = clipped by a horizontal scroll container.
  const clipOf = (el) => {
    if (clipInfo.has(el)) return clipInfo.get(el);
    let r = { l: -1e9, t: -1e9, r: 1e9, b: 1e9, scroller: false, tiny: false, clamp: false, fixed: null };
    const p = el.parentElement;
    if (p && p !== document.documentElement) r = { ...clipOf(p) };
    const cs = getComputedStyle(el);
    if (cs.position === "fixed" || cs.position === "sticky") r.fixed = el; // sticky bars overlap content by design
    if (cs.webkitLineClamp && cs.webkitLineClamp !== "none") r.clamp = true;
    if (cs.textOverflow === "ellipsis") r.clamp = true;
    if (el !== document.body && (cs.overflowX !== "visible" || cs.overflowY !== "visible")) {
      const b = el.getBoundingClientRect();
      if (b.width <= 2 || b.height <= 2) r.tiny = true;
      if (/auto|scroll/.test(cs.overflowX)) r.scroller = true;
      if (cs.overflowX !== "visible") { r.l = Math.max(r.l, b.left); r.r = Math.min(r.r, b.right); }
      if (cs.overflowY !== "visible") { r.t = Math.max(r.t, b.top); r.b = Math.min(r.b, b.bottom); }
    }
    clipInfo.set(el, r);
    return r;
  };
  const issues = [];
  const add = (kind, el, detail) => issues.push({ kind, sel: sel(el), detail });

  // 1. horizontal overflow
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > W + 1) {
    let n = 0;
    for (const el of document.body.querySelectorAll("*")) {
      const b = el.getBoundingClientRect();
      if (b.width === 0 || (b.right <= W + 1 && b.left >= -1)) continue;
      const c = clipOf(el);
      if (c.scroller || c.r <= W + 1 && c.l >= -1) continue;
      if (el.parentElement && (() => { const pb = el.parentElement.getBoundingClientRect(); return pb.right > W + 1 || pb.left < -1; })()) continue;
      add("overflow", el, `scrollWidth ${sw} > ${W}; el ${Math.round(b.left)}..${Math.round(b.right)}`);
      if (++n >= 6) break;
    }
    if (!n) issues.push({ kind: "overflow", sel: "document", detail: `scrollWidth ${sw} > ${W}` });
  }

  // 2. text boxes: clipped + overlapping
  const boxes = [];
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || el.closest("script,style,noscript,template,[hidden]") || !vis(el)) continue;
    const c = clipOf(el);
    if (c.tiny || el.closest(".od-s")) continue; // sr-only; odometer digit strips are masked by design
    const rg = document.createRange();
    rg.selectNodeContents(n);
    for (const q of rg.getClientRects()) {
      if (q.width < 2 || q.height < 4) continue;
      const cut = Math.max(c.l - q.left, q.right - c.r, c.t - q.top, q.bottom - c.b);
      const offX = Math.max(-q.left, q.right - W);
      if (!c.scroller && !c.clamp && (cut > 3 || (offX > 3 && !c.fixed)) && q.right > c.l && q.left < c.r && q.bottom > c.t && q.top < c.b) {
        add("clipped", el, `"${n.nodeValue.trim().slice(0, 40)}" cut ${Math.round(Math.max(cut, offX))}px`);
        break;
      }
      // visible part only
      const L = Math.max(q.left, c.l), R = Math.min(q.right, c.r), T = Math.max(q.top, c.t), B = Math.min(q.bottom, c.b);
      if (R - L < 2 || B - T < 4) continue;
      const off = c.fixed ? 0 : sy;
      boxes.push({ el, node: n, l: L, r: R, t: T + off, b: B + off, fx: c.fixed, deco: !!el.closest("[aria-hidden=true]") });
    }
  }
  boxes.sort((a, b) => a.t - b.t);
  const seen = new Set();
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    for (let j = i + 1; j < boxes.length && boxes[j].t < a.b; j++) {
      const b = boxes[j];
      if (a.node === b.node || a.fx !== b.fx) continue;
      if (a.el.contains(b.el) && a.el !== b.el && false) continue;
      const ix = Math.min(a.r, b.r) - Math.max(a.l, b.l), iy = Math.min(a.b, b.b) - Math.max(a.t, b.t);
      const minH = Math.min(a.b - a.t, b.b - b.t);
      if (ix > 3 && iy > Math.max(4, minH * 0.3)) {
        const k = sel(a.el) + "|" + sel(b.el);
        if (seen.has(k)) continue;
        seen.add(k);
        add(a.deco || b.deco ? "overlap-deco" : "overlap", a.el, `with ${sel(b.el)} "${a.node.nodeValue.trim().slice(0, 25)}" x "${b.node.nodeValue.trim().slice(0, 25)}"${a.deco || b.deco ? " [aria-hidden]" : ""}`);
      }
    }
  }

  // 3. tap targets
  for (const el of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]')) {
    if (!vis(el)) continue;
    const b = el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1 || clipOf(el).tiny || el.type === "range") continue; // range: the 24-30px thumb is the target (WCAG 2.5.8)
    const cs = getComputedStyle(el);
    if (el.tagName === "A" && cs.display === "inline" && el.closest("p,li,td,dd,blockquote,figcaption")) {
      const host = el.closest("p,li,td,dd,blockquote,figcaption");
      if (host.textContent.trim().length > el.textContent.trim().length + 8) continue; // inline text link
    }
    if (b.width < 40 || b.height < 40) add("tap", el, `${Math.round(b.width)}x${Math.round(b.height)} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 30)}"`);
  }

  // 4. broken images
  for (const img of document.images) {
    if (img.complete && img.naturalWidth === 0 && (img.currentSrc || img.getAttribute("src"))) add("image", img, img.currentSrc || img.getAttribute("src"));
  }
  return issues;
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const step = Math.max(200, innerHeight * 0.7);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 70));
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await page.waitForLoadState("networkidle", { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(1300);
}

const browser = await pw.chromium.launch({ channel: process.env.PW_CHANNEL || "msedge" });
const results = [];
const jobs = [];
for (const [w, h] of VPS) for (const [type, p] of PAGES) for (const lang of ["en", "ar"]) jobs.push({ w, h, type, lang, url: (lang === "ar" ? "/ar" : "") + p });

async function run(job, attempt = 1) {
  const mobile = job.w <= 768;
  const ctx = await browser.newContext({ viewport: { width: job.w, height: job.h }, isMobile: mobile, hasTouch: job.w <= 1024, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => { if (m.type() === "error") errs.push({ kind: "console", sel: "-", detail: m.text().slice(0, 160) }); });
  page.on("pageerror", (e) => errs.push({ kind: "console", sel: "pageerror", detail: String(e).slice(0, 160) }));
  page.on("response", (r) => { if (r.status() >= 400 && !r.url().endsWith("/404.html")) errs.push({ kind: "request", sel: String(r.status()), detail: r.url().replace(BASE, "").slice(0, 140) }); });
  page.on("requestfailed", (r) => { const f = r.failure()?.errorText || ""; if (!/ERR_ABORTED/.test(f)) errs.push({ kind: "request", sel: "failed", detail: r.url().replace(BASE, "").slice(0, 120) + " " + f }); });
  try {
    await page.goto(BASE + job.url, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(500);
    await scrollThrough(page);
    const issues = await page.evaluate(inspect);
    const tag = `${job.type}-${job.lang}-${job.w}x${job.h}`;
    if (SHOTS) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(700);
      await page.screenshot({ path: path.join(OUT, "shots", tag + ".jpg"), type: "jpeg", quality: 55 });
      if (FULL.has(job.w)) await page.screenshot({ path: path.join(OUT, "shots", tag + "-full.jpg"), type: "jpeg", quality: 45, fullPage: true });
    }
    results.push({ ...job, issues: [...issues, ...errs] });
  } catch (e) {
    await ctx.close().catch(() => {});
    if (attempt < 3) return run(job, attempt + 1);
    results.push({ ...job, issues: [...errs, { kind: "crash", sel: "-", detail: String(e).slice(0, 160) }] });
    return;
  }
  await ctx.close();
}

const POOL = Math.max(1, +(flag("--pool") || 1));
let next = 0;
await Promise.all(Array.from({ length: POOL }, async () => { while (next < jobs.length) await run(jobs[next++]); }));

// group: kind|type|sel|detail-ish -> where
const groups = new Map();
for (const r of results) for (const i of r.issues) {
  const k = `${i.kind}|${r.type}|${i.sel}|${i.kind === "overflow" || i.kind === "clipped" ? i.detail.replace(/\d+/g, "#") : i.detail.replace(/\d+x\d+/, "")}`;
  if (!groups.has(k)) groups.set(k, { ...i, type: r.type, where: [] });
  groups.get(k).where.push(`${r.lang}${r.w}${r.w === 1024 ? (r.h === 768 ? "l" : "p") : ""}`);
}
const list = [...groups.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.type.localeCompare(b.type));
const counts = list.reduce((m, g) => ((m[g.kind] = (m[g.kind] || 0) + 1), m), {});
let txt = `layout audit ${new Date().toISOString()}  pages=${PAGES.length} jobs=${jobs.length}\ncounts: ${JSON.stringify(counts)}\n\n`;
for (const g of list) txt += `[${g.kind}] ${g.type} ${g.sel} :: ${g.detail} @ ${g.where.join(",")}\n`;
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(results, null, 1));
fs.writeFileSync(path.join(OUT, "summary.txt"), txt);
console.log(txt.split("\n").slice(0, 2).join("\n"));

if (SHOTS) {
  const shot = (f) => "file:///" + path.join(OUT, "shots", f).replace(/\\/g, "/");
  for (const [type] of PAGES) {
    const tops = (lang) => VPS.map(([w, h]) => `<figure><img style="height:190px" src="${shot(`${type}-${lang}-${w}x${h}.jpg`)}"><figcaption>${lang} ${w}x${h}</figcaption></figure>`).join("");
    const fulls = ["en-390x844", "ar-390x844", "en-1440x900", "ar-1440x900"].map((t) => `<figure><img style="width:${t.includes("390") ? 170 : 380}px" src="${shot(`${type}-${t}-full.jpg`)}"><figcaption>${t} full</figcaption></figure>`).join("");
    const html = `<html><body style="margin:0;background:#222;color:#ddd;font:11px sans-serif;width:1800px"><div style="display:flex;flex-wrap:wrap;gap:6px;padding:6px">${tops("en")}</div><div style="display:flex;flex-wrap:wrap;gap:6px;padding:6px">${tops("ar")}</div><div style="display:flex;gap:10px;padding:6px;align-items:flex-start">${fulls}</div><style>figure{margin:0}img{display:block;max-height:3400px;object-fit:cover;object-position:top}</style></body></html>`;
    const f = path.join(OUT, `montage-${type}.html`);
    fs.writeFileSync(f, html);
    const page = await browser.newPage({ viewport: { width: 1800, height: 900 } });
    await page.goto("file:///" + f.replace(/\\/g, "/"));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, `montage-${type}.jpg`), type: "jpeg", quality: 60, fullPage: true });
    await page.close();
  }
}
await browser.close();
