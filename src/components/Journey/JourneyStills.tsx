import { OVERLAYS, smooth } from "../../three/bus";
import "./JourneyStills.css";

/**
 * Stills mode for the v2 journey (T0/T1, no WebGL2, engine failed to load, a phone's live drop).
 * Portrait stages load the tall phone renders (`<key>-tall.webp`).
 *
 * Same sticky stage, same overlay copy (Journey.tsx), same damped progress.
 * Instead of the three.js canvas: one engine still per scene (public/journey)
 * with three transform-only layers moving at different rates (back glow,
 * the still, a front haze) and an opacity crossfade between scenes.
 * No three.js is imported here, so the 3D chunk never loads on these tiers.
 *
 * Images have no src in the markup: createStills() loads them in scene order,
 * one ahead of the reader, and only shows a still once img.decode() resolved.
 */

export const STILL_KEYS = ["idea", "scope", "web", "apps", "auto", "hr", "launch", "end"] as const;
/** tall = phone-portrait render (1080x2560, sharp at DPR 3 after the cover crop) */
export const stillUrl = (k: string, tall = false) => `/journey/${k}${tall ? "-tall" : ""}.webp`;

/** Scene i fades in around B[i]: the midpoint between the previous copy's exit and its own entry. */
const B = STILL_KEYS.map((k) => {
  const i = OVERLAYS.findIndex((o) => o.key === k);
  return i > 0 ? (OVERLAYS[i - 1].out + OVERLAYS[i].in) / 2 : 0;
});
const W = 0.02; // crossfade half-width (progress units, ~16vh of scroll)
const HERO = 0.32; // the first still sits dimmed behind the hero copy
const LOOKAHEAD = 2; // scenes loaded ahead of the current one

export function JourneyStills() {
  return (
    <div className="jrs" aria-hidden="true">
      <div className="jrs-back" />
      {STILL_KEYS.map((k) => (
        <img key={k} className="jrs-img" data-still={k} alt="" width={1280} height={720} decoding="async" />
      ))}
      <div className="jrs-front" />
    </div>
  );
}

/** settled: the current scene's still has decoded (the live 3D to stills hand-off waits for it) */
export interface Stills { frame(p: number): void; resize(): void; settled(): boolean; dispose(): void }

export function createStills(stage: HTMLElement): Stills {
  const back = stage.querySelector<HTMLElement>(".jrs-back");
  const front = stage.querySelector<HTMLElement>(".jrs-front");
  const imgs = STILL_KEYS.map((k) => stage.querySelector<HTMLImageElement>(`.jrs-img[data-still="${k}"]`));
  const n = imgs.length;
  const ready = new Uint8Array(n);
  const lastO = new Float32Array(n).fill(-1);
  const shown = new Uint8Array(n);
  const req = new Uint8Array(n);
  let w = 1, h = 1, lastP = -1, dirty = true, busy = false, cur = 0, disposed = false;

  const load = (i: number) => {
    const img = imgs[i];
    req[i] = 1;
    if (!img) { ready[i] = 1; return; }
    busy = true;
    if (i === 0) img.setAttribute("fetchpriority", "high");
    img.src = stillUrl(STILL_KEYS[i], h > w * 1.15);
    const done = () => {
      if (disposed) return;
      ready[i] = 1; busy = false; dirty = true;
      pump();
    };
    // decode off the main thread before the still can become visible (a failed decode still frees the queue)
    img.decode().then(done, done);
  };
  // the current scene first (a jump lands on it), then the ones ahead; one request at a time
  const pump = () => {
    if (busy) return;
    for (let i = cur; i < n && i <= cur + LOOKAHEAD; i++) if (!req[i]) { load(i); return; }
  };

  const resize = () => { w = stage.clientWidth || 1; h = stage.clientHeight || 1; dirty = true; };

  const frame = (p: number) => {
    let c = 0;
    for (let i = 0; i < n; i++) if (p >= B[i] - W) c = i;
    if (c !== cur) { cur = c; pump(); }
    if (!dirty && Math.abs(p - lastP) < 1e-5) return;
    dirty = false;
    lastP = p;

    // back glow drifts slowly, front haze faster and against it: depth without a filter
    if (back) back.style.transform = `translate3d(${((p - 0.5) * 0.08 * w).toFixed(1)}px,${((0.5 - p) * 0.22 * h).toFixed(1)}px,0)`;
    if (front) front.style.transform = `translate3d(${((0.5 - p) * 0.14 * w).toFixed(1)}px,${((0.5 - p) * 0.7 * h).toFixed(1)}px,0)`;

    for (let i = 0; i < n; i++) {
      const img = imgs[i];
      if (!img) continue;
      const b0 = B[i], b1 = i + 1 < n ? B[i + 1] : 1.2;
      let o = smooth(b0 - W, b0 + W, p);
      if (i === 0) o = HERO + (1 - HERO) * o;
      if (!ready[i]) o = 0;
      // the next still fades in ON TOP, so this one stays opaque until it is fully covered
      const covered = i + 1 < n && ready[i + 1] && p > b1 + W;
      const vis = o > 0.002 && !covered ? 1 : 0;
      if (vis !== shown[i]) { shown[i] = vis; img.style.visibility = vis ? "visible" : "hidden"; }
      if (!vis) continue;
      if (Math.abs(o - lastO[i]) > 0.002) { lastO[i] = o; img.style.opacity = o.toFixed(3); }
      const t = Math.min(1.25, Math.max(-0.25, (p - b0) / (b1 - b0)));
      img.style.transform = `translate3d(0,${((0.5 - t) * 0.1 * h).toFixed(1)}px,0) scale(${(1.02 + 0.05 * t).toFixed(4)})`;
    }
  };

  resize();
  pump();
  return {
    frame,
    resize,
    settled: () => !!ready[cur],
    dispose() { disposed = true; },
  };
}
