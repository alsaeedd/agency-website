/**
 * First-visit GPU pipeline warm-up (perf r7).
 *
 * Edge rasters with Skia Graphite on Dawn D3D11. The first time a draw type appears
 * (render step x paint x clip, e.g. "AnalyticRRect + YUV image + rounded clip") Dawn compiles
 * a D3D pipeline with FXC, 10-40 ms each. A first visit to the home page needs about 35 of
 * them (650-700 ms), and they all landed inside the first scroll as 90-140 ms frames.
 * Stripping filters, shadows, gradients or blend did not remove them (r7 bisect): they come
 * from plain images, text, rects and rounded clips, at their real size and geometry.
 *
 * So, after load and in idle time, each top-level section is cloned at its real size into a
 * fixed, inert, aria-hidden layer at opacity .01 and slid through the viewport one screen per
 * few frames. Its real draws raster once, the pipelines compile before the visitor scrolls,
 * and the GPU disk cache keeps them for later visits, so it runs once per browser and path.
 * No layout shift (fixed, contain: strict), no ScrollTrigger refresh (no layout outside the
 * box), stops at the first wheel, touch, key or pointer press. T2+ only (WebGL tiers).
 */
import { getDeviceProfile } from "./deviceProfile";

const KEY = "ral:sw1:";
const CSS = ".sw-box *{opacity:1!important;visibility:visible!important;transition:none!important;animation:none!important}";

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const idle = () =>
  new Promise<void>((r) => {
    if (typeof requestIdleCallback === "function") requestIdleCallback(() => r(), { timeout: 1500 });
    else setTimeout(r, 80);
  });

export function shaderWarmup() {
  if (typeof window === "undefined" || /[?&]nosw\b/.test(location.search)) return;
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
    await frame();
    await idle();
    const secs = [...document.querySelectorAll<HTMLElement>("main section, footer")].filter((s) => !s.parentElement?.closest("section, footer"));
    if (stop || !secs.length) return;
    const style = document.createElement("style");
    style.textContent = CSS;
    const box = document.createElement("div");
    box.className = "sw-box";
    box.setAttribute("aria-hidden", "true");
    box.inert = true;
    box.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;overflow:hidden;opacity:.01;pointer-events:none;z-index:2147483646;contain:strict";
    document.head.appendChild(style);
    document.body.appendChild(box);
    const vh = innerHeight;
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
        c.style.cssText += `;position:absolute;left:${Math.round(r.left)}px;top:0;width:${Math.round(r.width)}px;height:${Math.round(r.height)}px;margin:0;will-change:transform`;
        box.appendChild(c);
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
    }
  };

  const start = () => setTimeout(() => void run(), 0);
  if (document.readyState === "complete") start();
  else addEventListener("load", start, { once: true });
}
