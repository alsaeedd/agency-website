# HANDOFF qa/final (checkpoint 1)

Branch `qa/final` off `redesign-2027` (64bdf3d). Not pushed. Scripts live in the session scratchpad
(`qa-phone.mjs`, `preload-check.mjs`, `inval-home.mjs`, `flash.mjs`, `ana3.mjs`); run them from there.

## A. Phone QA 390x844 DPR3 touch: DONE, all pass, no code change
| item | / | /ar/ | /ral-hr/ | /ar/ral-hr/ |
|---|---|---|---|---|
| ch03 devices apart (`__s3` min gap 0.102 at 7 points) | pass | pass | n/a | n/a |
| ch03 screens filled (uHas, slow 0/365, fast 0/17 frames dark) | pass | pass | n/a | n/a |
| Work end: no gap / stuck / jump | pass | pass | n/a | n/a |
| Logo rows drift with scroll + marquee runs (LTR -207..0, RTL 0..206) | pass | pass | n/a | n/a |
| Contact lists RAL HR, 0 console errors, overflowX 0 | pass | pass | pass | pass |
Note: `Input.synthesizeScrollGesture` touch does not scroll in emulation; use `Input.dispatchTouchEvent` drags.
Fast-pass "wkJump 2" = the two sticky boundary frames in a fling (enter + exit), not a real jump.

## B. CSS preload warning: DONE (vite.config.ts)
Cause: `_headers` Link `rel=preload; as=style` was no-cors, Vite's `<link rel=stylesheet crossorigin>` is CORS,
so Chrome warned "credentials mode does not match" and fetched main CSS twice (seen on prod too).
Fix: append `; crossorigin`. Verified (Link injected via route): 0 warnings, 1 fetch, CLS phone 0 / desktop 0.017.

## C. Home repaint hunt: ROOT CAUSE FOUND, NOT FIXED YET
- Desktop: no per-frame full repaint.
- Phones: `src/index.css` ~L337-358 `@media (pointer: coarse) { * { will-change: auto !important } }` (old v1 GPU
  diet, whitelist names dead v1 classes) kills every v2 will-change. 2D scale/opacity scroll writes then repaint
  each frame: `.wk-card` (scale+opacity), `.sv-shell` (scale), `.sv-dim` (opacity), `.hr-win` (scale),
  `.hr-screen + .hr-screen` / `.hr-cap-i` (opacity), `.wk-meter i` / `.hr-meter i` (scaleX).
  Paint flashing (`node flash.mjs http://localhost:4317/ fl-mid mid`) shows them green while scrolling;
  doc paints in ~85% of frames in work/services/process.
- Next: verify with `CSS='@media (pointer: coarse){...will-change ... !important}' node flash.mjs ...`, then add a
  coarse-pointer whitelist in home.css next to L432, scoped `html:not([data-motion="static"])`, keep
  `html:not([data-ptier="3"]) .wk-phone` auto. Then feel before/after x2 (desktop,mid,low, wheel), respect `.perf-lock`.
  Check the process rail strip (pr-svg) in the flash sheet too.
