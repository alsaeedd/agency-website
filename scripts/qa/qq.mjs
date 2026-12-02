import { chromium } from 'playwright';
const b = await chromium.launch();
for (const [path, w] of [['/',1440],['/ar/',1440],['/ral-hr/',1440],['/ar/ral-hr/',390]]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  const errs = []; p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0,90))); p.on('pageerror', e => errs.push('PE ' + e.message.slice(0,90)));
  await p.goto('https://v2-integrate.raltech-staging.pages.dev' + path, { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.mouse.wheel(0, 4000); await p.waitForTimeout(1500);
  const dir = await p.evaluate(() => document.documentElement.dir || 'ltr');
  const ox = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  console.log(path, w, 'dir', dir, 'overflowX', ox, 'errors', errs.length, errs.slice(0,2).join(' | '));
  await p.close();
}
await b.close();
