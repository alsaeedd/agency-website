// Capture real screenshots of live client sites for the v2 3D screens.
// Output: art/shots/raw/<slug>-<label>.png (gitignored) + art/shots/raw/meta.json
// Then run `node scripts/shots.mjs` to build public/shots/ (AVIF + WebP) and the manifest.
//
// Usage: PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node scripts/shots-capture.mjs [slug ...]
// (playwright is not a repo dependency; install it anywhere and point PLAYWRIGHT_MODULE at it)
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const modPath = process.env.PLAYWRIGHT_MODULE;
const pw = await import(modPath ? pathToFileURL(modPath).href : 'playwright');
const { chromium } = pw.default ?? pw;

const OUT = path.resolve('art/shots/raw');
const FULL_CAP = 6000; // css px, full-page textures are capped at this height

export const PROJECTS = [
  { slug: 'palmandplate', project: 'Palm & Plate', url: 'https://www.palmandplate.com' },
  { slug: 'knightsgate', project: 'Knights Gate Advisers', url: 'https://www.kgadvisers.com' },
  { slug: 'letterlock', project: 'Letterlock', url: 'https://letterlock.raltech.dev' },
  { slug: 'custompc', project: 'CustomPC Bahrain', url: 'https://www.custompcbh.com' },
  { slug: 'kaakbsemsom', project: 'Kaak Bsemsom', url: 'https://www.kaakbsemsom.com' },
  { slug: 'yellowsports', project: 'Yellow Sports', url: 'https://www.yellowsportsbh.com' },
  { slug: 'lastone', project: 'Last 1', url: 'https://lastoneco.com' },
  { slug: 'earningsync', project: 'EarningSync', url: 'https://earningsync.com' },
  { slug: 'aljawhara', project: 'Al Jawhara', url: 'https://jawhara.raltech.dev' },
];

const ACCEPT = /^(accept|accept all|accept all cookies|accept cookies|allow|allow all|allow cookies|agree|i agree|got it|ok|okay|i understand)$/i;
const CLOSE = /^(close|dismiss|no thanks|no, thanks|not now|maybe later|x|×|✕)$/i;

async function settle(page) {
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
  await page
    .evaluate(async () => {
      await Promise.all(
        [...document.images].map((i) =>
          i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 8000); }),
        ),
      );
    })
    .catch(() => {});
}

async function dismiss(page) {
  for (const frame of page.frames()) {
    const els = await frame.$$('button, a, [role=button], input[type=button], input[type=submit]').catch(() => []);
    for (const el of els) {
      const txt = ((await el.innerText().catch(() => '')) || (await el.getAttribute('aria-label').catch(() => '')) || '').trim();
      if (!txt || txt.length > 40) continue;
      const isAccept = ACCEPT.test(txt);
      const isClose = CLOSE.test(txt);
      if (!isAccept && !isClose) continue;
      // only click inside something that looks like a banner / popup, never real navigation
      const inOverlay = await el
        .evaluate((n) => {
          for (let i = 0; i < 10 && n; i++, n = n.parentElement) {
            const s = `${n.id} ${typeof n.className === 'string' ? n.className : ''} ${n.getAttribute?.('role') || ''} ${n.getAttribute?.('aria-label') || ''}`.toLowerCase();
            if (/cookie|consent|gdpr|privacy|popup|modal|newsletter|banner|dialog|klaviyo|notice/.test(s)) return true;
            const pos = getComputedStyle(n).position;
            if (pos === 'fixed') return true;
          }
          return false;
        })
        .catch(() => false);
      if (!inOverlay) continue;
      if (await el.isVisible().catch(() => false)) await el.click({ timeout: 2000 }).catch(() => {});
    }
  }
  await page.keyboard.press('Escape').catch(() => {});
}

async function wheelTo(page, targetY, step = 600) {
  await page.mouse.move(720, 450);
  let y = await page.evaluate(() => window.scrollY);
  let guard = 0;
  while (y < targetY - 5 && guard++ < 60) {
    await page.mouse.wheel(0, Math.min(step, targetY - y));
    await page.waitForTimeout(220);
    const ny = await page.evaluate(() => window.scrollY);
    if (Math.abs(ny - y) < 2) break; // reached bottom or scroll locked
    y = ny;
  }
}

async function toTop(page) {
  await page.mouse.wheel(0, -200000).catch(() => {});
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1200);
}

async function captureDesktop(browser, p, meta) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'en-US' });
  const page = await ctx.newPage();
  await page.goto(p.url, { waitUntil: 'load', timeout: 60000 });
  await settle(page);
  await dismiss(page);
  await page.waitForTimeout(3000);
  await dismiss(page);
  const hero = `${p.slug}-desktop-hero.png`;
  await page.screenshot({ path: path.join(OUT, hero) });
  meta.push({ file: hero, ...p, label: 'Desktop hero', kind: 'desktop' });

  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  const midY = Math.max(900, Math.round(h * 0.33));
  await wheelTo(page, midY);
  await settle(page);
  await page.waitForTimeout(2000);
  const mid = `${p.slug}-desktop-mid.png`;
  await page.screenshot({ path: path.join(OUT, mid) });
  meta.push({ file: mid, ...p, label: 'Desktop mid-page', kind: 'desktop' });

  // scroll the rest so lazy images and reveal-once animations fire, then capture the full page
  await wheelTo(page, h + 2000, 700);
  await settle(page);
  await page.waitForTimeout(1500);
  await toTop(page);
  const fullH = Math.min(await page.evaluate(() => document.documentElement.scrollHeight), FULL_CAP);
  const full = `${p.slug}-desktop-full.png`;
  await page.screenshot({ path: path.join(OUT, full), fullPage: true, clip: { x: 0, y: 0, width: 1440, height: fullH } });
  meta.push({ file: full, ...p, label: 'Desktop full page', kind: 'full' });
  await ctx.close();
}

async function captureMobile(browser, p, meta) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'en-US',
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  });
  const page = await ctx.newPage();
  await page.goto(p.url, { waitUntil: 'load', timeout: 60000 });
  await settle(page);
  await dismiss(page);
  await page.waitForTimeout(3000);
  await dismiss(page);
  const file = `${p.slug}-mobile-hero.png`;
  await page.screenshot({ path: path.join(OUT, file) });
  meta.push({ file, ...p, label: 'Mobile hero', kind: 'mobile' });
  await ctx.close();
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const only = process.argv.slice(2);
  const list = only.length ? PROJECTS.filter((p) => only.includes(p.slug)) : PROJECTS;
  const browser = await chromium.launch();
  const meta = [];
  const queue = [...list];
  const worker = async () => {
    for (let p; (p = queue.shift()); ) {
      try {
        await captureDesktop(browser, p, meta);
        await captureMobile(browser, p, meta);
        console.log('ok', p.slug);
      } catch (e) {
        console.log('FAIL', p.slug, e.message.split('\n')[0]);
      }
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  await browser.close();
  // merge into meta.json (other capture scripts, e.g. RAL HR, append to the same file)
  const metaPath = path.join(OUT, 'meta.json');
  const prev = JSON.parse(await fs.readFile(metaPath, 'utf8').catch(() => '[]'));
  const files = new Set(meta.map((m) => m.file));
  await fs.writeFile(metaPath, JSON.stringify([...prev.filter((m) => !files.has(m.file)), ...meta], null, 2));
}

await main();
