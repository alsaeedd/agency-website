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
}

interface Live extends Scene { s: number; e: number; p: number; last: number }

const live = new Set<Live>();
let vh = 0;
let smooth = 10;
let ro: ResizeObserver | null = null;
let raf = 0;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const absTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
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
  measureOne(l);
  l.p = clamp01((window.scrollY - l.s) / (l.e - l.s));
  l.last = l.p;
  l.update(l.p);
  return () => {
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
