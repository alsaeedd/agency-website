/**
 * Journey shared state + config. No three.js import here: this file ships in
 * the main bundle (Journey.tsx and App.tsx read it); the engine is lazy.
 *
 * Progress units: 0 = hero at rest, 1 = top-down "circuit city" hand-off.
 * The same table drives overlay windows, camera rests and settle-snap
 * (PLAYBOOK 2e: one config array).
 */
import type Lenis from "lenis";

let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => { lenis = l; };
export const getLenis = () => lenis;

/** Damping constants (PLAYBOOK 2a, igloo values written per second). */
export const DAMP = {
  k1: 4.7, // stage 1 (= 0.075 per 60 fps frame)
  k2: 9.8, // stage 2 (= 0.15 per 60 fps frame)
  maxRate: 0.55, // max progress per second through stage 1 (hard flicks)
  velFriction: 0.98, // per 60 fps frame
  snapIdle: 1.4, // s idle before settle-snap
};

/** Scroll length of the journey in viewport heights (stage is +1 vh). */
export const JOURNEY_VH = { desktop: 820, touch: 700 };

export interface OverlayWin { key: string; in: number; out: number; rest: number }

/** Overlay windows (progress). Hero is visible at p = 0 (first paint). */
export const OVERLAYS: OverlayWin[] = [
  { key: "hero", in: -1, rest: 0, out: 0.04 },
  { key: "idea", in: 0.115, rest: 0.16, out: 0.205 },
  { key: "scope", in: 0.235, rest: 0.285, out: 0.318 },
  { key: "web", in: 0.372, rest: 0.43, out: 0.492 },
  { key: "apps", in: 0.515, rest: 0.555, out: 0.6 },
  { key: "auto", in: 0.625, rest: 0.665, out: 0.71 },
  { key: "hr", in: 0.735, rest: 0.78, out: 0.83 },
  { key: "launch", in: 0.855, rest: 0.88, out: 0.912 },
  { key: "end", in: 0.928, rest: 0.975, out: 2 },
];

/** Per-device rests inside the Websites scene (client chip follows these). */
export const WEB_RESTS = [0.392, 0.432, 0.472];

/** Rest points the camera may settle-snap to (never back to the hero). */
export const RESTS = [0.16, 0.29, ...WEB_RESTS, 0.555, 0.665, 0.78, 0.88, 0.975];

/** Scene index (0..7) for the HUD. */
export const SCENE_STARTS = [0, 0.1, 0.22, 0.36, 0.5, 0.61, 0.72, 0.84];

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
