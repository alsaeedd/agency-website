// Layout audit for the home sections below the hero (section.hm).
// usage: node scripts/perf/layout-audit.mjs <base url> <out dir> [--only 390x664,1440x900] [--langs en,ar]
// qa1: languages run one after the other (r6 ran EN + AR at once and threw on a networkidle wait); each viewport retries up to 3 times.
// Per viewport x language: horizontal overflow, overlapping text, clipped text,
// tap targets < 40px, broken images, console errors. Screenshots each section at
// scroll progress 0.5 (JPEG) for a contact sheet. Prints a grouped JSON summary.
import { chromium } from "playwright-core";
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const base = (argv[0] || "http://localhost:4173").replace(/\/$/, "");
const out = argv[1] || "audit-out";
const opt = {};
for (let i = 2; i < argv.length; i++) if (argv[i].startsWith("--")) opt[argv[i].slice(2)] = argv[++i];
fs.mkdirSync(out, { recursive: true });

let VPS = [[320, 640], [360, 740], [375, 667], [390, 664], [414, 800], [768, 1024], [1024, 768], [1280, 720], [1366, 657], [1440, 900], [1920, 1080], [2560, 1440]];
if (opt.only) VPS = opt.only.split(",").map((s) => s.split("x").map(Number));
const LANGS = (opt.langs || "en,ar").split(",");
const PATHS = { en: "/", ar: "/ar/" };
const PROG = (opt.prog || "0.15,0.5,0.85").split(",").map(Number);

function audit() {
  const vw = innerWidth, vh = innerHeight;
  const secs = [...document.querySelectorAll("section.hm")];
  const name = (el) => {
    const c = (el.getAttribute("class") || "").split(/\s+/).filter(Boolean).slice(0, 2).join(".");
    const t = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 28);
    return `${el.tagName.toLowerCase()}${c ? "." + c : ""}${t ? ` "${t}"` : ""}`;
  };
  const effOpacity = (el) => {
    let o = 1;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden") return 0;
      o *= parseFloat(cs.opacity);
    }
    return o;
  };
  const clipAnc = (el) => {
    for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (/(hidden|clip|auto|scroll)/.test(cs.overflowX + cs.overflowY) || cs.clipPath !== "none") return e;
    }
    return null;
  };
  const inView = (r) => r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw && r.width > 0 && r.height > 0;
  const issues = [];
  const add = (type, el, extra = "") => issues.push(`${type} | ${name(el)}${extra ? " | " + extra : ""}`);
  const texts = [];
  for (const s of secs) {
    for (const el of s.querySelectorAll("*")) {
      if (el.closest("svg") && el.tagName.toLowerCase() !== "svg") continue;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      const r = el.getBoundingClientRect();
      if (!inView(r)) continue;
      const op = effOpacity(el);
      if (op < 0.15) continue;
      // overflow past the viewport without a clipping ancestor
      if ((r.right > vw + 1 || r.left < -1) && !clipAnc(el)) add("overflow-x", el, `L${Math.round(r.left)} R${Math.round(r.right)}`);
      if (hasText) {
        texts.push({ el, r });
        const ca = clipAnc(el);
        if (ca) {
          const cr = ca.getBoundingClientRect();
          const cutY = (r.top < cr.top - 1 && r.bottom > cr.top + 1) || (r.bottom > cr.bottom + 1 && r.top < cr.bottom - 1);
          const cutX = !el.closest(".wk-track") && ((r.left < cr.left - 1 && r.right > cr.left + 1) || (r.right > cr.right + 1 && r.left < cr.right - 1));
          if (cutY || cutX) add("clipped", el, `by ${name(ca).split(" ")[0]} ${cutY ? "Y" : "X"}`);
        }
        if (el.scrollWidth > el.clientWidth + 1 && /hidden|clip/.test(getComputedStyle(el).overflowX)) add("clipped-self", el);
      }
      const tag = el.tagName.toLowerCase();
      if ((tag === "a" || tag === "button" || el.getAttribute("role") === "button") && op > 0.3 && ((el.offsetWidth || r.width) < 40 || (el.offsetHeight || r.height) < 40)) add("tap<40", el, `${el.offsetWidth}x${el.offsetHeight}`);
      if (tag === "img" && el.complete && el.naturalWidth === 0) add("img-broken", el, el.currentSrc || el.src);
    }
  }
  // fit: every sticky element (pin or stacked card) must fit the screen once settled
  for (const s of secs) for (const el of s.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    if (cs.position !== "sticky") continue;
    const top = parseFloat(cs.top) || 0;
    const need = top + Math.max(el.offsetHeight, el.scrollHeight);
    if (need > vh + 1) add("nofit", el, `needs ${Math.round(need)} of ${vh}`);
  }
  // overlapping text: both visible, intersecting > 20% of the smaller, nothing opaque between them
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const x1 = Math.max(a.r.left, b.r.left), x2 = Math.min(a.r.right, b.r.right), y1 = Math.max(a.r.top, b.r.top), y2 = Math.min(a.r.bottom, b.r.bottom);
    if (x2 <= x1 || y2 <= y1) continue;
    const area = (x2 - x1) * (y2 - y1), small = Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
    if (area < 0.2 * small) continue;
    const stack = document.elementsFromPoint((x1 + x2) / 2, (y1 + y2) / 2);
    const ia = stack.findIndex((e) => a.el.contains(e) || e === a.el), ib = stack.findIndex((e) => b.el.contains(e) || e === b.el);
    if (ia >= 0 && ib >= 0) {
      const [lo, hi] = ia < ib ? [ia, ib] : [ib, ia];
      const covered = stack.slice(lo + 1, hi).some((e) => { const bg = getComputedStyle(e).backgroundColor; const m = bg.match(/[\d.]+/g); return e.tagName === "IMG" || (m && (m.length < 4 || +m[3] > 0.85) && bg !== "rgba(0, 0, 0, 0)"); });
      if (covered) continue;
    } else if (ia < 0 && ib < 0) continue;
    issues.push(`overlap | ${name(a.el)} <> ${name(b.el)}`);
  }
  return { issues, docOverflow: document.documentElement.scrollWidth - vw, motion: document.documentElement.dataset.motion || "", tier: document.documentElement.dataset.tier || "" };
}

