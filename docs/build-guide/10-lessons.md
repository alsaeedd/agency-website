# 10. Lessons learned and gotchas

| Date | Lesson | Fix / rule |
|---|---|---|
| 2026-07-31 | `git merge --ff-only` into main fails (main has merge commits); local staging sat 6 commits behind | `--no-ff` on main, always `git fetch` first |
| 2026-07-31 | Cloudflare `_headers` only documents `#` comments at column 0 | never indent comments inside a rule |
| 2026-11-30 | Owner rejected v1: laggy, fake demo data, weak clients section, bad copy | v2: real 3D, real content only |
| 2026-11-30 | Old tests were green while the site felt laggy: headless 60 Hz, `scrollTo`, p95 only, headless T0 | `feel.mjs` in headed Edge with real input (LAG-REAL) |
| 2026-11-30 | 145 Hz frames on a 100 Hz monitor judder; Lenis lerp 0.1 felt floaty; scrubbed `clip-path` repainted each frame | test on the primary display; lerp now 0.28; transforms instead of clip-path |
| 2026-11-30 | Frame-count lerps run faster on 120/144 Hz | all damping is dt-based `1 - exp(-k dt)` |
| 2026-11-30 | `prune()` deleted untextured screen UVs (blank screens) | `prune({ keepAttributes: true })` |
| 2026-11-30 | sharp `resize` fails on this machine | tier downscale in Blender |
| 2026-11-30 | Basis transcoder needs eval in a blob worker | static worker file with its own CSP (be4e2e2) |
| 2026-11-30 | `getProgramInfoLog` causes 100+ ms sync stalls | shader checks only with `?jdebug` (7816e7f) |
| 2026-11-30 | Many ScrollTrigger pins re-measured layout; Spline runtime was heavy | CSS sticky + one damped value; Spline retired |
| 2026-12-01 | Cloudflare preview builds failed on a frozen bun lockfile | `bun install --lockfile-only` after dependency changes (c51796b) |
| 2026-12-01 | Work gallery slid into black past card 09 on WebKit (flex max-content width) | explicit card width (1c9d6eb) |
| 2026-12-01 | Clients marquee rewrite lost the scroll link | `.cl-drift` wrapper on top of the marquee (1d9ef96) |
| 2026-12-01 | Black screen frames; moire on small screens was depth fighting | boot waits for thumbs; screen `polygonOffset` (5609746) |
| 2026-12-01 | Monitors in ch03 intersected | wider arc + OBB gap guard `__s3` (three's `OBB.applyMatrix4` centre bug worked around) |
| 2026-12-01 | Infinite box-shadow animations repainted the root layer every frame | opacity crossfades of pre-made glows |
| 2026-12-01 | CSS early-hint preload without `crossorigin` fetched main CSS twice | `; crossorigin` on the Link header (d2a79f6) |
| 2026-12-01 | v1 touch `will-change` reset killed every v2 layer: full repaints on phones | coarse-pointer whitelist (0f464ce) |
| 2026-12-01 | Gated shader warm-up never found a still slot; ungated caused visible hitches | warm-up off by default (`?sw`) |
| 2026-12-01 | Headless WebGL missing means T0; emulated touch gestures do not scroll | force `?tier`; use `Input.dispatchTouchEvent` |
| ongoing | world/engine/Journey files are CRLF; scripted edits normalise to LF | keep line endings |
| ongoing | worktree agents cannot run `cd` + heredoc in Bash | write scripts with the Write tool |
| ongoing | shot scripts: base URL with a trailing slash loads `//ar/` (English) | no trailing slash |
| ongoing | parallel agents skew perf numbers | `.perf-lock`, back-to-back A/B |
