# v2 real screenshots (textures for the 3D screens)

Captured 2026-11-30. Manifest: `public/shots/manifest.json` (project, label, url, kind, w, h, variants with path/bytes/quality).

| Kind | Raw (art/shots/raw, gitignored) | Web (public/shots) |
|---|---|---|
| desktop | 1440x900 @2x = 2880x1800 PNG | 2048w (<=250KB) + 1024w (<=110KB), AVIF + WebP |
| mobile | 390x844 @2x = 780x1688 PNG | 780w + 390w, AVIF + WebP |
| full | 1440 wide, capped at 6000 css px | 1440w, AVIF + WebP |

## Contents
- Sites (9): Palm & Plate, Knights Gate, Letterlock, CustomPC, Kaak Bsemsom, Yellow Sports, Last 1, EarningSync, Al Jawhara. Not shot (owner said no): Do Feng Shui, MakeMine, Shfeek.
- RAL HR (BHF demo tenant, Bahrain Horizon Facilities): dashboard, payroll, payroll run, payslip, WPS file check, SIO register, end of service liability, people, leave, Bahrainisation, org chart, Arabic RTL dashboard, mobile employee home + My pay.
- IBAN-shaped and 9-digit CPR-shaped text is masked in the DOM before every RAL HR screenshot.
- Al Jawhara's public URL is only its app login screen (hero kept, mid/full dropped). CustomPC mobile hero shows a small "LOADING" label from its 3D viewer.

## Regenerate
1. Install `playwright` anywhere (not a repo dep): `PLAYWRIGHT_MODULE=<that>/node_modules/playwright/index.mjs node scripts/shots-capture.mjs [slug ...]`
2. RAL HR screens are captured by a local, uncommitted script (it reads the demo login at runtime; credentials never go in the repo).
3. `node scripts/shots.mjs` (sharp) rebuilds public/shots + manifest; `--sheet` only writes contact sheets to art/shots/raw/. Edit `DROP` in the script to exclude shots.
