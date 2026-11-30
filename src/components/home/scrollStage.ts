// v2 home: the one engine behind every scroll-scrubbed section.
// - One clock: gsap.ticker (Lenis already ticks on it). No ScrollTrigger scrub,
//   no GSAP pin: stages are CSS `position: sticky`.
// - One damped progress value per section: p -> raw with exp damping (dt
//   based, so 60, 100 and 144 Hz feel the same). Tighter when Lenis already
//   smooths the wheel, softer on touch where native momentum steps.
// - Reads per frame: window.scrollY only. Layout is measured on mount and in a
//   debounced ResizeObserver. Writes happen only when a value changed and the
//   section is near the viewport.
import { gsap } from "gsap";

export interface Scene {
  /** Absolute scroll range [start, end] in px. Runs on mount and resize. */
  measure: () => [number, number];
  /** Receives the damped progress 0..1 whenever it changes. */
  update: (p: number) => void;
  /** Section whose images are fetched and decoded before it scrolls in. */
  warm?: Element;
}

interface Live extends Scene { s: number; e: number; p: number; last: number }

const live = new Set<Live>();
let vh = 0;
let smooth = 10;
let ro: ResizeObserver | null = null;
let raf = 0;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const absTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
/** Phones and weak machines (device tier below 3): skip decorative extra layers. */
export const isWeak = () => Number(document.documentElement.dataset.ptier ?? 3) < 3;

/**
 * Fetch and decode a section's lazy images about 1.5 screens before it arrives.
 * Lazy images inside the clipped Work rail only started loading when a card slid
 * into view, so the fetch, decode and first raster all landed mid-scroll.
 * Images that are not rendered on this layout (display: none) are skipped.
 */
export function warmImages(sec: Element, margin = "250% 0px") {
  if (typeof IntersectionObserver === "undefined") return () => {};
  let dead = false;
  // one image per idle slot: starting them all in one callback cost 29 ms on the 4x mid phone
  const idle = (cb: () => void) =>
    typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(cb, { timeout: 250 }) : setTimeout(cb, 16);
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    io.disconnect();
    const imgs = Array.from(sec.querySelectorAll("img"));
    const next = () => {
      const img = imgs.shift();
      if (!img || dead) return;
      if (img.getClientRects().length) {
        img.loading = "eager";
        img.decode?.().catch(() => {});
      }
      idle(next);
    };
    idle(next);
  }, { rootMargin: margin });
  io.observe(sec);
  return () => {
    dead = true;
    io.disconnect();
  };
}

export const isStatic = () =>
  typeof document !== "undefined" && document.documentElement.dataset.motion === "static";

function measureOne(l: Live) {
  const [s, e] = l.measure();
  l.s = s;
  l.e = Math.max(e, s + 1);
}

function measureAll() {
  vh = window.innerHeight;
  smooth = document.documentElement.classList.contains("lenis") ? 16 : 10;
  live.forEach(measureOne);
  live.forEach((l) => (l.last = NaN));
}

function schedule() {
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(measureAll);
}

function tick(_time: number, deltaMs: number) {
  const dt = Math.min(deltaMs / 1000, 0.05);
  const y = window.scrollY;
  const a = 1 - Math.exp(-smooth * dt);
  live.forEach((l) => {
    const raw = clamp01((y - l.s) / (l.e - l.s));
    if (y + vh * 1.5 < l.s || y > l.e + vh * 1.5) {
      l.p = raw;
      return;
    }
    let p = l.p + (raw - l.p) * a;
    if (Math.abs(raw - p) < 0.0004) p = raw;
    l.p = p;
    if (p !== l.last) {
      l.last = p;
      l.update(p);
    }
  });
}

/** Register a scrubbed section. Returns the cleanup. */
export function addScene(sc: Scene): () => void {
  const l: Live = { ...sc, s: 0, e: 1, p: 0, last: NaN };
  if (!live.size) {
    vh = window.innerHeight;
    smooth = document.documentElement.classList.contains("lenis") ? 16 : 10;
    gsap.ticker.add(tick);
    ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    window.addEventListener("resize", schedule);
  }
  live.add(l);
  const cold = sc.warm ? warmImages(sc.warm) : null;
  measureOne(l);
  l.p = clamp01((window.scrollY - l.s) / (l.e - l.s));
  l.last = l.p;
  l.update(l.p);
  return () => {
    cold?.();
    live.delete(l);
    if (!live.size) {
      gsap.ticker.remove(tick);
      ro?.disconnect();
      ro = null;
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(raf);
    }
  };
}

/** Write a style value only when it changed (skips style invalidation). */
export function writer() {
  const cache = new WeakMap<HTMLElement | SVGElement, Record<string, string>>();
  return (el: HTMLElement | SVGElement | null | undefined, prop: string, v: string) => {
    if (!el) return;
    let c = cache.get(el);
    if (!c) cache.set(el, (c = {}));
    if (c[prop] === v) return;
    c[prop] = v;
    el.style.setProperty(prop, v);
  };
}
