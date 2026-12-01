// Portrait framing. Aspect >= 1.25 is untouched (desktop). The base widen + step-back covers tablets and narrow
// windows; the per-chapter extras only reach phone-shaped stages (aspect <= 0.52 full, none above 0.62).
import type * as THREE from "three";
import { OVERLAYS, clamp01, smooth as sm } from "./bus";

// at each chapter rest: back = extra step back (x distance), fov = extra fov factor, dy = lift camera + target,
// tilt = raise the target only, dx = slide camera + target sideways (world units)
type Frame = { back?: number; fov?: number; dy?: number; tilt?: number; dx?: number };
// tuned at 390x844 + 360x780 EN/AR (HANDOFF-mobile.md): web fits all three monitors, auto fits every node,
// hr stays nearer so the mail ribbon never cuts the frame, launch moves in and zooms so the lit band and the towers behind it fill the sky
export const PF: Record<string, Frame> = {
// round 2 (ch3): the desk set filled about 2/3 of a 390 px width (tiny, soft screens); web now fills about 85 to 90%,
// scope and apps step in too. All three keep their subject above the copy
// round 3: the side monitors moved out 0.23 so no two devices touch; web steps back 0.08 -> 0.15 and slides 0.4 right
// so the wider set sits centred with a margin each side (about 85% of a 390 px width, EN = AR)
  idea: {}, scope: { back: -0.2 }, web: { back: 0.15, dx: 0.4 }, apps: { back: -0.2 }, auto: { back: 0.35 },
  hr: { back: -0.25, fov: 0.2 }, launch: { back: -0.6, fov: -0.45, tilt: 3 }, end: {},
};
if (typeof location !== "undefined" && /[?&]jdebug/.test(location.search)) (window as unknown as { __pf: unknown }).__pf = PF;
const WIN = OVERLAYS.filter((o) => o.key in PF);

export function portraitFrame(p: number, P: THREE.Vector3, L: THREE.Vector3, fov: number, aspect: number): number {
  const portrait = Math.min(1.5, Math.max(0, 1.25 / aspect - 1));
  if (portrait <= 0) return fov;
  fov *= 1 + 0.25 * portrait;
  // widen and step back, but only near devices (not in the tunnel)
  const dist = P.distanceTo(L);
  const near = dist >= 14 ? 0 : dist <= 9 ? 1 : (14 - dist) / 5;
  // the middle web rest frames the whole monitor set: step back a little further
  const web = sm(0.405, 0.425, p) * (1 - sm(0.439, 0.459, p));
  P.sub(L).multiplyScalar((1 + 0.55 * portrait * near) * (1 + 0.2 * portrait * web)).add(L);
  const ph = clamp01((0.62 - aspect) / 0.1);
  if (ph <= 0) return fov;
  for (const o of WIN) {
    const f = PF[o.key];
    const w = ph * sm(o.in, o.rest - 0.008, p) * (1 - sm(o.rest + 0.008, o.out, p));
    if (w <= 0) continue;
    if (f.back) P.sub(L).multiplyScalar(1 + f.back * w).add(L);
    if (f.dy) { P.y += f.dy * w; L.y += f.dy * w; }
    if (f.dx) { P.x += f.dx * w; L.x += f.dx * w; }
    if (f.tilt) L.y += f.tilt * w;
    if (f.fov) fov *= 1 + f.fov * w;
  }
  return fov;
}
