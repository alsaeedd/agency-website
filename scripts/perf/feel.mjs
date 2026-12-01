#!/usr/bin/env node
/*
 * scripts/perf/feel.mjs : scroll "feel" harness. Measures what a person feels, not what a bot sees.
 *
 * README
 * Why this exists: programmatic scrollTo in headless Chromium hid the lag the owner felt in real Edge.
 *   - Headless renders at 60 Hz. His monitor runs at 144 Hz, so the frame budget is ~7 ms, not 16.7 ms.
 *   - Headless often has no WebGL, so src/lib/deviceProfile.ts serves the static T0 page (no Lenis, no scrub).
 *   - scrollTo skips the wheel path entirely (Lenis smoothing, native smooth scroll, ScrollTrigger scrub).
 *   This harness drives HEADED Edge on the real GPU and monitor with real wheel / trackpad / key / touch
 *   input, and scores frame pacing against the refresh rate it measures on the page.
 *
 * Run:  node scripts/perf/feel.mjs <url> [url ...] [options]
 *   --profiles desktop,oldlap,mid,low  rows to run (default: desktop,mid,low; oldlap = headed 1366x768 DPR 1, 4x CPU)
 *        desktop  headed Edge, real GPU + vsync, maximized, wheel notches / trackpad bursts / PageDown
 *        mid      emulated mid phone 390x844 dpr3, touch flings, 4x CPU, Adreno 730, 8 cores, 8 GB (T2)
 *        low      emulated low phone 360x780 dpr2, touch flings, 6x CPU, Mali-G57, 8 cores, 4 GB (T1)
 *   --monitors 0[,1920,-1920]   desktop window x positions, one desktop run per monitor (default 0 = primary)
 *   --window 1920x1080          desktop window size (the site tiers on width: under 1024 px is not T3)
 *   --patterns wheel,pad,keys   desktop input patterns (phones always use touch flings)
 *   --trace [--trace-profiles desktop,mid]  CDP trace of the first wheel/touch pass per profile (+ top GPU/raster costs per long frame): per-thread busy %, top costs,
 *                               painted area per frame, compositor dropped frames
 *   --warm                      run every pattern twice in the same page: C = cold (first raster/decode), W = warm (GPU + image cache hot); --trace traces the cold pass (warm has no long frames)
 *   --modes fresh,returning     fresh = new temp profile (first visit ever, empty GPU shader cache); returning = persistent
 *                               profile primed by one neutral-site visit (--prime <url>, default en.wikipedia.org), browser
 *                               closed, HTTP cache deleted, relaunched: a real Edge user's first visit (r6). Label suffix R.
 *   --trace-load                with --trace: trace from navigation start through the cold pass (shader compiles at load)
 *   --nofx <list|all>           A/B: strip filter,backdrop,shadow,mask,blend,gradient,willchange page-wide (r5/r7 compile bisect)
 *   --no3d                      A/B: getContext("webgl2") returns null, so the Journey serves its stills (tier unchanged)
 *   SW line (r9): warm-up start/duration/done, slots + held ms, and from load to the first scroll: frames > 50 ms (heroN50/heroMax),
 *                 those inside a warm-up hold with no input (hidden50: render loop paused, nothing due to move) and the rest
 *                 (vis50/visMax = visible hitches while the hero is on screen)
 *   --swcheck                   r9: in place of the 3 s post-load wait, screenshots + post-load requests + console errors around
 *                               the warm-up (SWCHECK line; pair with --patterns keys, compare ?sw against --nosw)
 *   --nosw                      A/B: pre-set the shader warm-up's done key so src/lib/shaderWarmup.ts skips (harness only)
 *   --cap-min 20                global time cap in minutes
 *   --max-s 20                  cap seconds per pattern (every pattern also stops at the page bottom)
 *   --out <dir>                 JSON + traces (default: <os tmp>/feel-<timestamp>)
 *   --channel msedge            or chrome / chromium
 *   --summarize <trace.json>    print the summary of a saved trace and exit
 * Needs `playwright` (no browser download for msedge). Resolution order: repo node_modules, PW_MODULE env,
 *   then an auto-install into <os tmp>/feel-pw. Hard caps: per run timeout, per gesture timeout, global 20 min.
 *
 * Columns: hz = rAF cadence measured at idle | tier = html[data-ptier] at start>end, L = Lenis active
 *   drop% = frames missed vs that cadence | p50/p95/p99 = rAF interval ms
 *   stall% = frames with no scroll movement inside a gesture (high = steppy, notch-by-notch scroll)
 *   pat! = THROTTLED: the browser stopped producing frames (window hidden/occluded); rerun with the window in front
 *   jump = p95 px moved per frame | loaf = long animation frames n/worst ms | lt = long tasks n/worst ms
 *   d60% = phones only: expected dropped vsyncs on a real 60 Hz phone (sum of max(0, dt/16.7 - 1) over the window);
 *          headless phones tick at the host vsync (145 Hz here), which makes raw drop% look worse than a real phone
 *   max = worst rAF interval in the scroll window (window starts > 4 s after load) | settle = desktop only, median ms
 *          from one wheel notch until scroll moves < 0.5 px/frame (3 probes at 30/50/70% of the page)
 * Targets (v2 final): desktop drop% < 2, mid d60% < 8, low d60% < 12, max < 50 ms, settle < 350 ms, CLS < 0.05.
 */
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const require = createRequire(import.meta.url);
function loadPlaywright() {
  const tries = [() => require("playwright"), () => require("@playwright/test")];
  if (process.env.PW_MODULE) tries.unshift(() => require(process.env.PW_MODULE));
  const cache = path.join(os.tmpdir(), "feel-pw");
  tries.push(() => require(path.join(cache, "node_modules", "playwright")));
  for (const t of tries) { try { return t(); } catch { /* next */ } }
  console.error("feel: installing playwright into " + cache + " (one time)");
  fs.mkdirSync(cache, { recursive: true });
  execSync("npm i playwright@1.49.1 --no-audit --no-fund --silent --prefix .", {
    cwd: cache, stdio: "inherit", env: { ...process.env, PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: "1" },
  });
  return require(path.join(cache, "node_modules", "playwright"));
}

