/**
 * First-visit GPU pipeline warm-up (perf r7 candidate, wired in r8).
 *
 * Edge rasters with Skia Graphite on Dawn D3D11. The first time a draw type appears
 * (render step x paint x clip, e.g. "AnalyticRRect + YUV image + rounded clip") Dawn compiles
 * a D3D pipeline with FXC, 10-40 ms each. A first visit to the home page needs about 35 of
 * them (650-700 ms), and they all landed inside the first scroll as 90-140 ms frames.
 * Stripping filters, shadows, gradients or blend did not remove them (r7 bisect): they come
 * from plain images, text, rects and rounded clips, at their real size and geometry.
 *
 * So, once the hero has painted and the page is idle, each below-the-fold top-level section
 * is cloned at its real size into a fixed, inert, aria-hidden layer at opacity .01 and slid
 * through the viewport one screen per few frames, one section per idle slot. Its real draws
 * raster once, the pipelines compile before the visitor scrolls, and the GPU disk cache keeps
 * them, so it runs once per browser and path.
 * - No network: a cloned image only ever shows a URL the page already has decoded (its own,
 *   or a loaded image of the same format), never a lazy one that has not loaded yet.
 * - No layout shift (fixed, contain: strict), no ScrollTrigger refresh (no layout outside the box).
 * - Stops at the first wheel, touch, key or pointer press. T2+ only (WebGL tiers): on T0/T1 the
 *   cloning and layout cost of whole sections is main-thread time weak CPUs cannot spare.
 * Marks sw:start and sw:end (or sw:stop) for scripts/perf/feel.mjs.
 */
import { getDeviceProfile } from "./deviceProfile";

const KEY = "ral:sw1:";
const CSS = ".sw-box *{opacity:1!important;visibility:visible!important;transition:none!important;animation:none!important}";

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const idle = () =>
  new Promise<void>((r) => {
    if (typeof requestIdleCallback === "function") requestIdleCallback(() => r(), { timeout: 1500 });
    else setTimeout(r, 80);
  });

const ext = (u: string) => (/\.(avif|webp|png|jpe?g|svg|gif)(?:[?#]|$)/i.exec(u)?.[1] || "").toLowerCase().replace("jpeg", "jpg");

/** Point every cloned <img> at an already-loaded URL so the clone never fetches. */
function pinImages(orig: HTMLElement, clone: HTMLElement, donors: Map<string, string>) {
  const a = orig.querySelectorAll("img");
  const b = clone.querySelectorAll("img");
  clone.querySelectorAll("source").forEach((n) => n.remove());
  b.forEach((img, i) => {
    const o = a[i];
    let src = o && o.complete && o.naturalWidth ? o.currentSrc || o.src : "";
    if (!src && o) {
      const want = o.parentElement?.tagName === "PICTURE" && o.parentElement.querySelector('source[type="image/avif"]') ? "avif" : ext(o.getAttribute("src") || "");
      src = donors.get(want) || "";
    }
    img.removeAttribute("srcset");
    img.removeAttribute("sizes");
    img.removeAttribute("data-src");
    img.loading = "eager";
    if (src) img.src = src;
    else img.remove();
  });
  return [...clone.querySelectorAll("img")];
}

export function shaderWarmup() {
  // r8: opt-in only (?sw). It cut in-scroll compiles 40% on /ral-hr/ but put 2 frames > 50 ms on the idle hero. See PERF-FINAL.md.
  if (typeof window === "undefined" || !/[?&]sw\b/.test(location.search)) return;
  const key = KEY + location.pathname;
  try {
    if (localStorage.getItem(key)) return;
  } catch {
    return;
  }
  if (getDeviceProfile().ptier < 2) return;

  let stop = false;
  const evs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  const onInput = () => {
    stop = true;
  };
  for (const e of evs) addEventListener(e, onInput, { capture: true, passive: true, once: true });

  const run = async () => {
    // hero painted and its entrance settled: two frames, a beat, then a real idle slot
    await frame();
    await frame();
    await wait(800);
    await idle();
    const vh = innerHeight;
    const secs = [...document.querySelectorAll<HTMLElement>("main section, footer")].filter(
      (s) => !s.parentElement?.closest("section, footer") && s.getBoundingClientRect().top >= vh,
    );
    if (stop || !secs.length) return;
    const donors = new Map<string, string>();
    document.querySelectorAll("img").forEach((i) => {
      const u = i.complete && i.naturalWidth ? i.currentSrc || i.src : "";
      if (u && !donors.has(ext(u))) donors.set(ext(u), u);
    });
    performance.mark("sw:start");
    const style = document.createElement("style");
    style.textContent = CSS;
    const box = document.createElement("div");
    box.className = "sw-box";
    box.setAttribute("aria-hidden", "true");
    box.inert = true;
    box.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;overflow:hidden;opacity:.01;pointer-events:none;z-index:2147483646;contain:strict";
    document.head.appendChild(style);
    document.body.appendChild(box);
    try {
      for (const s of secs) {
        await idle();
        if (stop) break;
        const r = s.getBoundingClientRect();
        if (r.height < 8) continue;
        const c = s.cloneNode(true) as HTMLElement;
        c.querySelectorAll("canvas,video,iframe,script,noscript").forEach((n) => n.remove());
        c.removeAttribute("id");
        c.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
        const imgs = pinImages(s, c, donors);
        c.style.cssText += `;position:absolute;left:${Math.round(r.left)}px;top:0;width:${Math.round(r.width)}px;height:${Math.round(r.height)}px;margin:0;will-change:transform`;
        box.appendChild(c);
        // decoded before the first raster, or the image draw (the main pipeline source) is skipped
        await Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), wait(400)]);
        const steps = Math.min(8, Math.ceil(r.height / vh));
        for (let i = 0; i < steps && !stop; i++) {
          c.style.transform = `translate3d(0,${-i * vh}px,0)`;
          await frame();
          await frame();
          await frame();
        }
        c.remove();
      }
      if (!stop) localStorage.setItem(key, "1");
    } catch {
      /* storage or DOM gone: nothing to undo beyond the box */
    } finally {
      box.remove();
      style.remove();
      for (const e of evs) removeEventListener(e, onInput, { capture: true });
      performance.mark(stop ? "sw:stop" : "sw:end");
    }
  };

  const start = () => setTimeout(() => void run(), 0);
  if (document.readyState === "complete") start();
  else addEventListener("load", start, { once: true });
}
