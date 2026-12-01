# RAL HR page: 3D journey storyboard (v2)

Same engine, tiers, damping and overlay rules as the home journey (`PLAYBOOK.md`). The world is a
separate module (`src/three/worldHr.ts`, config in `src/three/busHr.ts`) passed to `createEngine`
as `mod`. One rail of floating glass "stations" along -z, each showing a real RAL HR screenshot
(`public/shots/hr-*`, BHF demo tenant). Copy uses only claims already on the page.

## Chapters

| # | p (in / rest / out) | Station (z) | Real UI | Camera move | Copy (EN) |
|---|---|---|---|---|---|
| 0 | hero, out 0.04 | dashboard panel (0) | hr-dashboard (AR: hr-ar-dashboard) | slow push in, then **flies through the screen** (portal flash ~0.105) | h1 "Payday in Bahrain, sorted before lunch." + sub + Book a demo / See pricing + proof row |
| 1 | 0.10 / 0.15 / 0.20 | payroll run (-14) | hr-payroll-run | lands square on the panel, then pulls back and up | Payroll run: "Payroll, SIO, the WPS file and end of service, done right and checked for you." |
| 2 | 0.23 / 0.29 / 0.33 | payslip stack (-26) | hr-payslip on 7 cards | stack lies flat, rises and fans into an arc; slow **orbit** at rest | Payslips: "Click anyone to open their payslip." + "Each person picks their language. Payslips follow." |
| 3 | 0.36 / 0.41 / 0.46 | WPS panel (-40) | hr-wps | crane over the stack, dolly in | WPS file: "Your LMRA salary file, every row checked before you download it." + 10/10 |
| 4 | 0.49 / 0.53 / 0.57 | SIO panel (-54) | hr-sio | swing from the right, settle | SIO: "8% · 1% · 3%" "SIO, worked out" |
| 5 | 0.60 / 0.645 / 0.69 | end of service panel (-68) | hr-eosb | swing from the left, settle | End of service liability for the whole team, on one screen |
| 6 | 0.72 / 0.77 / 0.82 | two phones + leave panel (-82) | hr-mobile-home, hr-mobile-pay, hr-leave | low three-quarter, phones bob | Leave, attendance, self-service: "Staff check in, ask for leave and open payslips in Arabic or English. Managers approve from the same app." |
| 7 | 0.86 / 0.94 / end | arc wall of 5 panels (-95) | hr-people, hr-org, hr-ar-dashboard, hr-bahrainisation, hr-payroll | glide into the arc, then **pull back** and up | "Arabic and English on every screen, payslip and report, with right to left done properly." + Book a demo |

Screens power on as the camera arrives (uPower), mood grade changes per chapter (composite).
AR: camera keys mirrored in x (copy on the right), Arabic dashboard in the hero.

## Tiers
- T2/T3 + WebGL2: 3D. Blender kits `a/monitor`, `a/phone` replace procedural bezels when loaded.
- T0/T1, no WebGL2, engine failure: stills mode, each chapter's own real screenshot in a glass frame,
  crossfaded by the same damped progress, push-in scale. No three.js request.
- Reduced motion: stacked chapters (copy + screenshot), no sticky stage.

## Next (Blender, round 2)
New HR kit `art/3d/scenes/c/`: floating glass panel frame, payslip card, desk calendar, all baked like
`scenes/a`; T0 stills re-rendered from the engine at 390x844 and 1440x900.