// ---------- args ----------
const argv = process.argv.slice(2);
const opt = { profiles: "desktop,mid,low", monitors: "0", window: "1920x1080", patterns: "wheel,pad,keys", out: "", channel: "msedge", "max-s": "20", trace: false };
const urls = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--trace" || a === "--warm" || a === "--trace-load" || a === "--nosw" || a === "--no3d" || a === "--swcheck") opt[a.slice(2)] = true;
  else if (a.startsWith("--")) { const [k, v] = a.slice(2).split("="); opt[k] = v ?? argv[++i]; }
  else urls.push(normUrl(a));
}
if (!urls.length && !opt.summarize) {
  console.error("usage: node scripts/perf/feel.mjs <url> [url ...] [--profiles desktop,mid,low] [--monitors 0,1920] [--trace]");
  process.exit(2);
}
const { chromium } = loadPlaywright();
const MAX_MS = Number(opt["max-s"]) * 1000;
const TRACE_CATS = ["devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.frame", "toplevel", "gpu", "v8.execute", "v8.compile", "v8", "blink", "cc", "viz", "blink.user_timing",
  "disabled-by-default-skia.shaders", "gpu.dawn", "gpu.angle"];
const ctxOpts = (P) => (P.headed ? { viewport: null } : { viewport: P.vp, deviceScaleFactor: P.dpr, isMobile: true, hasTouch: true, userAgent: P.ua });
const RUN_MS = 120000 + 4 * (MAX_MS + 8000);
const OUT = opt.out || path.join(os.tmpdir(), "feel-" + Date.now());
fs.mkdirSync(OUT, { recursive: true });
const CAP_MIN = Number(opt["cap-min"] || 20);
setTimeout(() => { console.error(`feel: global ${CAP_MIN} min cap hit, exiting`); process.exit(3); }, CAP_MIN * 60000).unref();

// ---------- helpers ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + " timed out")), ms))]);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const r1 = (x) => (Math.round(x * 10) / 10).toString();
if (opt.summarize) { console.log(JSON.stringify(summarizeTrace(opt.summarize, { vw: 1920, vh: 1080 }), null, 1)); process.exit(0); }

const ANDROID = (m) => `Mozilla/5.0 (Linux; Android 14; ${m}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36`;
const PROFILES = {
  desktop: { headed: true, cpu: 1 },
  oldlap: { headed: true, cpu: 4, win: "1366,768", dpr1: true }, // old laptop: 1366x768, DPR 1, 4x CPU, real wheel
  mid: { headed: false, cpu: 4, vp: { width: 390, height: 844 }, dpr: 3, ua: ANDROID("Pixel 7"), dev: { gpu: "Adreno (TM) 730", cores: 8, mem: 8 } },
  low: { headed: false, cpu: 6, vp: { width: 360, height: 780 }, dpr: 2, ua: ANDROID("SM-A145F"), dev: { gpu: "Mali-G57 MC2", cores: 8, mem: 4 } },
};

