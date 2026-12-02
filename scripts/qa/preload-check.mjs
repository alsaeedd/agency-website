// node preload-check.mjs <url> [linkHeaderFile]  -> preload console warnings + CLS (phone and desktop)
// With a headers file, the "/" Link lines from it are injected into the HTML response (vite preview ignores _headers).
import { chromium } from "playwright";
import fs from "node:fs";
const [url, hdr] = process.argv.slice(2);
let links = null;
if (hdr) {
  const txt = fs.readFileSync(hdr, "utf8");
  const blk = txt.slice(txt.indexOf("\n/\n") + 3).split("\n").filter((l) => l.trim().startsWith("Link:"));
  links = blk.map((l) => l.trim().slice(5).trim()).join(", ");
}
const b = await chromium.launch();
for (const [name, opt] of [["phone", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }], ["desktop", { viewport: { width: 1440, height: 900 } }]]) {
  const ctx = await b.newContext(opt);
  const pg = await ctx.newPage();
  const msgs = [];
  pg.on("console", (m) => { if (/preload/i.test(m.text())) msgs.push(m.type() + ": " + m.text().slice(0, 200)); });
  if (links) await pg.route(url, async (route) => { const r = await route.fetch(); await route.fulfill({ response: r, headers: { ...r.headers(), link: links } }); });
  await pg.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: "layout-shift", buffered: true }); });
  await pg.goto(url, { waitUntil: "load" });
  await pg.waitForTimeout(6000);
  const cls = await pg.evaluate(() => window.__cls);
  const cssReq = await pg.evaluate(() => performance.getEntriesByType("resource").filter((e) => /main-.*\.css/.test(e.name)).length);
  console.log(name, "CLS", cls.toFixed(4), "mainCssFetches", cssReq, "preloadMsgs", msgs.length ? msgs : 0);
  await ctx.close();
}
await b.close();
