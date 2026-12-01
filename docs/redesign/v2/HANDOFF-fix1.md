# HANDOFF fix1: Clients marquee, Work gallery black past 09, Al Johara

Branch `worktree-agent-a8db90be4df682f5b` (reset onto redesign-2027 a886e74, the worktree was created from main).

## Bug 2 root cause (Work gallery "after 09 goes back to 01 and black screens")
- Only on WebKit (iPhone Safari). `.wk-track` is `display: flex; width: max-content` and the cards only had
  `flex: 0 0 var(--wk-w)`. WebKit computes the max-content width of a flex container from each item's
  content size (full size screenshots, text), not its flex-basis, so the track was ~5180px wide while
  the cards only span ~3330px (390px viewport).
- `travel = track.scrollWidth - rail` was therefore ~1850px too long: after card 09 the track kept sliding
  into empty space (black frame, no images), and the counter's nearest-card search clamped every card
  to the same distance, so it fell back to "01".
- Reproduced in Playwright WebKit iPhone 13 (travel 4879px vs 2939px in Chromium, idx "01", lum 13,
  0 images on screen for ~12 frames). Chromium never showed it.

## Fix
- home.css: `.wk-card { width: var(--wk-w) }` and `.wk-end { width: min(22rem, 70vw) }` next to the
  flex-basis, so every engine sizes the track from the real card widths.
- Sections.tsx: counter picks the nearest card by unclamped distance (never drops to 01 when out of range).

## Bug 1 (Clients marquee)
- Pure CSS keyframes on `.cl-track` (transform only), 3 copies + end padding equal to the gap, so
  -33.333% is exactly one copy (seamless). Row 2 reversed, RTL uses mirrored keyframes.
- Prod speed in px/s: desktop 32s/35s, <=767px 10s/11.5s, <=480px 8s/9.5s. Runs on every tier incl.
  static; only `prefers-reduced-motion: reduce` stops it. Scroll drift JS removed.

## Al Johara (owner request)
- EN name "Al Johara" (copy.ts, Journey.tsx), Arabic unchanged. url/host removed: card shell renders as
  a div, no host text, no visit link, hover zoom limited to linked cards. Not in the Clients strip.
- `public/shots/manifest.json` still has project "Al Jawhara" and its url as data (not rendered, not a link).

## Verify
- Playwright scroll pass card 08 to Services, 150px steps, scroll up, fling: WebKit iPhone EN+AR,
  Chromium iPhone EN+AR, Chromium 1440 wheel EN+AR. All: travel 2939px (phone) / 5168px (desktop),
  0 empty pinned frames, counter never back to 01 after 09, no page errors, no Jawhara link or text.
- Marquee moves at prod px/s on tier 2/3 and static T0 (EN left, AR mirrored), stops on reduced motion.
- `npm run build` passes. Status: DONE, ready to merge into redesign-2027.