// Runs in the page before any site script.
function probe(dev) {
  if (dev) {
    try {
      Object.defineProperty(Navigator.prototype, "hardwareConcurrency", { get: () => dev.cores, configurable: true });
      Object.defineProperty(Navigator.prototype, "deviceMemory", { get: () => dev.mem, configurable: true });
      for (const C of [self.WebGLRenderingContext, self.WebGL2RenderingContext]) {
        if (!C) continue;
        const g = C.prototype.getParameter;
        C.prototype.getParameter = function (p) { return p === 0x9246 ? dev.gpu : g.call(this, p); };
      }
    } catch { /* ignore */ }
  }
  const F = (window.__feel = { lastIn: 0, rec: false, frames: [], loaf: [], lt: [], cls: 0, lcp: 0, tierEv: [], shifts: [] });
  const desc = (n) => { if (n && n.nodeType !== 1) n = n.parentElement; if (!n) return "?"; const c = typeof n.className === "string" ? n.className.trim().split(/\s+/).slice(0, 2).join(".") : ""; return n.tagName.toLowerCase() + (n.id ? "#" + n.id : "") + (c ? "." + c : ""); };
  const obs = (type, cb) => { try { new PerformanceObserver((l) => l.getEntries().forEach(cb)).observe({ type, buffered: true }); } catch { /* unsupported */ } };
  obs("long-animation-frame", (e) => F.loaf.push({
    t: e.startTime, d: e.duration, b: e.blockingDuration,
    sl: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0,
    s: (e.scripts || []).map((s) => ({ u: (s.sourceURL || "").split("/").pop().split("?")[0], f: s.sourceFunctionName || "", i: s.invoker || "", d: s.duration, fl: s.forcedStyleAndLayoutDuration || 0 })),
  }));
  obs("longtask", (e) => F.lt.push({ t: e.startTime, d: e.duration }));
  obs("layout-shift", (e) => { if (e.hadRecentInput) return; F.cls += e.value; F.shifts.push({ t: Math.round(e.startTime), v: +e.value.toFixed(4), src: (e.sources || []).slice(0, 3).map((s) => `${desc(s.node)} y${Math.round(s.previousRect.y)}>${Math.round(s.currentRect.y)} h${Math.round(s.previousRect.height)}>${Math.round(s.currentRect.height)}`) }); });
  obs("largest-contentful-paint", (e) => { F.lcp = e.startTime; });
  addEventListener("ral:tier", (e) => F.tierEv.push({ t: Math.round(performance.now()), ...(e.detail || {}) }));
  for (const ev of ["wheel", "touchend", "keydown"]) addEventListener(ev, () => { F.lastIn = performance.now(); (F.ins ||= []).push(F.lastIn); }, { capture: true, passive: true });
  let last = 0;
  F.pre = []; // every rAF interval since load (flat t,dt), for the warm-up window stats (r8)
  const tick = (t) => { if (last && F.pre.length < 9000) F.pre.push(t, t - last); if (F.rec && last) { F.frames.push([t, t - last, scrollY]); if (t - last > 50) performance.mark(`feel-long:${Math.round(t - last)}:${Math.round(scrollY)}`); } last = t; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

const ENV = () => {
  const h = document.documentElement;
  let gpu = "";
  try { const gl = document.createElement("canvas").getContext("webgl"); const x = gl && gl.getExtension("WEBGL_debug_renderer_info"); gpu = gl ? (x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : "?") : "none"; } catch { gpu = "err"; }
  const secs = [...document.querySelectorAll("section, footer")].map((el) => ({
    id: el.id || String(el.className).split(" ")[0] || el.tagName.toLowerCase(),
    top: Math.round(el.getBoundingClientRect().top + scrollY), h: Math.round(el.offsetHeight),
  })).filter((s) => s.h > 120);
  return { path: location.pathname, title: document.title.slice(0, 32), cpu: window.__ralCpu ?? null, ptier: h.dataset.ptier ?? "-", motion: h.dataset.motion ?? "", lenis: /\blenis\b/.test(h.className), dpr: devicePixelRatio,
    screen: `${screen.width}x${screen.height}@${screenX}`, vw: innerWidth, vh: innerHeight, max: document.scrollingElement.scrollHeight - innerHeight, gpu, secs };
};
/** shader warm-up (r9): window, held slots, and hero frames from load to the first scroll split into hidden
 * (inside a hold, no input: render loop paused, nothing due to move) and visible (everything else) */
const SWSTAT = () => {
  const E = (n) => performance.getEntriesByName(n).map((x) => x.startTime), g = (n) => E(n)[0];
  const a = g("sw:start"), b = g("sw:end") ?? g("sw:stop"), H = E("sw:hold"), G = E("sw:go"), I = __feel.ins || [];
  const nav = performance.getEntriesByType("navigation")[0], L = nav ? nav.loadEventEnd : 0, now = performance.now(), P = __feel.pre;
  // qa1: count from the first paint; the frame that ends at first paint is the cold first raster (GPU pipeline compiles), not a hitch the user sees
  const FP = (performance.getEntriesByName("first-contentful-paint")[0] || performance.getEntriesByName("first-paint")[0])?.startTime ?? 0;
  const hidden = (t, d) => H.some((h, i) => t - d >= h - 20 && t <= (G[i] ?? now) + 5) && !I.some((x) => x >= t - d && x <= t);
  let n50 = 0, max = 0, h50 = 0, v50 = 0, vmax = 0, hold = 0;
  for (let i = 0; i < P.length; i += 2) {
    const t = P[i], d = P[i + 1];
    if (t < L || t - d < FP - 1) continue;
    if (d > 50) n50++;
    max = Math.max(max, d);
    if (hidden(t, d)) { if (d > 50) h50++; continue; }
    vmax = Math.max(vmax, d);
    if (d > 50) v50++;
  }
  H.forEach((h, i) => { hold += (G[i] ?? now) - h; });
  return { at: a == null ? null : Math.round(a), dur: a == null ? 0 : Math.round((b ?? now) - a), done: g("sw:end") != null, slots: H.length, holdMs: Math.round(hold),
    heroN50: n50, heroMax: Math.round(max), hidden50: h50, vis50: v50, visMax: Math.round(vmax) };
};
const atBottom = (page) => page.evaluate(() => scrollY >= document.scrollingElement.scrollHeight - innerHeight - 4).catch(() => true);

async function window_(page, fn) {
  const t0 = await page.evaluate(() => { __feel.frames = []; __feel.rec = true; return performance.now(); });
  await fn();
  await sleep(700); // let smoothing settle
  return page.evaluate((t0) => {
    const F = __feel; F.rec = false; const t1 = performance.now();
    return { vis: document.visibilityState + (document.hasFocus() ? "" : ",nofocus"), frames: F.frames, loaf: F.loaf.filter((l) => l.t >= t0 && l.t <= t1), lt: F.lt.filter((l) => l.t >= t0 && l.t <= t1) };
  }, t0);
}

// ---------- input patterns ----------
const PATTERNS = {
  async wheel(page, env, end) { // mouse wheel notches at human cadence
    await page.mouse.move(env.vw / 2, env.vh / 2);
    for (let n = 1; Date.now() < end && n < 400; n++) {
      await page.mouse.wheel(0, 100);
      await sleep(50 + rnd() * 70);
      if (n % 5 === 0 && (await atBottom(page))) break;
    }
  },
  async pad(page, env, end) { // trackpad flicks: small decaying deltas
    await page.mouse.move(env.vw / 2, env.vh / 2);
    while (Date.now() < end) {
      for (let d = 25 + rnd() * 30; d > 1 && Date.now() < end; d *= 0.9) { await page.mouse.wheel(0, Math.round(d)); await sleep(8); }
      await sleep(150 + rnd() * 250);
      if (await atBottom(page)) break;
    }
  },
  async keys(page, env, end) { // PageDown presses
    for (let i = 0; i < 40 && Date.now() < end; i++) {
      await page.keyboard.press("PageDown");
      await sleep(350 + rnd() * 150);
      if (i % 3 === 2 && (await atBottom(page))) break;
    }
  },
  async touch(page, env, end, cdp) { // finger swipes with real touch events; the release velocity makes a fling
    const x = Math.round(env.vw / 2), send = (p) => withTimeout(cdp.send("Input.dispatchTouchEvent", p), 5000, "touch").catch(() => {});
    for (let i = 0; i < 80 && Date.now() < end; i++) {
      let y = Math.round(env.vh * 0.78);
      const dy = Math.round(env.vh * 0.04 + rnd() * 12);
      await send({ type: "touchStart", touchPoints: [{ x, y }] });
      for (let k = 0; k < 10; k++) { y -= dy; await sleep(16); await send({ type: "touchMove", touchPoints: [{ x, y }] }); }
      await send({ type: "touchEnd", touchPoints: [] });
      await sleep(350 + rnd() * 300);
      if (await atBottom(page)) break;
    }
  },
};

const d60 = (v) => { const T = 1000 / 60; let m = 0, s = 0; for (const d of v) { m += Math.max(0, d / T - 1); s += d; } return s ? (m / (s / T)) * 100 : 0; };
function stats(w, R, env, phone) {
  const fr = w.frames, dts = fr.map((f) => f[1]);
  let missed = 0;
  for (const d of dts) missed += Math.max(0, Math.round(d / R) - 1);
  const dy = fr.slice(1).map((f, i) => Math.abs(f[2] - fr[i][2]));
  const a = dy.findIndex((v) => v > 0.5), b = dy.length - 1 - [...dy].reverse().findIndex((v) => v > 0.5);
  const act = a >= 0 ? dy.slice(a, b + 1) : [];
  const bySec = {};
  for (const f of fr) {
    const y = f[2] + env.vh / 2;
    const s = env.secs.filter((x) => y >= x.top && y < x.top + x.h).sort((p, q) => p.h - q.h)[0];
    (bySec[s ? s.id : "?"] ||= []).push(f[1]);
  }
  const secOf = (y) => { const s = env.secs.filter((x) => y + env.vh / 2 >= x.top && y + env.vh / 2 < x.top + x.h).sort((p, q) => p.h - q.h)[0]; return s ? s.id : "?"; };
  const long = fr.filter((f) => f[1] > 50).map((f) => `${Math.round(f[1])}@${secOf(f[2])}`);
  const sections = Object.entries(bySec).filter(([, v]) => v.length >= 30)
    .map(([id, v]) => ({ id, n: v.length, p95: pct(v, 0.95), max: Math.max(...v), drop: phone ? d60(v) : (v.reduce((m, d) => m + Math.max(0, Math.round(d / R) - 1), 0) / v.length) * 100 }))
    .sort((p, q) => q.p95 - p.p95);
  const scripts = {};
  for (const l of w.loaf) for (const s of l.s) { const k = `${s.i} ${s.u}`.slice(0, 90); scripts[k] = (scripts[k] || 0) + s.d; }
  return {
    vis: w.vis, throttled: pct(dts, 0.5) > 4 * R,
    long, frames: dts.length, drop60: d60(dts), drop: dts.length ? (missed / (dts.length + missed)) * 100 : 0,
    p50: pct(dts, 0.5), p95: pct(dts, 0.95), p99: pct(dts, 0.99), max: dts.length ? Math.max(...dts) : 0,
    max1: Math.max(0, ...fr.filter((f) => fr.length && f[0] - fr[0][0] > 1000).map((f) => f[1])),
    stall: act.length ? (act.filter((v) => v <= 0.5).length / act.length) * 100 : 0, jump: pct(act.filter((v) => v > 0.5), 0.95),
    loafWorst: [...w.loaf].sort((p, q) => q.d - p.d).slice(0, 3).map((l) => ({ d: Math.round(l.d), b: Math.round(l.b), sl: Math.round(l.sl), s: l.s.slice(0, 2).map((s) => `${s.i} ${s.u} ${s.f} ${Math.round(s.d)}`) })),
    loafN: w.loaf.length, loafMax: Math.max(0, ...w.loaf.map((l) => l.d)), loafSL: Math.max(0, ...w.loaf.map((l) => l.sl)),
    ltN: w.lt.length, ltMax: Math.max(0, ...w.lt.map((l) => l.d)),
    sections: sections.slice(0, 10), loafTop: Object.entries(scripts).sort((p, q) => q[1] - p[1]).slice(0, 4).map(([k, v]) => `${k} ${Math.round(v)}ms`),
  };
}

// map a "thread|event" key to a stall cause (r4 attribution)
function causeOf(k) {
  const [th, n] = k.split("|");
  if (/GC|Scavenge|MarkCompact|Sweep/i.test(n)) return "gc";
  if (!/^v8\.|PipelineReporter|^Graphics\.Pipeline/.test(n) && /Program|Shader|LinkProgram|CompileShader|ProgramCache|getProgramParameter|Pipeline|SkSL|D3DCompile|DXC|FXC|Precompile/i.test(n)) return "shader";
  if (/TexImage|TexSubImage|TexStorage|CompressedTex|initTexture|ImageDecode|Decode(Image|Lazy)|ImageBitmap/i.test(n)) return "texture/decode";
  if (/Worker/.test(th) && !/Raster|Tile/.test(th) && /RunMicrotasks|FunctionCall|EvaluateScript|v8/i.test(n)) return "worker js (ktx2?)";
  if (/Font|Shap/i.test(n)) return "font";
  if (/Style|Layout|PrePaint|UpdateLayoutTree|HitTest/i.test(n)) return "style/layout";
  if (/Raster|Tile|Paint|Skia|Graphite|Dawn|GrContext|DisplayItem|Commit|DrawFrame|SkiaOutput|Composit/i.test(n) || /Raster|Viz|Compositor/.test(th)) return "raster/composite";
  if (/v8\.compile|Compile|Parse/i.test(n)) return "js compile";
  if (/FunctionCall|RunMicrotasks|TimerFire|FireAnimationFrame|EventDispatch|v8/i.test(n)) return "js";
  return null;
}

/** trace events; a file over 300 MB (a load-to-scroll home trace) is split object by object, since V8 caps one string
 * at 512 MB (r9). Only what summarizeTrace reads is kept from a big file. */
function readTraceEvents(file) {
  if (fs.statSync(file).size < 300e6) { const raw = JSON.parse(fs.readFileSync(file, "utf8")); return raw.traceEvents || raw; }
  const out = [], fd = fs.openSync(file, "r"), buf = Buffer.alloc(1 << 24), keep = /^(DroppedFrame|BeginFrame|DrawFrame|NeedsBeginFrameChanged|feel-)/;
  let depth = 0, inStr = false, esc = false, lvl = 0, part = [], n;
  while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
    let st = lvl && depth > lvl ? 0 : -1;
    for (let i = 0; i < n; i++) {
      const c = buf[i];
      if (inStr) { if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) inStr = false; continue; }
      if (c === 34) inStr = true;
      else if (c === 123 || c === 91) { if (!lvl) lvl = c === 91 ? 1 : 2; if (depth === lvl && c === 123) st = i; depth++; }
      else if (c === 125 || c === 93) {
        depth--;
        if (depth === lvl && c === 125 && st >= 0) {
          part.push(buf.subarray(st, i + 1));
          let e = null;
          try { e = JSON.parse(Buffer.concat(part).toString("utf8")); } catch { /* not an event */ }
          part = []; st = -1;
          if (e && ((e.ph === "X" && e.dur) || e.ph === "M" || keep.test(e.name))) out.push(e.ph === "M" ? e : { name: e.name, ph: e.ph, pid: e.pid, tid: e.tid, ts: e.ts, dur: e.dur });
        }
      }
    }
    if (st >= 0) part.push(Buffer.from(buf.subarray(st, n)));
  }
  fs.closeSync(fd);
  return out;
}

