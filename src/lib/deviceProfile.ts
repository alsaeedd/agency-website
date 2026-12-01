/**
 * Device tiers (docs/redesign/RESEARCH.md "Device tiers", SPEC.md).
 *
 * Boot check (< 5 ms, no network) picks T0..T3, then a live FPS sampler
 * can only DOWNGRADE (never upgrade, avoids flapping).
 *
 *  T0 Static   reduced motion, save-data, 2g/3g, no WebGL, software GL,
 *              <= 2 GB RAM, <= 2 cores, or 2 FPS downgrades
 *  T1 Lite     <= 4 cores, <= 4 GB, weak GPU string
 *  T2 Standard everything else (modern phones, average laptops)
 *  Phones/tablets (coarse pointer + mobile UA or < 1024 px) use phoneTier()
 *  instead of the desktop rules: WebKit reports 4 cores and no RAM on every
 *  iPhone, Chrome rounds a 6 GB phone down to 4 (HANDOFF-mobile.md).
 *  T3 High     desktop-class: width >= 1024, >= 8 cores, RAM unknown or
 *              >= 8 GB, discrete or Apple-silicon GPU
 *
 * Writes <html data-ptier="0..3"> plus the legacy data-tier="low|med|high"
 * (old sections' CSS still keys on it; T3 is the only "high" now).
 * Debug: ?tier=0..3 forces a tier and disables the sampler.
 */

export type Tier = 0 | 1 | 2 | 3;
export type DeviceTier = "low" | "med" | "high";

export interface DeviceProfile {
  tier: DeviceTier;
  ptier: Tier;
  dpr: number;
  antialias: boolean;
  reducedMotion: boolean;
  saveData: boolean;
  coarse: boolean;
  /** touch-first phone or tablet: tiered by phoneTier(), T2/T3 render at DPR <= 2 (the engine steps down on missed frames) */
  phone: boolean;
  gpu: string;
}

interface NavigatorExtras {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
}

let cached: DeviceProfile | null = null;
let forced = false;

const mm = (q: string) => typeof matchMedia === "function" && matchMedia(q).matches;
const legacy = (t: Tier): DeviceTier => (t <= 1 ? "low" : t === 2 ? "med" : "high");
const dprFor = (t: Tier, raw: number, phone: boolean) => (t <= 1 ? 1 : Math.min(raw, phone ? 2 : t === 2 ? 1.25 : 1.5));

function gpuString(): string | null {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl") || c.getContext("experimental-webgl")) as WebGLRenderingContext | null;
    if (!gl) return null; // no WebGL at all
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const s = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return s;
  } catch {
    return "";
  }
}

const WEAK_GPU = /mali-4|mali-t|adreno \(tm\) [345]\d\d|adreno [345]\d\d|powervr|sgx|intel\(r\) hd graphics [2-5]\d{3}|intel hd graphics [2-5]\d{3}|gma/i;
const SOFT_GPU = /swiftshader|llvmpipe|software|basic render/i;
const STRONG_GPU = /nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|apple m\d|apple gpu/i;
/** phone GPUs that hold the phone 3D profile even when Chrome reports 4 GB (mid-range and up) */
const PHONE_GPU_OK = /adreno(?: \(tm\))? (?:6[1-9][4-9]|6[2-9]\d|[7-9]\d\d)|mali-g(?:6[189]|7[1-9]|9\d\d)|immortalis|xclipse|apple gpu/i;

/**
 * Phones and tablets. iOS: every iPhone reports 4 cores, "Apple GPU" and no RAM, so the OS
 * version is the signal: iOS 17+ runs only on A12 and later (XS/XR on), iOS 16 at DPR 3 is
 * an A11 (8 Plus, X); older stays T1. iPadOS Safari sends a Mac UA (no version): T2.
 * Android: 6+ cores, no weak GPU, and 8 GB, or 4 GB (Chrome rounds 6 GB down) with a
 * mid-range or better GPU. Everything else (Galaxy A1x class, quad cores, old Mali) is T1.
 * A live drop on a phone hands the journey to its stills (Journey.tsx).
 */
