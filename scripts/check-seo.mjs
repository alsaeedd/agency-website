// Post-build SEO/GEO smoke check: JSON-LD parses, AdSense is deferred, OG image,
// sitemap hreflang, llms files exist, no em dashes in generated GEO files.
//   node scripts/check-seo.mjs [dist/path/index.html ...]
import fs from 'node:fs'

const files = process.argv.slice(2).length ? process.argv.slice(2) : ['dist/index.html', 'dist/ral-hr/index.html', 'dist/insights/end-of-service-gratuity-bahrain/index.html', 'dist/ar/insights/choosing-an-hr-system-bahrain/index.html']
let bad = 0
for (const f of files) {
  const h = fs.readFileSync(f, 'utf8')
  const types = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => {
    const j = JSON.parse(m[1])
    return j['@graph'] ? j['@graph'].map((g) => [].concat(g['@type']).join('/')).join('+') : j['@type']
  })
  const og = (h.match(/og:image" content="([^"]+)/) || [])[1]
  const directAds = h.includes('adsbygoogle.js?client')
  if (directAds) bad++
  console.log(f, '| LD:', types.join(','), '| og:', og, '| answer box:', h.includes('class="answer"'), '| direct AdSense tag:', directAds)
}
const s = fs.readFileSync('dist/sitemap.xml', 'utf8')
console.log('sitemap URLs', (s.match(/<loc>/g) || []).length, '| xhtml:link', (s.match(/xhtml:link/g) || []).length)
for (const f of ['dist/llms.txt', 'dist/llms-full.txt']) {
  const t = fs.readFileSync(f, 'utf8')
  const em = t.includes('—')
  if (em) bad++
  console.log(f, t.length, 'chars | em dash:', em)
}
console.log('home title:', fs.readFileSync('dist/index.html', 'utf8').match(/<title>([^<]*)/)[1])
if (bad) { console.error('check-seo: FAIL', bad); process.exit(1) }
console.log('check-seo: OK')
