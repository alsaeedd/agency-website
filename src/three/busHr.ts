/**
 * RAL HR journey config (docs/redesign/v2/RALHR-3D.md). No three.js import:
 * HrJourney.tsx reads this in the main bundle; worldHr.ts (lazy) shares it.
 * Same units and rules as bus.ts: one table drives copy windows, camera rests and settle-snap.
 */
import type { OverlayWin } from "./bus";

export const HR_OVERLAYS: OverlayWin[] = [
  { key: "hero", in: -1, rest: 0, out: 0.04 },
  { key: "run", in: 0.135, rest: 0.15, out: 0.2 },
  { key: "slips", in: 0.23, rest: 0.29, out: 0.33 },
  { key: "wps", in: 0.36, rest: 0.41, out: 0.46 },
  { key: "sio", in: 0.49, rest: 0.53, out: 0.57 },
  { key: "eos", in: 0.6, rest: 0.645, out: 0.69 },
  { key: "app", in: 0.72, rest: 0.77, out: 0.82 },
  { key: "end", in: 0.86, rest: 0.94, out: 2 },
];

/** Scene index (0..7) starts, for the HUD and the composite mood. */
export const HR_STARTS = [0, 0.08, 0.215, 0.345, 0.475, 0.585, 0.705, 0.84];

/** Rest points for settle-snap. */
export const HR_RESTS = [0.15, 0.29, 0.41, 0.53, 0.645, 0.77, 0.94];

/** Chapter keys after the hero, in order (copy + stills share them). */
export const HR_LINES = ["run", "slips", "wps", "sio", "eos", "app", "end"] as const;
export type HrLine = (typeof HR_LINES)[number];

/** Real screenshot per chapter (public/shots), used by the stills and reduced-motion modes. */
export const HR_SHOT: Record<HrLine | "hero", string> = {
  hero: "hr-dashboard", run: "hr-payroll-run", slips: "hr-payslip", wps: "hr-wps",
  sio: "hr-sio", eos: "hr-eosb", app: "hr-mobile-home", end: "hr-people",
};