function phoneTier(ios: boolean, iosMajor: number, dpr: number, cores: number, mem: number | undefined, gpu: string): Tier {
  if (ios) return iosMajor === 0 || iosMajor >= 17 || (iosMajor >= 16 && dpr >= 3) ? 2 : 1;
  if (cores < 6 || WEAK_GPU.test(gpu)) return 1;
  return mem === undefined || mem >= 8 || (mem >= 4 && PHONE_GPU_OK.test(gpu)) ? 2 : 1;
}

export function getDeviceProfile(): DeviceProfile {
  if (cached) return cached;
  const nav = (typeof navigator !== "undefined" ? navigator : {}) as Navigator & NavigatorExtras;
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory; // Chromium only
  const saveData = !!nav.connection?.saveData;
  const slowNet = /(?:^|-)(?:slow-2g|2g|3g)$/.test(nav.connection?.effectiveType ?? "");
  const reducedMotion = mm("(prefers-reduced-motion: reduce)");
  const coarse = mm("(pointer: coarse)");
  const rawDpr = (typeof window !== "undefined" && window.devicePixelRatio) || 1;
  const width = typeof window !== "undefined" ? window.innerWidth : 1280;
  const gpu = typeof document !== "undefined" ? gpuString() : "";
  const ua = nav.userAgent ?? "";
  // iPadOS Safari sends a desktop Mac UA: touch points give it away
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (nav.maxTouchPoints ?? 0) > 1);
  const iosMajor = Number(/\bCPU (?:iPhone )?OS (\d+)_/.exec(ua)?.[1] ?? 0);
  const phone = ios || (coarse && (/Android|Mobi/i.test(ua) || width < 1024));

  let ptier: Tier;
  if (reducedMotion || saveData || slowNet || mm("(update: slow)") || gpu === null ||
      SOFT_GPU.test(gpu) || (mem !== undefined && mem <= 2) || cores <= 2) {
    ptier = 0;
  } else if (phone) {
    ptier = phoneTier(ios, iosMajor, rawDpr, cores, mem, gpu);
  } else if (cores <= 4 || (mem !== undefined && mem <= 4) || WEAK_GPU.test(gpu)) {
    ptier = 1;
  } else if (!coarse && width >= 1024 && cores >= 8 && (mem === undefined || mem >= 8) && STRONG_GPU.test(gpu)) {
    ptier = 3;
  } else {
    ptier = 2;
  }

  const sp = typeof location !== "undefined" ? new URLSearchParams(location.search) : null;
  const q = sp ? sp.get("tier") : null;
  if (q && /^[0-3]$/.test(q)) {
    ptier = Number(q) as Tier;
    // ?tier=2&live: a start tier for tests that the live sampler still judges (r4 heavy-case proof)
    forced = !sp!.has("live");
  }

  cached = {
    tier: legacy(ptier), ptier, dpr: dprFor(ptier, rawDpr, phone), antialias: ptier === 3,
    reducedMotion, saveData, coarse, phone, gpu: gpu ?? "none",
  };
  return cached;
}

function stamp(p: DeviceProfile) {
  if (typeof document === "undefined") return;
  const el = document.documentElement;
  el.dataset.tier = p.tier;
  el.dataset.ptier = String(p.ptier);
  if (p.reducedMotion) el.dataset.reducedMotion = "true";
}

// last scroll event (any source), shared by the sampler and the deferred stamp
let lastScrollAt = 0;
/** Last time the 3D journey drew a frame. engine.ts calls noteGLFrame() per drawn frame (it only
 *  draws on screen); once it has drawn, the live sampler judges only those frames (r4). */
let glAt = -1;
let glSeen = false;
export function noteGLFrame() { glAt = performance.now(); glSeen = true; }
/** set once this page load has taken its one tier step (cpu start or a live drop, r6) */
let stepped = false;

