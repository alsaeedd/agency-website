# Handoff: clients scroll regression (branch fix/clients-scroll, not pushed)

## What was lost
- UAT ab1aba5: logo rows moved only with page scroll (scrollStage scene, `(p - 0.5) * range`, range 24vw desktop / 55vw phone, rows opposite).
- 1c9d6eb replaced that with a pure CSS marquee (`.cl-track`, keyframes `cl-marquee`). The scroll link was gone: rows ran at a fixed speed no matter how you scrolled.
- Work gallery: no scroll behaviour lost. Diff ab1aba5..HEAD only touches the nearest-card counter and the WebKit card width (the 1c9d6eb fixes). scrollStage.ts unchanged. Kept as is.

## What changed (commit 1d9ef96)
- Sections.tsx `Clients`: new `.cl-drift` wrapper around each `.cl-track`, 4 copies instead of 3, scrollStage scene back (one damped value, writes only near the viewport, skipped in static mode).
- Offset = `dir * p * range`, dir pushes each row along its running direction (row 0 to inline start, row 1 to inline end, RTL mirrored). Wrapped to one copy width on the side the copies extend to, so no gaps and no jumps.
- home.css: `.cl-drift` rule, keyframes now -25% / 25% (one copy of four), static mode drops its will-change. Logos still rest in full colour.

## Verified
- Build OK (ktx2-worker.js restored).
- Headless check (tier forced with `?tier=3` desktop, `?tier=1` phone; headless is T0/static otherwise): 0 frames with a gap in EN/AR at 1440 and 390.
- Desktop: idle -41/31 px/s, peak while scrolling about -800/790 (EN) and 470/-460 (AR), settles back to base. Phone: idle -99/69, peak -145/115, settles.
- Frames: scratchpad shots d1440-{en,ar}-{down,up}-*.png show full rows, full colour.
- Work: desktop EN/AR runs 01..09, ends on 09 with the end card in view.

## Open
- Phone Work check in my script ended on 02/03 (scrollBy driver too slow, not a code change: Work code is identical to UAT apart from the counter fix). Worth one real touch check.
- feel.mjs wheel (home, vite preview): desktop d60 2.5% (drop 3.3%, p95 7 ms), mid d60 2.3% (drop 16.3%, p95 13.9 ms). Clients not in the worst sections.