function summarizeTrace(file, env) {
  const ev = readTraceEvents(file);
  const tn = new Map();
  for (const e of ev) if (e.ph === "M" && e.name === "thread_name") tn.set(e.pid + ":" + e.tid, e.args.name);
  let t0 = Infinity, t1 = 0, paints = 0;
  const iv = {}, cost = {}, inst = {}, xs = [], marks = [], shd = {}, shx = [];
  let scrollTs = 0;
  for (const e of ev) {
    if (/^(DroppedFrame|BeginFrame|DrawFrame|NeedsBeginFrameChanged)$/.test(e.name)) inst[e.name] = (inst[e.name] || 0) + 1;
    if (String(e.name).startsWith("feel-long:")) marks.push(e);
    if (e.name === "feel-scroll-start") scrollTs = Math.max(scrollTs, e.ts);
    if (e.ph !== "X" || !e.dur) continue;
    t0 = Math.min(t0, e.ts); t1 = Math.max(t1, e.ts + e.dur);
    let th = tn.get(e.pid + ":" + e.tid) || "?";
    if (/TileWorker|RasterWorker/.test(th)) th = "RasterWorkers";
    if (!/VSync|^[?]$/.test(th)) (iv[th] ||= []).push([e.ts, e.ts + e.dur]);
    if (!/RunTask$/.test(e.name)) { const k = th + " | " + e.name; cost[k] = (cost[k] || 0) + e.dur; }
    if (e.name === "Paint") paints++;
    if (causeOf(th + "|" + e.name) === "shader") { const s = (shd[e.name] ||= [0, 0]); s[0]++; s[1] += e.dur; shx.push([e.ts, e.ts + e.dur]); }
    if (!/RunTask$|ThreadController|SequenceManager|MessagePump|TaskGraphRunner|^ThreadPool_/.test(e.name)) xs.push([e.ts, e.ts + e.dur, th + "|" + e.name]);
  }
  const span = Math.max(1, t1 - t0), busy = {};
  for (const [th, a] of Object.entries(iv)) { a.sort((p, q) => p[0] - q[0]); let sum = 0, cs = -1, ce = -1; for (const [b0, b1] of a) { if (b0 > ce) { if (ce > cs) sum += ce - cs; cs = b0; ce = b1; } else if (b1 > ce) ce = b1; } if (ce > cs) sum += ce - cs; busy[th] = sum; }
  // shader/pipeline compiles: merged wall time (nested events counted once), before vs after the scroll pass starts
  shx.sort((p, q) => p[0] - q[0]);
  let shMs = 0, shPre = 0, ce = -1;
  for (const [a, b] of shx) { const s0 = Math.max(a, ce); if (b > s0) { shMs += b - s0; if (scrollTs && s0 < scrollTs) shPre += Math.min(b, scrollTs) - s0; } ce = Math.max(ce, b); }
  const shader = { n: shx.length, ms: Math.round(shMs / 1000), preMs: Math.round(shPre / 1000), scrollMs: Math.round((shMs - shPre) / 1000),
    top: Object.entries(shd).sort((p, q) => q[1][1] - p[1][1]).slice(0, 5).map(([k, v]) => `${k} x${v[0]} ${Math.round(v[1] / 1000)}ms`) };
  return {
    seconds: r1(span / 1e6), shader,
    busyPct: Object.fromEntries(Object.entries(busy).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, r1((v / span) * 100)])),
    topCostsMs: Object.entries(cost).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${Math.round(v / 1000)}`),
    paintsPerSec: r1(paints / (span / 1e6)), frameEvents: inst,
    longFrames: [...new Map(marks.map((m) => [m.name, m])).values()].map((m) => {
      const [, d, y] = m.name.split(":").map(Number), a = m.ts - (d + 4) * 1000, b = m.ts, ov = {};
      for (const [s, e, k] of xs) if (e > a && s < b) ov[k] = (ov[k] || 0) + Math.min(e, b) - Math.max(s, a);
      const sec = (env.secs || []).filter((x) => y + env.vh / 2 >= x.top && y + env.vh / 2 < x.top + x.h).sort((p, q) => p.h - q.h)[0];
      const cz = {};
      for (const [k, v] of Object.entries(ov)) { const c = causeOf(k); if (c) cz[c] = (cz[c] || 0) + v; }
      const cause = Object.entries(cz).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([k, v]) => `${k} ${Math.round(v / 1000)}`).join(", ");
      return { d, y, sec: sec ? sec.id : "?", cause, top: Object.entries(ov).sort((p, q) => q[1] - p[1]).slice(0, 6).map(([k, v]) => `${k} ${Math.round(v / 1000)}`) };
    }),
  };
}

async function layerCount(cdp, page, env) {
  let max = 0;
  const on = (e) => { max = Math.max(max, e.layers ? e.layers.length : 0); };
  cdp.on("LayerTree.layerTreeDidChange", on);
  try {
    await cdp.send("LayerTree.enable");
    for (const f of [0, 0.25, 0.5, 0.75]) { await page.evaluate((y) => scrollTo(0, y), Math.round(env.max * f)); await sleep(500); }
    await cdp.send("LayerTree.disable");
  } catch { /* optional */ }
  cdp.off("LayerTree.layerTreeDidChange", on);
  return max;
}

/** --swcheck (r9): is the warm-up invisible, fetch-free and error-free? JPEG shots back to back for 3.2 s after load,
 * changed-pixel share between consecutive shots (480x270, any channel > 24) split by whether the pair overlaps the
 * warm-up window; requests after load; console + page errors from navigation on. Compare a ?sw run with a --nosw run. */
async function swCheck(page, ctx, swc, url, label) {
  const shots = [], end = Date.now() + 3200;
  while (Date.now() < end) {
    const t = await page.evaluate(() => performance.now()).catch(() => 0);
    const b = await page.screenshot({ type: "jpeg", quality: 85 }).catch(() => null);
    if (b) shots.push([t, "data:image/jpeg;base64," + b.toString("base64")]);
  }
  await sleep(1200);
  const m = await page.evaluate(() => { const E = (n) => performance.getEntriesByName(n).map((e) => Math.round(e.startTime)); return { a: E("sw:start")[0], b: E("sw:end")[0] ?? E("sw:stop")[0], end: E("sw:end").length, H: E("sw:hold").length, left: document.querySelectorAll(".sw-box").length }; });
  const dp = await ctx.newPage();
  const ch = await dp.evaluate(async (S) => {
    const cv = new OffscreenCanvas(480, 270), g = cv.getContext("2d", { willReadFrequently: true }), out = [];
    let prev = null;
    for (const u of S) {
      const im = new Image(); im.src = u; await im.decode(); g.drawImage(im, 0, 0, 480, 270);
      const d = g.getImageData(0, 0, 480, 270).data;
      if (prev) { let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - prev[i]) > 24 || Math.abs(d[i + 1] - prev[i + 1]) > 24 || Math.abs(d[i + 2] - prev[i + 2]) > 24) n++; out.push((n / (480 * 270)) * 100); }
      prev = d;
    }
    return out;
  }, shots.map((x) => x[1])).catch((e) => String(e.message || e).slice(0, 80));
  await dp.close().catch(() => {}); await page.bringToFront().catch(() => {});
  let wi = 0, wo = 0, ni = 0;
  if (Array.isArray(ch)) ch.forEach((v, i) => { if (m.a != null && shots[i + 1][0] >= m.a && shots[i][0] <= (m.b ?? Infinity) + 50) { wi = Math.max(wi, v); ni++; } else wo = Math.max(wo, v); });
  const out = { sw: m, shots: shots.length, pairsIn: ni, maxChgPctIn: +wi.toFixed(2), maxChgPctOut: +wo.toFixed(2), diffErr: Array.isArray(ch) ? null : ch, reqsAfterLoad: swc.reqs.length, reqs: swc.reqs.slice(0, 8), consoleErrors: swc.errs };
  console.log(`  SWCHECK ${url} ${label} ${JSON.stringify(out)}`);
}

// ---------- one run ----------
async function measure(browser, url, prof, label, doTrace, pctx) {
  const P = PROFILES[prof];
  const ctx = pctx || await browser.newContext(ctxOpts(P));
  const br = browser || ctx.browser();
  await ctx.addInitScript(probe, P.dev || null);
  if (opt.nosw) await ctx.addInitScript(() => { try { localStorage.setItem("ral:sw1:" + location.pathname, "1"); } catch { /* opaque origin */ } });
  if (opt.nofx) await ctx.addInitScript((css) => document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.id = "feel-nofx"; s.textContent = css; document.head.appendChild(s); }), nofxCss(opt.nofx));
  if (opt.no3d) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t === "webgl2" ? null : g.call(this, t, ...a); }; });
  const page = (pctx && ctx.pages()[0]) || await ctx.newPage();
  page.setDefaultTimeout(20000);
  let errors = 0;
  page.on("pageerror", () => errors++);
  const swc = opt.swcheck ? { reqs: [], errs: [], loaded: false } : null;
  if (swc) {
    page.on("request", (r) => { if (swc.loaded) swc.reqs.push(r.url().slice(-70)); });
    page.on("console", (m) => { if (m.type() === "error") swc.errs.push(m.text().slice(0, 100)); });
    page.on("pageerror", (e) => swc.errs.push(String(e).slice(0, 100)));
  }
  const cdp = await ctx.newCDPSession(page);
  if (P.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: P.cpu });
  let loadTp = "";
  if (doTrace && opt["trace-load"] && br) {
    loadTp = path.join(OUT, `trace-${new URL(url).host.split(".")[0]}-${label}-load.json`.replace(/[^\w.-]/g, "_"));
    await br.startTracing(page, { path: loadTp, screenshots: false, categories: TRACE_CATS });
  }
  await page.goto(url, { waitUntil: "load", timeout: 60000 }).catch(() => {});
  if (swc) { swc.loaded = true; await swCheck(page, ctx, swc, url, label); } else await sleep(3000); // hydrate, fonts, the tier sampler's first 60 frames
  const env = await page.evaluate(ENV);
  const idle = await window_(page, () => sleep(1200));
  const R = pct(idle.frames.map((f) => f[1]), 0.5) || 16.7;
  const res = { url, profile: label, hz: Math.round(1000 / R), env: { ...env, secs: env.secs.length }, patterns: {} };
  const pats = P.headed ? opt.patterns.split(",") : ["touch"];
  const passes = opt.warm ? 2 : 1;
  for (let pass = 0; pass < passes; pass++) for (const name of pats) {
    const key = name + (passes > 1 ? (pass ? "W" : "C") : "");
    if (P.headed) await page.bringToFront().catch(() => {});
    await page.evaluate(() => scrollTo(0, 0)); await sleep(900);
    const tp = path.join(OUT, `trace-${new URL(url).host.split(".")[0]}-${label}-${key}.json`.replace(/[^\w.-]/g, "_"));
    const tracing = doTrace && pass === 0 && (name === "wheel" || name === "touch") && !!br;
    if (tracing && !loadTp) await br.startTracing(page, { path: tp, screenshots: false, categories: TRACE_CATS });
    if (!("sw" in res)) { res.sw = await page.evaluate(SWSTAT); console.log(`  SW ${url} ${label} ${JSON.stringify(res.sw)}`); }
    await page.evaluate(() => performance.mark("feel-scroll-start"));
    const w = await window_(page, () => PATTERNS[name](page, env, Date.now() + MAX_MS, cdp));
    res.patterns[key] = stats(w, R, env, !P.headed);
    if (tracing) { await br.stopTracing(); res.patterns[key].trace = summarizeTrace(loadTp || tp, env); loadTp = ""; }
  }
  if (P.headed) { // settle: one wheel notch mid-page, time until motion stops
    const st = [];
    for (const f of [0.3, 0.5, 0.7]) {
      await page.evaluate((f) => scrollTo(0, Math.round((document.scrollingElement.scrollHeight - innerHeight) * f)), f); await sleep(900);
      const w = await window_(page, async () => { await page.mouse.wheel(0, 100); await sleep(1000); });
      const t0 = await page.evaluate(() => __feel.lastIn);
      const fr = w.frames.filter((x) => x[0] >= t0); let lastMove = t0;
      for (let i = 1; i < fr.length; i++) if (Math.abs(fr[i][2] - fr[i - 1][2]) > 0.5) lastMove = fr[i][0];
      st.push(lastMove - t0);
    }
    res.settle = pct(st, 0.5);
  }
  if (P.headed) res.layers = await layerCount(cdp, page, env);
  const end = await page.evaluate(() => ({ shifts: __feel.shifts.sort((p, q) => q.v - p.v).slice(0, 5), cls: __feel.cls, lcp: __feel.lcp, tierEv: __feel.tierEv, ptier: document.documentElement.dataset.ptier ?? "-", lenis: /\blenis\b/.test(document.documentElement.className) }));
  Object.assign(res, { shifts: end.shifts, cls: end.cls, lcp: end.lcp, tierEnd: end.ptier, lenisEnd: end.lenis, tierEv: end.tierEv, errors });
  return res;
}

async function run(url, prof, monX, doTrace, mode = "fresh") {
  const P = PROFILES[prof];
  const label = (prof === "desktop" ? `desk@${monX}` : prof) + (mode === "returning" ? "R" : "");
  const args = P.headed ? ["--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-features=CalculateNativeWinOcclusion", `--window-position=${monX},0`, `--window-size=${P.win || opt.window.replace("x", ",")}`, ...(P.dpr1 ? ["--force-device-scale-factor=1"] : ["--start-maximized"])] : ["--enable-unsafe-swiftshader"];
  const channel = opt.channel === "chromium" ? undefined : opt.channel;
  if (mode === "returning") { // first visit of a real user: GPU shader caches warm from normal browsing, HTTP cache empty (r6)
    const dir = path.join(OUT, `profile-${label}-${Date.now()}`.replace(/[^\w.-]/g, "_"));
    const lp = { channel, headless: !P.headed, args, timeout: 60000, ...ctxOpts(P) };
    try {
      const pc = await chromium.launchPersistentContext(dir, lp);
      const pg = pc.pages()[0] || await pc.newPage();
      await pg.goto(opt.prime || "https://en.wikipedia.org/wiki/Bahrain", { waitUntil: "load", timeout: 30000 }).catch(() => {});
      await pg.mouse.move(300, 300).catch(() => {});
      for (let i = 0; i < 150 && !(await atBottom(pg)); i++) { await pg.mouse.wheel(0, 250).catch(() => {}); await sleep(90); }
      await sleep(1500);
      await pc.close();
      fs.rmSync(path.join(dir, "Default", "Cache"), { recursive: true, force: true }); // HTTP cache only
    } catch (e) { return { url, profile: label, error: "prime: " + String(e.message || e).slice(0, 140) }; }
    const pc = await chromium.launchPersistentContext(dir, lp);
    try { return await withTimeout(measure(null, url, prof, label, doTrace, pc), RUN_MS, label); }
    catch (e) { return { url, profile: label, error: String(e.message || e).slice(0, 160) }; }
    finally { await pc.close().catch(() => {}); try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); } catch { /* locked */ } }
  }
  const browser = await chromium.launch({ channel, headless: !P.headed, args, timeout: 60000 });
  try { return await withTimeout(measure(browser, url, prof, label, doTrace), RUN_MS, label); }
  catch (e) { return { url, profile: label, error: String(e.message || e).slice(0, 160) }; }
  finally { await browser.close().catch(() => {}); }
}

// ---------- main ----------
const results = [];
for (const url of urls) {
  const traced = new Set();
  for (const prof of opt.profiles.split(",")) {
    if (!PROFILES[prof]) continue;
    const mons = prof === "desktop" ? opt.monitors.split(",") : ["0"];
    for (const m of mons) for (const mode of (opt.modes || "fresh").split(",")) {
      const doTrace = opt.trace && !traced.has(prof + mode) && (opt["trace-profiles"] || "desktop").split(",").includes(prof);
      if (doTrace) traced.add(prof + mode);
      console.error(`feel: ${url} ${prof}${prof === "desktop" ? "@" + m : ""} ...`);
      const r = await run(url, prof, m, doTrace, mode);
      results.push(r);
      fs.writeFileSync(path.join(OUT, "feel.json"), JSON.stringify(results, null, 1));
    }
  }
}

const short = (u) => { try { const x = new URL(u); return (x.host.split(".")[0] + x.pathname).slice(0, 22); } catch { return u.slice(0, 22); } };
const cols = ["url", "prof", "hz", "tier", "pat", "drop%", "d60%", "p50", "p95", "p99", "max/>1s", "stall%", "jump", "loaf n/max", "lt n/max", "cls", "lcp", "settle"];
const W = [22, 9, 4, 7, 6, 6, 6, 5, 5, 5, 8, 6, 5, 11, 9, 6, 5, 6];
const line = (c) => c.map((v, i) => String(v).padEnd(W[i])).join(" ");
console.log("\n" + line(cols));
for (const r of results) {
  if (r.error) { console.log(line([short(r.url), r.profile, "-", "-", "ERR", r.error])); continue; }
  const tier = `${r.env.ptier}>${r.tierEnd}${r.env.lenis ? "L" : ""}${r.lenisEnd !== r.env.lenis ? "!" : ""}`;
  for (const [p, s] of Object.entries(r.patterns)) {
    console.log(line([short(r.url), r.profile, r.hz, tier, p + (s.throttled ? "!" : ""), r1(s.drop), r.profile.startsWith("desk") ? "-" : r1(s.drop60), r1(s.p50), r1(s.p95), r1(s.p99), `${Math.round(s.max)}/${Math.round(s.max1)}`, r1(s.stall), Math.round(s.jump),
      `${s.loafN}/${Math.round(s.loafMax)}`, `${s.ltN}/${Math.round(s.ltMax)}`, r.cls.toFixed(3), Math.round(r.lcp), r.settle != null ? Math.round(r.settle) : "-"]));
  }
}
console.log("\nworst sections (p95 ms / drop%) and LoAF script time:");
for (const r of results) {
  if (r.error) continue;
  for (const [p, s] of Object.entries(r.patterns)) {
    if (!/^(wheel|touch)/.test(p)) continue;
    console.log(`  ${short(r.url)} ${r.profile} ${p}: ` + s.sections.map((x) => `${x.id} ${r1(x.p95)}/${r1(x.drop)}%/${Math.round(x.max)}`).join(", "));
    if (s.loafTop.length) console.log(`    loaf: ${s.loafTop.join("; ")}`);
    if (s.long?.length) console.log(`    long>50: ${s.long.join(", ")}`);
    for (const l of s.trace?.longFrames || []) console.log(`    gap ${l.d}ms @${l.sec} y${l.y} [${l.cause}]: ${l.top.join("; ")}`);
    if (s.trace?.shader) console.log(`    shader: n ${s.trace.shader.n} ${s.trace.shader.ms} ms (pre-scroll ${s.trace.shader.preMs}, in scroll ${s.trace.shader.scrollMs}) top: ${s.trace.shader.top.join("; ")}`);
    if (s.trace) console.log(`    trace: busy% ${JSON.stringify(s.trace.busyPct)} paints/s ${s.trace.paintsPerSec} frames ${JSON.stringify(s.trace.frameEvents)}`);
  }
  if (r.cls > 0.05) console.log(`  ${short(r.url)} ${r.profile} CLS ${r.cls.toFixed(3)}: ${JSON.stringify(r.shifts)}`);
  if (r.tierEv?.length) console.log(`  ${short(r.url)} ${r.profile} TIER DOWNGRADE: ${JSON.stringify(r.tierEv)}`);
  if (r.env) console.log(`  ${short(r.url)} ${r.profile} route ${r.env.path} "${r.env.title}" cpu ${r.env.cpu}`);
  if (r.layers) console.log(`  ${short(r.url)} ${r.profile} layers(max) ${r.layers}  gpu: ${String(r.env.gpu).slice(0, 60)}  screen ${r.env.screen}`);
}
console.log("\nsummary: cold / warm as drop% / d60% / worst frame after 1 s (ms)");
for (const r of results) {
  if (r.error) { console.log(`  S ${short(r.url)} ${r.profile} ERR ${r.error}`); continue; }
  const c = r.patterns.wheelC || r.patterns.touchC || r.patterns.wheel || r.patterns.touch, w = r.patterns.wheelW || r.patterns.touchW;
  const f = (s) => (s ? `${r1(s.drop)}/${r1(s.drop60)}/${Math.round(s.max1)}` : "-");
  console.log(`  S ${short(r.url)} ${r.profile} ${r.env.ptier}>${r.tierEnd} cold ${f(c)} warm ${f(w)} settle ${r.settle != null ? Math.round(r.settle) : "-"} cls ${r.cls.toFixed(3)} ev ${(r.tierEv || []).map((e) => e.reason).join(",")}`);
}
console.log(`\nJSON + traces: ${OUT}`);
process.exit(0);

/** /ral-hr -> /ral-hr/ (Cloudflare redirects; vite preview served home for it, r4) */
function normUrl(u) { try { const x = new URL(u); if (!/\.[a-z0-9]+$/i.test(x.pathname) && !x.pathname.endsWith("/")) x.pathname += "/"; return x.href; } catch { return u; } }
/** --nofx filter,backdrop,shadow,mask,blend,willchange,gradient: strip those CSS props page-wide (cold raster bisect, r5) */
function nofxCss(list) {
  const M = { filter: "filter:none", backdrop: "backdrop-filter:none;-webkit-backdrop-filter:none", shadow: "box-shadow:none;text-shadow:none", mask: "mask-image:none;-webkit-mask-image:none", blend: "mix-blend-mode:normal", willchange: "will-change:auto", gradient: "background-image:none" };
  if (list === "all") list = Object.keys(M).join(",");
  return "*,*::before,*::after{" + String(list).split(",").map((k) => M[k] || "").join(";").split(";").filter(Boolean).map((d) => d + "!important").join(";") + "}";
}