/**
 * Re-stamp the <html> tier attrs only once scrolling has been still for
 * 400 ms, in idle time: the CSS that keys on them (layer promotion, blob
 * animation) restyles and re-rasters, which must never land mid-scroll.
 */
function stampWhenStill(p: DeviceProfile) {
  const go = () => {
    if (performance.now() - lastScrollAt < 400) { setTimeout(go, 250); return; }
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => { if (cached === p) stamp(p); }, { timeout: 1000 });
    else if (cached === p) stamp(p);
  };
  go();
}

/**
 * Startup CPU check (r5). Desktop GPU heuristics cannot see a slow CPU (an
 * old laptop with a fine GPU), which then started at T3 and dropped
 * mid-scroll. Best-of-N of a fixed integer loop, run once in idle before the
 * journey boots (its idle callback is queued after this one), capped at
 * ~20 ms total. A slow core starts at T2; the journey reads the tier at boot.
 */
const CPU_LOOP = 400000;
/** best-of-N ms above which a T3 candidate starts at T2 (calibrated r5, see PERF-FINAL) */
const CPU_SLOW_MS = 1.0;
let cpuSink = 0;
function cpuRun(): number {
  const t0 = performance.now();
  let x = 1;
  for (let i = 0; i < CPU_LOOP; i++) x = (Math.imul(x ^ i, 0x9e3779b1) + (x >>> 7)) | 0;
  cpuSink ^= x;
  return performance.now() - t0;
}
function cpuCheck() {
  const p = getDeviceProfile();
  let best = Infinity;
  const t0 = performance.now();
  for (let k = 0; k < 5 && performance.now() - t0 < 20; k++) best = Math.min(best, cpuRun());
  (window as Window & { __ralCpu?: number }).__ralCpu = Math.round(best * 100) / 100 + (cpuSink & 0);
  if (cached !== p || p.ptier !== 3 || best <= CPU_SLOW_MS) return;
  stepped = true;
  cached = { ...p, ptier: 2, tier: legacy(2), dpr: dprFor(2, window.devicePixelRatio || 1, p.phone), antialias: false };
  stampWhenStill(cached);
  window.dispatchEvent(new CustomEvent("ral:tier", { detail: { tier: 2, reason: "cpu" } }));
}

/** Drop one tier (never below 0). Fires "ral:tier" on window. */
export function downgradeTier(reason: string) {
  const p = getDeviceProfile();
  if (p.ptier === 0) return;
  const next = (p.ptier - 1) as Tier;
  stepped = true;
  cached = { ...p, ptier: next, tier: legacy(next), dpr: dprFor(next, window.devicePixelRatio || 1, p.phone), antialias: false };
  stampWhenStill(cached);
  window.dispatchEvent(new CustomEvent("ral:tier", { detail: { tier: next, reason } }));
}

/**
 * Live FPS sampler. One rAF loop, ~0.02 ms per frame.
 *  - first 60 frames: median > 22 ms  -> drop one tier
 *  - 2 s windows: p90 > 20 ms three windows in a row -> drop one tier
 *  - stalls (3D only, r4): frames > 50 ms while scrolling, counted per 2.5 s of
 *    3D scroll time; two windows in a row with 3+ each -> drop one tier.
 *    One-off first-visit raster/shader compiles do not add up to that.
 *  - scope (r4): once the journey has drawn on this page, only frames it drew
 *    (on screen, engine.ts noteGLFrame) count for every check, so the 2D
 *    sections below it never drop the 3D and nothing judges past the journey.
 *  - the startup CPU check, boot-median, stall and p90 share ONE tier step
 *    per page load (r6: cpu start then a stall took /ral-hr 3 > 2 > 1), then the
 *    sampler stops (r4: oldlap went 3 > 2 > 1, stall then p90, on cold
 *    first-raster frames that a lower tier does not fix).
 *    Catches weak GPUs whose average fps is fine but whose raster hitches
 *    are felt.
 *  - grace: after ANY tier change every sample is ignored until 2 s have
 *    passed AND the new tier has drawn 30 clean frames (< 34 ms), capped at
 *    6 s. The change itself costs a few frames (resize, first draws); those
 *    must not count against the new tier (r3: oldlap cascaded 3 > 1).
 * Pauses itself while the tab is hidden (rAF stops) and stops at T0.
 */
