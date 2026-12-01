# HANDOFF qa2 (2026-12-01): v2 polish before UAT
Branch v2-polish, pushed to v2-integrate. Stopped over the tool budget. Preview :4512 (wrangler pages dev on dist, real _headers) stopped.

## Results
1. Work gallery overlap: no page bug. Headed Edge, 320/360/375/390/414/768 x EN/AR, 15 scroll positions each: 0 px overlap
   between any two cards (full extent of every descendant and text line). Cause: sheet frames sat 4 px apart on #111, so a card cut
   by one frame's right edge ("Palm & Plate") read as one line with the card cut by the next frame's left edge ("..C Bahrain").
   Fix: scripts/layout-audit.mjs sheets now 16 px apart with an outline per frame. qa/*.jpg refreshed (home + ralhr, 390 + 1440).
2. Journey copy overlap: fixed. Cause: fade windows crossed at 6 of 8 boundaries (launch faded out 0.912-0.934 while end faded in
   0.906-0.928). Journey.tsx now re-centres any crossing pair on its midpoint: 0.016 fades with a 0.01 empty gap. OVERLAYS in
   three/bus.ts is untouched (engine.ts 3D weights, JourneyStills), so camera and 3D are identical.
   Measured every frame of a full pass, 12 width/lang runs: 2nd most visible copy max opacity 0.002 (target < 0.05).
3. Article desktop: NOT fixed. feel.mjs --warm --trace, /insights/ai-assistant-for-hr/, desktop 145 Hz: cold 4.5% (97 ms),
   warm 1.6% (90 ms). Long frames sit at the "related" section (y 4400), trace = GPU raster + D3D11 FXC shader compiles
   (284 ms in scroll), renderer main 3.8% busy: not script on this article. LoAF cold 3/94 ms, warm 1/92 ms, script not
   extracted (feel JSON in %TEMP%\feel-1796086329435). The 160 ms "fx" frame did not reproduce here. Not run: oldlap, home warm.
4. Console (real Edge, real _headers): home EN 0 errors, AR 0 errors, so the 4 errors in qa1 were the harness stamping our CSP on
   ad frames. Home EN has 2 warnings from our page: main-*.css preload unused, "credentials mode does not match" (preload and
   stylesheet differ in crossorigin). Not fixed. Article run failed (Git Bash rewrote the /insights/ path argument).

## Gates
tsc 0, build OK, check-seo OK, em dash files in dist 0. scripts/perf/layout-audit.mjs NOT run: it takes positional
`<base url> <out dir>` and I passed --base.

## Next
1. `node scripts/perf/layout-audit.mjs http://127.0.0.1:4512 <outdir>` for home.
2. Article console EN/AR on wrangler pages dev (set MSYS_NO_PATHCONV=1 in Git Bash before passing /insights/ paths).
3. CSS preload warning: make the preload and the stylesheet link agree on crossorigin (index.html or prerender output).
4. Article perf: run feel.mjs on the qa1 article (which slug gave 153/160 ms?), read LoAF scripts from its JSON; then
   oldlap C/W and home desktop warm. If the frame is GPU raster at "related", look at that section's paint cost, not script.
