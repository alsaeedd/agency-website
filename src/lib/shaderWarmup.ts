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
 * r9 still-screen gating: one Edge pipeline compile can stall the GPU thread ~100 ms, so a slot only runs
 * while nothing on screen is due to move: no wheel/touch/key/pointer input for 800 ms, no GSAP tween and
 * no finite CSS animation running. For the slot the three.js loop skips its draws (frameHold) and the
 * infinite CSS animations pause, so a stalled frame has nothing visible to delay. Any input releases the
 * hold at once (pointer moves cut just that slot and it retries later; wheel/touch/key stop the run).
 * Marks sw:start, sw:hold / sw:go per slot, then sw:end or sw:stop, for scripts/perf/feel.mjs.
 */
import gsap from "gsap";
import { getDeviceProfile } from "./deviceProfile";
import { frameHold } from "./frameHold";

const KEY = "ral:sw1:";
const STILL_MS = 800;
const GIVE_UP_MS = 30000;
// r9 decision, see docs/redesign/v2/PERF-FINAL.md. ?sw forces it on, ?nosw off.
const DEFAULT_ON = false;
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
  if (typeof window === "undefined") return;
  const q = location.search;
  if (!(/[?&]sw\b/.test(q) || (DEFAULT_ON && !/[?&]nosw\b/.test(q)))) return;
  const key = KEY + location.pathname;
  try {
    if (localStorage.getItem(key)) return;
  } catch {
    return;
  }
  if (getDeviceProfile().ptier < 2) return;

  let stop = false;
  let lastIn = performance.now();
  let release: (() => void) | null = null;
  const evs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
  const onStop = () => {
    stop = true;
    lastIn = performance.now();
    release?.();
  };
  const onMove = () => {
    lastIn = performance.now();
    release?.();
  };
  for (const e of evs) addEventListener(e, onStop, { capture: true, passive: true });
  addEventListener("pointermove", onMove, { capture: true, passive: true });
  const unlisten = () => {
    for (const e of evs) removeEventListener(e, onStop, { capture: true });
    removeEventListener("pointermove", onMove, { capture: true });
  };

  // something on screen is (or may be) moving: a stalled frame would show
  const busy = () =>
    performance.now() - lastIn < STILL_MS ||
    gsap.globalTimeline.getChildren(true, true, false).some((t) => t.isActive()) ||
    document.getAnimations().some((a) => a.playState === "running" && a.effect?.getTiming().iterations !== Infinity);

  const run = async () => {
    // hero painted: two frames, a beat, then a real idle slot
    await frame();
    await frame();
    await wait(STILL_MS);
    await idle();
    const vh = innerHeight;
    const secs = [...document.querySelectorAll<HTMLElement>("main section, footer")].filter(
      (s) => !s.parentElement?.closest("section, footer") && s.getBoundingClientRect().top >= vh,
    );
    if (stop || !secs.length) return unlisten();
    const donors = new Map<string, string>();
    document.querySelectorAll("img").forEach((i) => {
      const u = i.complete && i.naturalWidth ? i.currentSrc || i.src : "";
      if (u && !donors.has(ext(u))) donors.set(ext(u), u);
    });
    performance.mark("sw:start");
    const t0 = performance.now();
    const style = document.createElement("style");
    style.textContent = CSS;
    const box = document.createElement("div");
    box.className = "sw-box";
    box.setAttribute("aria-hidden", "true");
    box.inert = true;
    box.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;overflow:hidden;opacity:.01;pointer-events:none;z-index:2147483646;contain:strict";
    document.head.appendChild(style);
    document.body.appendChild(box);

    // one held slot; false if input cut it short (clone gone and hold released inside that input event)
    const slot = async (c: HTMLElement, steps: number) => {
      let cut = false;
      const anims = document.getAnimations().filter((a) => a.playState === "running");
      const go = () => {
        if (!release) return;
        release = null;
        c.remove();
        frameHold.on = false;
        for (const a of anims) {
          try {
            a.play();
          } catch {
            /* animation gone */
          }
        }
        performance.mark("sw:go");
      };
      release = () => {
        cut = true;
        go();
      };
      performance.mark("sw:hold");
      frameHold.on = true;
      for (const a of anims) a.pause();
      box.appendChild(c);
      for (let i = 0; i < steps && !cut; i++) {
        c.style.transform = `translate3d(0,${-i * vh}px,0)`;
        await frame();
        await frame();
        await frame();
      }
      // the compile stall surfaces a frame or two after the raster: keep holding through it
      if (!cut) {
        c.remove();
        await frame();
        await frame();
      }
      go();
      return !cut;
    };

    let done = 0;
    try {
      for (const s of secs) {
        if (stop) break;
        const r = s.getBoundingClientRect();
        if (r.height < 8) {
          done++;
          continue;
        }
        const c = s.cloneNode(true) as HTMLElement;
        c.querySelectorAll("canvas,video,iframe,script,noscript").forEach((n) => n.remove());
        c.removeAttribute("id");
        c.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
        const imgs = pinImages(s, c, donors);
        c.style.cssText += `;position:absolute;left:${Math.round(r.left)}px;top:0;width:${Math.round(r.width)}px;height:${Math.round(r.height)}px;margin:0;will-change:transform`;
        // decoded off-DOM first (no raster yet), so a held slot is only the raster itself
        await Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), wait(400)]);
        const steps = Math.min(8, Math.ceil(r.height / vh));
        let ok = false;
        while (!stop && !ok && performance.now() - t0 < GIVE_UP_MS) {
          await idle();
          if (stop) break;
          if (busy()) await wait(200);
          else ok = await slot(c, steps);
        }
        if (!ok) break;
        done++;
      }
      if (!stop && done === secs.length) localStorage.setItem(key, "1");
    } catch {
      /* storage or DOM gone: nothing to undo beyond the box */
    } finally {
      release?.();
      box.remove();
      style.remove();
      unlisten();
      performance.mark(done === secs.length ? "sw:end" : "sw:stop");
    }
  };

  const start = () => setTimeout(() => void run(), 0);
  if (document.readyState === "complete") start();
  else addEventListener("load", start, { once: true });
}
