# HANDOFF: v2 home sections (branch `v2-home`)

Local branch is `v2-home-a7` (v2-home is checked out in worktree agent-a5d04031527e3855b). Push with `git push origin HEAD:v2-home`.
Sections, scroll engine and copy: see commit cadc88f. This round = audit + fit fixes.

## Done this round
- `scripts/perf/layout-audit.mjs <base> <outdir> [--only WxH,..] [--prog 0.5] [--langs en,ar]`: section.hm at 12 viewports x EN/AR.
  Checks: doc + element overflow-x, overlapping text (opaque-layer aware), clipped text, tap < 40px (layout size),
  broken images, console/page/http errors, `nofit` (sticky pin or stacked card taller than the screen). JPEG per section for montages.
- Full run 1 (all 12 viewports, EN+AR): 0 overflow-x, 0 overlaps, 0 broken images, 0 console/http errors.
  Hits were: tap targets (Work "Visit the live site"/"Read the case study" 23px, Closing email/phone 15px) and short-screen fit.
- Fixes in `home.css`: Work links + Closing links min-height 40px (underline via text-decoration); Work `--wk-w` now
  `(100svh - 26.5rem) * 1.6` desktop, `(100svh - 25rem) * 1.25` phones, tighter pin gap under 680px tall;
  Services short-screen rules (phones <= 700px tall, desktop <= 700px tall); RAL HR facts tighter under 800px tall;
  client logo contrast filters (kaakbsemsom + lastone to white, goldentouch lifted, knightsgate brighter).
- Run 3 (320x640, 375x667, 390x664, 1280x720, 1366x657, EN+AR): Services fit everywhere, tap targets clean, AR Work fits.
- Work gallery content: only Al Jawhara of the four restricted names (no Do Feng Shui, MakeMine, Shfeek in Work).
  Shfeek remains in the Clients logo row: it is on prod `main` Clients.tsx today; owner to confirm if the rule covers logos.
- Process RTL: path is built from measured node centres, head uses physical `left:0` + translate, labels are HTML (not SVG),
  so nothing mirrors; AR montage tile looks right at a glance, close-up not yet viewed.
- `npm run build` passes; `grep -rI` for U+2014 (em dash) in dist is empty (raw grep hits only binary bytes in dist/3d/laptop.glb, not text).

## Still failing / left (in order)
1. RAL HR pin too tall on short desktops: needs 747 of 720 (1280x720), 714 of 657 (1366x657), EN+AR.
   Measure which column is tall (stage vs facts/CTA/price) first, then trim that column only.
2. Re-verify Work at 320x640 EN (was 653 of 640 before the last gap tweak, unverified).
3. Re-run the full 12-viewport audit, build montages (`python montage.py <dir> en|ar out.jpg 130`), view at reduced size.
4. `node scripts/perf/feel.mjs <preview>/ --profiles desktop,mid,low --patterns wheel`: not run yet.
   Targets: desktop dropped < 2%, mid < 8%, no frame > 50 ms. Trim will-change (wk-card, hr-screen) first if it misses.
5. Rubric (ART-DIRECTION section 5) per section + polish pass. Notes so far: Process reads sparse on desktop
   (thin line, small text, big void at 1440+); 2560 everything small inside the 1240 container; RAL HR light UI is
   the brightest area on mobile (rubric 4 "no white device screens") but it is the real product UI.
6. Not merged. Preview used port 4193 (`npx vite preview --port 4193 --host 127.0.0.1`).
