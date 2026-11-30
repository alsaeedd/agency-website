// Generates the 1200x630 social/AI preview images in public/og/ by rendering a
// small HTML card in headless Chromium (Playwright's bundled build) and
// screenshotting it. Run by hand when the copy changes: node scripts/og-images.mjs
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'public', 'og')
fs.mkdirSync(out, { recursive: true })

const pw = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
const chrome = process.env.CHROME_PATH || fs.readdirSync(pw).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse()
  .flatMap((d) => ['chrome-win64', 'chrome-win'].map((w) => path.join(pw, d, w, 'chrome.exe'))).find((p) => fs.existsSync(p))
if (!chrome) throw new Error('og-images: no Chromium found; set CHROME_PATH')

const font = (w) => pathToFileURL(path.join(root, 'node_modules', '@fontsource', 'inter', 'files', `inter-latin-${w}-normal.woff2`)).href
const CARDS = [
  ['home', 'RAL Technologies', 'Custom software, AI and HR systems, built in Bahrain.', 'Founder-led team for GCC businesses'],
  ['ral-hr', 'RAL HR', 'HR and payroll built for Bahrain.', 'WPS files · SIO · End of service · LMRA · Arabic and English'],
  ['insights', 'Insights', 'Practical guides on HR, payroll and software in Bahrain.', 'Written by the RAL Technologies team'],
  ['compliance', 'Bahrain HR compliance', 'WPS, SIO, end of service and LMRA, explained.', 'Plain-English guides with sources · RAL HR'],
]

const html = ([, eyebrow, title, sub]) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Inter;font-weight:400;src:url(${font(400)})}
@font-face{font-family:Inter;font-weight:600;src:url(${font(600)})}
@font-face{font-family:Inter;font-weight:700;src:url(${font(700)})}
html,body{margin:0;width:1200px;height:630px;overflow:hidden}
body{font-family:Inter,sans-serif;color:#f8f8f8;background:#0c0715;position:relative}
.glow{position:absolute;inset:0;background:radial-gradient(ellipse 60% 70% at 85% 15%,rgba(180,80,255,.38),transparent 60%),radial-gradient(ellipse 55% 60% at 10% 110%,rgba(124,90,255,.30),transparent 60%)}
.in{position:absolute;inset:72px 80px;display:flex;flex-direction:column}
.brand{font-weight:700;font-size:30px;letter-spacing:-.02em}.brand span{font-weight:400;color:#d1c4e9;margin-left:10px}
.eyebrow{margin-top:auto;font-weight:600;font-size:22px;letter-spacing:.22em;text-transform:uppercase;color:#a78bfa}
h1{margin:18px 0 0;font-weight:700;font-size:68px;line-height:1.06;letter-spacing:-.035em;max-width:980px}
.sub{margin-top:26px;font-size:26px;color:#d1c4e9}
.foot{position:absolute;right:80px;top:76px;font-size:22px;color:#d1c4e9}
</style></head><body><div class="glow"></div><div class="in"><div class="brand">RAL<span>Technologies</span></div>
<div class="eyebrow">${eyebrow}</div><h1>${title}</h1><div class="sub">${sub}</div></div><div class="foot">raltech.dev · Bahrain</div></body></html>`

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'))
for (const card of CARDS) {
  const file = path.join(tmp, card[0] + '.html')
  fs.writeFileSync(file, html(card))
  const png = path.join(out, card[0] + '.png')
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=2000', `--screenshot=${png}`, pathToFileURL(file).href], { stdio: 'ignore' })
  console.log('og-images:', path.relative(root, png), fs.statSync(png).size, 'bytes')
}