async function runLang(browser, lang) {
  const summary = {};
  for (const [w, h] of VPS) for (let tryN = 1; tryN <= 3; tryN++) {
    let ctx;
    try {
    const mobile = w < 768;
    ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = [];
    page.on("console", (m) => m.type() === "error" && errs.push("console: " + m.text().slice(0, 160)));
    page.on("pageerror", (e) => errs.push("pageerror: " + String(e).slice(0, 160)));
    page.on("response", (r) => r.status() >= 400 && errs.push(`http ${r.status()}: ${r.url().replace(base, "")}`));
    await page.goto(base + PATHS[lang], { waitUntil: "load", timeout: 45000 });
    await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
    // one slow pass so lazy images and reveals fire
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += Math.round(h * 0.6)) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(90); }
    const secs = await page.evaluate(() => [...document.querySelectorAll("section.hm")].map((s) => ({ id: s.id || s.className.split(" ")[1], top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight })));
    const key = `${w}x${h}`;
    const found = new Set();
    let docOverflow = 0, motion = "";
    for (let si = 0; si < secs.length; si++) {
      const s = secs[si];
      const pinned = s.h > h * 1.3;
      const ps = pinned ? PROG : [0.5];
      for (const p of ps) {
        const y = pinned ? s.top + (s.h - h) * p : s.top - Math.max(0, (h - s.h) / 2);
        await page.evaluate((y) => scrollTo(0, y), Math.round(y));
        await page.waitForTimeout(750);
        const r = await page.evaluate(audit);
        docOverflow = Math.max(docOverflow, r.docOverflow); motion = r.motion + "/" + r.tier;
        r.issues.forEach((i) => found.add(i.startsWith("nofit") ? i : `${s.id} | ${i}`));
        if (p === 0.5) await page.screenshot({ path: path.join(out, `${lang}-${key}-${si}-${s.id}.jpg`), type: "jpeg", quality: 55 });
      }
    }
    summary[key] = { motion, docOverflow, issues: [...found], errors: [...new Set(errs)] };
    await ctx.close();
    break;
    } catch (e) {
      await ctx?.close().catch(() => {});
      if (tryN === 3) summary[`${w}x${h}`] = { motion: "", docOverflow: 0, issues: [], errors: ["crash: " + String(e).slice(0, 160)] };
    }
  }
  return summary;
}

const browser = await chromium.launch({ channel: "msedge", headless: true });
const res = {};
for (const l of LANGS) res[l] = await runLang(browser, l);
await browser.close();
fs.writeFileSync(path.join(out, "audit.json"), JSON.stringify(res, null, 1));
// grouped: issue -> viewports
for (const l of LANGS) {
  const g = {};
  for (const [vp, r] of Object.entries(res[l])) {
    if (r.docOverflow > 0) (g[`DOC overflow-x +${r.docOverflow}`] ||= []).push(vp);
    for (const i of [...r.issues, ...r.errors]) (g[i] ||= []).push(vp);
  }
  console.log(`== ${l} (${Object.keys(g).length} distinct) motion=${Object.values(res[l])[0]?.motion}`);
  for (const [i, v] of Object.entries(g)) console.log(`${i}  @ ${v.length === VPS.length ? "ALL" : v.join(",")}`);
}