function startFpsSampler() {
  if (forced || typeof requestAnimationFrame !== "function") return;
  const boot: number[] = [];
  let win: number[] = [];
  let winStart = 0;
  let badWindows = 0;
  let last = 0;
  let scrollStart = 0;
  let swTime = 0, swLong = 0, badStall = 0;
  let graceFrom = 0;
  let clean = 0;
  const onScroll = () => {
    const n = performance.now();
    if (!scrollStart) scrollStart = n;
    lastScrollAt = n;
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("ral:tier", () => {
    graceFrom = performance.now();
    clean = 0;
    swTime = 0; swLong = 0; badStall = 0;
    win = [];
    winStart = 0;
    badWindows = 0;
  });
  const pct = (a: number[], p: number) => {
    const s = [...a].sort((x, y) => x - y);
    return s[Math.min(s.length - 1, Math.floor(s.length * p))];
  };
  const tick = (t: number) => {
    if (getDeviceProfile().ptier === 0 || stepped) return; // one tier step per page load
    const dt = last ? t - last : 0;
    const gl = glAt >= last; // the journey drew since the previous frame began
    last = t;
    if (graceFrom) {
      if (dt > 0 && dt < 34) clean++;
      if ((t - graceFrom >= 2000 && clean >= 30) || t - graceFrom >= 6000) graceFrom = 0;
      requestAnimationFrame(tick);
      return;
    }
    // A 3D frame that ended while the user was scrolling (scroll event in the
    // last 0.4 s) adds to the stall window. Hidden-tab gaps never get here.
    if (gl && dt > 0 && dt < 1000 && scrollStart && t - dt - scrollStart > 1000 && t - lastScrollAt < 400 + dt) {
      swTime += dt;
      if (dt > 50) swLong++;
      if (swTime >= 2500) {
        badStall = swLong >= 3 ? badStall + 1 : 0;
        swTime = 0;
        swLong = 0;
        if (badStall >= 2) {
          downgradeTier("stall");
          return; // one live drop per page load
        }
      }
    }
    // after the journey has drawn once, frames it did not draw are not judged
    if (glSeen && !gl) {
      requestAnimationFrame(tick);
      return;
    }
    // Ignore gaps from background tabs / long pauses.
    if (dt > 0 && dt < 250) {
      if (boot.length < 60) {
        boot.push(dt);
        if (boot.length === 60 && pct(boot, 0.5) > 22) { downgradeTier("boot-median"); return; }
      } else {
        if (!winStart) winStart = t;
        win.push(dt);
        if (t - winStart >= 2000) {
          badWindows = pct(win, 0.9) > 20 ? badWindows + 1 : 0;
          if (badWindows >= 3) {
            badWindows = 0;
            downgradeTier("p90-window");
            return; // one live drop per page load
          }
          win = [];
          winStart = t;
        }
      }
    } else if (dt >= 250) {
      win = [];
      winStart = 0;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Call once, before first paint. Stamps tier attrs and starts the sampler. */
export function applyDeviceTierToDocument(): DeviceProfile {
  const p = getDeviceProfile();
  stamp(p);
  // Boot-time T0 (or reduced motion) renders the static page. A later FPS
  // downgrade never flips this, so the layout cannot jump mid-scroll.
  if (p.ptier === 0 && typeof document !== "undefined") document.documentElement.dataset.motion = "static";
  if (p.ptier > 0) startFpsSampler();
  if (p.ptier === 3 && !forced && typeof window !== "undefined") {
    if ("requestIdleCallback" in window) window.requestIdleCallback(cpuCheck, { timeout: 500 });
    else setTimeout(cpuCheck, 50);
  }

  return p;
}
