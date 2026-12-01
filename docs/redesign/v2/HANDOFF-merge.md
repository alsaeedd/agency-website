# Merge handoff (2026-12-01)
- redesign-2027: merge df8aa9d (v2-ralhr-3d c0d7d86) + fix 5417d6c (HR payslips rest fov 48, fan clears the right edge at 1440/1920).
- Pre round 11: build OK, home layout audit 0 issues, page audit 0 issues, console 0 on /, /ar/, /ral-hr/, /ar/ral-hr/.
- feel (pre round 11, desktop/mid d60%): / 1.9 / 2.8; /ral-hr/ 2.2 / 2.9; CLS 0, no tier drop.

## Round 11: RAL HR phone + tablet framing (390x844 touch tier 2, 768x1024; EN + AR)
- Baseline (scratchpad r11/base): 390 monitor chapters (run, wps, sio, eos) edge to edge, eos cut at the left in EN,
  payslip fan off both sides. 768: run, wps, sio, eos, app overflowed both sides, fan touched the edge.
  Hero fine. End arc is wider than the stage on every size by design (wraps the viewer), left as is.
- Fix: src/three/worldHr.ts HPF table {phone, tab} weighted in at each chapter rest inside hrPortrait
  (phone aspect <= 0.52 full, none above 0.62; tab 0.62 to 1.05). back = step back, dx = sideways (mirrored in AR
  via the hrMod closure), dy = lift, fov = extra fov. Desktop untouched by construction (returns at aspect >= 1.25).
- Live tuning: ?jdebug exposes window.__hpf (same pattern as home __pf).
- Values = variant A, eye-checked at 390 + 768 EN/AR via runtime overrides (r11/v1/sheet-390.jpg, sheet-768.jpg).
  Only change after that: tab slips back 0.3 (A had 0.1 and still touched the edge). Variant B (dy -0.2) sat too high.
- Minor left: AR eos at 390 sits about 15 px left of centre, AR slips about 10 px left margin (fully on screen).
- Final built recapture: r11/final/sheet-390.jpg, sheet-768.jpg, sheet-1440.jpg (eye check pending).

## Next (round 11 stopped at the tool-call cap)
1. Eye-check r11/final. Capture script: scratchpad/_cap.mjs; copy to repo root, `node _cap.mjs <out> 390,768,1440 [variants.json]`
   (own preview on 4850, chapter rests, red = top bar, cyan = copy top, yellow = midpoint), delete after.
2. Perf lock, then feel.mjs once on /ral-hr/ mid EN (d60 under 4%, CLS under 0.05, no tier drop); console 0 on /ral-hr/ + /ar/ral-hr/.
3. PLAN-v2.md End state line: 2026-12-01, RAL HR revamp merged (8-chapter 3D journey, real BFH/BFD screens, low tiers
   show the real screenshots); re-test home 1.9 / 2.8, /ral-hr/ 2.2 / new mid, layout 0 issues, console 0. Commit, do not push.
Scratchpad = C:/Users/Suhaib/AppData/Local/Temp/claude/c8d034b527f266b3/611b3ed3-b4e6-466d-b419-67c552b4efbd/scratchpad
