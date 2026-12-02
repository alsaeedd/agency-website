# 4. Journeys, chapters and cameras

Both pages use the same engine, tiers, damping and overlay rules. A tall section (home: 820 vh desktop, 700 vh touch) scrolls a CSS `position: sticky` stage. Copy is real HTML in a fixed overlay; one table per page drives overlay windows, camera rests and settle-snap.

## Progress (`Journey.tsx`, constants in `src/three/bus.ts`)
| Step | Value |
|---|---|
| raw | `clamp01((scroll - start) / length)`; start/length measured on mount + ResizeObserver, never per frame |
| stage 1 | `p1 += (raw - p1) * (1 - exp(-4.7 dt))`, capped at 0.55 progress per second (hard flicks) |
| stage 2 | `p += (p1 - p) * (1 - exp(-9.8 dt))` |
| velocity | decays with friction 0.98 per 60 fps frame, sent to the composite |
| settle-snap | 1.4 s idle, not touching, raw in 0.12..0.985: `lenis.scrollTo(nearest rest, 0.9 s, cubic in-out)` (or native smooth scroll) |
| overlay | `smooth(in, ..)` x `(1 - smooth(.., out))` on opacity/translate, written only when changed |

## Home chapters (`OVERLAYS`, `SCENE_STARTS`, `world.ts`)
| # | Key | Window (in / rest / out) | Scene |
|---|---|---|---|
| 0 | hero | - / 0 / 0.04 | glass prompt slab (`a/slab`), soft vivid glow under the bar; h1 + CTAs are prerendered HTML |
| 1 | idea | 0.115 / 0.16 / 0.205 | thinking tunnel (`a/tunnel`) |
| 2 | scope | 0.235 / 0.285 / 0.318 | blueprint (`a/blueprint`), slow orbit at rest (p 0.255 to 0.33) |
| 3 | web | 0.372 / 0.43 / 0.492 | monitor arc (`MON3`, side screens turned 0.5 rad), laptop front-left, phone front-right; three device rests `WEB_RESTS` 0.392 / 0.432 / 0.472 with a client chip |
| 4 | apps | 0.515 / 0.555 / 0.6 | phones (`b/phones`) |
| 5 | auto | 0.625 / 0.665 / 0.71 | automation graph (`b/graph`), one mint pulse on the main tube, others lavender |
| 6 | hr | 0.735 / 0.78 / 0.83 | RAL HR desk + payslip card (`b/ralhr`), phones fan the payslips above the monitor |
| 7 | launch, end | 0.855..0.912, 0.928 / 0.975 / end | skyline of the journey's objects (merged dark glass), RAL logo kit, frontal end keys 0.93 / 0.975 / 1.0 |
Scene starts for the HUD: 0, 0.1, 0.22, 0.36, 0.5, 0.61, 0.72, 0.84. Settle rests: 0.16, 0.29, web rests, 0.555, 0.665, 0.78, 0.88, 0.975.
ch03 guard: `s3Check()` builds one OBB per device and warns on any intersecting pair (min gap 0.102); `?jdebug` exposes `window.__s3()`.

## RAL HR chapters (`busHr.ts`, `worldHr.ts`, storyboard `docs/redesign/v2/RALHR-3D.md`)
| # | Key | Window | Station (real screen) | Camera |
|---|---|---|---|---|
| 0 | hero | - / 0 / 0.04 | dashboard panel (`hr-dashboard`, AR `hr-ar-dashboard`) | push in, flies through the screen (portal flash) |
| 1 | run | 0.135 / 0.15 / 0.2 | payroll run | lands square, pulls back and up |
| 2 | slips | 0.23 / 0.29 / 0.33 | payslip on 7 cards | stack rises and fans (rest fov 48 so the fan clears 1440); no orbit |
| 3 | wps | 0.36 / 0.41 / 0.46 | WPS file check | crane over the stack, dolly in |
| 4 | sio | 0.49 / 0.53 / 0.57 | SIO register | swing from the right |
| 5 | eos | 0.6 / 0.645 / 0.69 | end of service liability | swing from the left |
| 6 | app | 0.72 / 0.77 / 0.82 | two phones (`hr-mobile-home`, `hr-mobile-pay`) + leave | low three-quarter, phones bob |
| 7 | end | 0.86 / 0.94 / end | arc wall of 5 panels | glide in, pull back and up |
Screens power on as the camera arrives (`uPower`). AR mirrors camera keys in x (copy on the right). Blender kits `a/monitor`, `a/phone` replace procedural bezels when loaded.

## Phone and tablet framing
- Home: `src/three/portrait.ts` `PF` table per chapter (`back` = step back, `dx` = sideways); `?jdebug` exposes `window.__pf` for live tuning.
- RAL HR: `HPF` table `{ phone, tab }` in `worldHr.ts`, weighted in at each rest (phone aspect <= 0.52 full, none above 0.62; tablet 0.62 to 1.05; desktop untouched at aspect >= 1.25), `dx` mirrored for AR; `window.__hpf`.

## Low tiers and hand-off
- T0/T1, no WebGL2 or failed engine import: class `jr--stills`, same stage, copy and damped `p`; `createStills().frame(p)` crossfades engine-rendered stills (`public/journey/*.webp`, phones `-tall`, AR phones `-tall-ar`) with 3 transform-only layers (back glow, still with push-in, front haze). Loads the current scene + 2 ahead, shown only after `img.decode()`. No three.js request.
- Live drop on touch (`ral:tier` below 2): the current view is snapshotted, stills fade in once decoded (5 s cap), then the engine is disposed. RAL HR does the same (`hj--handoff`).
- Reduced motion: a stacked sequence of copy + stills (`html[data-reduced-motion="true"]` or `.jr--static`), no sticky stage.

## How the device screens are filled
1. Each screen is a mesh in `world.screens` (home) or a station panel (RAL HR) with a chosen shot id (home: per device in `world.ts`; RAL HR: `HR_SHOT` in `busHr.ts`).
2. The engine reads `public/shots/manifest.json`, fits each shot by its true aspect (UVs 0..1 left-right, top-bottom, `flipY = false`, crop with `repeat/offset`); tall full-page shots scroll inside monitor screens.
3. Thumb first, sharp KTX2 next, WebP fallback last (see 03). Screens are never blank: the final fallback is a branded canvas.
4. Real content only: client site captures and real RAL HR demo screens (see 06).
