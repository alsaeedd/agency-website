// Post-build step (see package.json "build"). Three jobs, all so crawlers and
// no-JS visitors see real content instead of an empty <div id="root">:
//   1. Homepage: render <App /> with react-dom/server (dist-ssr, built by the
//      `vite build --ssr` pass) and inject it into dist/index.html. The client
//      then renders over it with createRoot, so there is no hydration step to
//      mismatch; the inline preloader covers the swap, so nothing moves.
//   2. Content pages: wrap each entry in content/pages.mjs in the shared
//      template and write dist/<path>index.html (plain HTML, no JS).
//   3. sitemap.xml with every page and its lastmod.
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { pages } from '../content/pages.mjs'
import { extras, COMPLIANCE_BASE, GUIDE_LINKS } from '../content/geo-extras.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const SITE = 'https://raltech.dev'

// i18n (docs/i18n/PLAN.md): Arabic mirrors live at /ar<path>. AR_PATHS in
// src/i18n/index.ts is the list the SPA links to; content/pages-ar.mjs holds
// the Arabic static pages. The build fails if the two drift apart.
const { arPages } = await import('../content/pages-ar.mjs')
const AR_PATHS = JSON.parse(
  fs.readFileSync(path.join(root, 'src', 'i18n', 'index.ts'), 'utf8').match(/export const AR_PATHS = (\[[^\]]*\])/)[1].replace(/'/g, '"'),
)
const AR_SET = new Set(AR_PATHS)
const SPA_AR = new Set(['/', '/ral-hr/', '/ral-hr/inquire/'])
for (const p of AR_PATHS) if (!SPA_AR.has(p) && !arPages.some((a) => a.path === '/ar' + p)) throw new Error(`prerender: AR_PATHS has ${p} but content/pages-ar.mjs has no /ar${p}`)
for (const a of arPages) if (!AR_SET.has(a.path.replace(/^\/ar/, ''))) throw new Error(`prerender: ${a.path} missing from AR_PATHS in src/i18n/index.ts`)
const alternates = (enPath) =>
  `<link rel="alternate" hreflang="en" href="${SITE}${enPath}" />\n<link rel="alternate" hreflang="ar" href="${SITE}/ar${enPath}" />\n<link rel="alternate" hreflang="x-default" href="${SITE}${enPath}" />`
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
const must = (html, needle, where) => {
  if (!html.includes(needle)) throw new Error(`prerender: ${where} is missing ${needle}`)
  return html
}

// 1. Homepage ------------------------------------------------------------------
const { render, renderRalHr, renderInquire } = await import(pathToFileURL(path.join(root, 'dist-ssr', 'entry-server.js')).href)
const indexPath = path.join(dist, 'index.html')
let index = fs.readFileSync(indexPath, 'utf8')
const shell = index
const appHtml = render('en')
if (!index.includes('<div id="root"></div>')) throw new Error('prerender: empty #root not found in dist/index.html')
index = index.replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`).replace('</head>', alternates('/') + '\n</head>')
fs.writeFileSync(indexPath, index)

// 1a. Arabic homepage (/ar/): same bundle, Arabic SSR, RTL shell and meta.
const AR_HOME = {
  title: 'RAL Technologies | برمجيات وذكاء اصطناعي من البحرين',
  description: 'تبني RAL Technologies برمجيات مخصصة وأتمتة بالذكاء الاصطناعي تُنمّي إيرادات المؤسسين والشركات الصغيرة والمتوسطة والمؤسسات في الخليج. من البحرين، وبقيادة مؤسسيها.',
}
const arAppHtml = render('ar')
let arIndex = must(shell, '<html lang="en">', 'dist/index.html')
  .replace('<html lang="en">', '<html lang="ar" dir="rtl">')
  .replace(/<title>[^<]*<\/title>/, `<title>${AR_HOME.title}</title>`)
  .replace(/(<meta\s+name="description"\s+content=")[^"]*"/, (_, a) => a + attr(AR_HOME.description) + '"')
  .replace(/(<meta\s+property="og:description"\s+content=")[^"]*"/, (_, a) => a + attr(AR_HOME.description) + '"')
  .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*"/, (_, a) => a + attr(AR_HOME.description) + '"')
  .replace(/(<meta\s+property="og:title"\s+content=")[^"]*"/, (_, a) => a + attr(AR_HOME.title) + '"')
  .replace('<link rel="canonical" href="https://raltech.dev/" />', '<link rel="canonical" href="https://raltech.dev/ar/" />')
  .replace('<meta property="og:url" content="https://raltech.dev/" />', '<meta property="og:url" content="https://raltech.dev/ar/" />')
  .replace('content="en_US"', 'content="ar_AR"')
  .replace('</head>', alternates('/') + '\n<link rel="preload" href="/fonts/plex-arabic-600.woff2" as="font" type="font/woff2" crossorigin />\n</head>')
  .replace('<div id="root"></div>', () => `<div id="root">${arAppHtml}</div>`)
must(arIndex, 'href="https://raltech.dev/ar/"', 'dist/ar/index.html')
fs.mkdirSync(path.join(dist, 'ar'), { recursive: true })
fs.writeFileSync(path.join(dist, 'ar', 'index.html'), arIndex)

// 1c. Arabic 404 (Cloudflare Pages serves the nearest 404.html up the tree).
const nf = fs.readFileSync(path.join(dist, '404.html'), 'utf8')
fs.writeFileSync(
  path.join(dist, 'ar', '404.html'),
  must(nf, 'That page does not exist.', 'dist/404.html')
    .replace(/<html[^>]*>/, '<html lang="ar" dir="rtl">')
    .replace(/<title>[^<]*<\/title>/, '<title>الصفحة غير موجودة · RAL Technologies</title>')
    .replace('That page does not exist.', 'هذه الصفحة غير موجودة.')
    .replace('<a href="/">Back to raltech.dev</a>', '<a href="/ar/">العودة إلى الصفحة الرئيسية</a>'),
)

// 1b. RAL HR product pages (own Vite entries, rendered the same way) ---------
// Each also gets an Arabic twin at /ar/ral-hr/... (lang=ar dir=rtl, META_AR).
const metaSrc = fs.readFileSync(path.join(root, 'src', 'components', 'ralhr', 'i18n-ar.ts'), 'utf8')
const META_AR = new Function('return ' + metaSrc.slice(metaSrc.indexOf('export const META_AR = ') + 23).trim().replace(/;?\s*$/, ''))()
for (const [rel, fn, enPath, meta] of [['ral-hr/index.html', renderRalHr, '/ral-hr/', META_AR.ralhr], ['ral-hr/inquire/index.html', renderInquire, '/ral-hr/inquire/', META_AR.inquire]]) {
  const p = path.join(dist, ...rel.split('/'))
  const src = fs.readFileSync(p, 'utf8')
  if (!src.includes('<div id="root"></div>')) throw new Error('prerender: empty #root not found in dist/' + rel)
  fs.writeFileSync(p, src.replace('</head>', alternates(enPath) + '\n</head>').replace('<div id="root"></div>', () => '<div id="root">' + fn('en') + '</div>'))
  const ar = must(src, '<html lang="en">', 'dist/' + rel)
    .replace('<html lang="en">', '<html lang="ar" dir="rtl">')
    .replace(/<title>[^<]*<\/title>/, `<title>${meta.title}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*"/, (_, a) => a + attr(meta.description) + '"')
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*"/, (_, a) => a + attr(meta.description) + '"')
    .replace(/(<meta\s+name="twitter:description"\s+content=")[^"]*"/, (_, a) => a + attr(meta.description) + '"')
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*"/, (_, a) => a + attr(meta.title) + '"')
    .replace(/(<meta\s+name="twitter:title"\s+content=")[^"]*"/, (_, a) => a + attr(meta.title) + '"')
    .replace(`<link rel="canonical" href="${SITE}${enPath}" />`, `<link rel="canonical" href="${SITE}/ar${enPath}" />`)
    .replace(`<meta property="og:url" content="${SITE}${enPath}" />`, `<meta property="og:url" content="${SITE}/ar${enPath}" />`)
    .replace('content="en_US"', 'content="ar_AR"')
    .replace('</head>', alternates(enPath) + '\n<link rel="preload" href="/fonts/plex-arabic-600.woff2" as="font" type="font/woff2" crossorigin />\n</head>')
    .replace('<div id="root"></div>', () => '<div id="root">' + fn('ar') + '</div>')
  must(ar, `href="${SITE}/ar${enPath}"`, 'dist/ar/' + rel)
  fs.mkdirSync(path.join(dist, 'ar', ...rel.split('/').slice(0, -1)), { recursive: true })
  fs.writeFileSync(path.join(dist, 'ar', ...rel.split('/')), ar)
}

// 2. Content pages -------------------------------------------------------------
const assets = fs.readdirSync(path.join(dist, 'assets'))
const font = (rx) => {
  const f = assets.find((a) => rx.test(a))
  if (!f) throw new Error(`prerender: font ${rx} not found in dist/assets`)
  return `/assets/${f}`
}
const fontCss = [
  ['Inter', 400, 'normal', /^inter-latin-400-normal-.*\.woff2$/],
  ['Inter', 600, 'normal', /^inter-latin-600-normal-.*\.woff2$/],
  ['Newsreader', 500, 'italic', /^newsreader-latin-500-italic-.*\.woff2$/],
]
  .map(([fam, w, st, rx]) => `@font-face{font-family:${fam};font-style:${st};font-weight:${w};font-display:swap;src:url(${font(rx)}) format("woff2")}`)
  .join('\n') +
  // Metric-matched Arial stand-in so the Inter swap does not reflow headings (CLS)
  '\n@font-face{font-family:"Inter Fallback";src:local("Arial");size-adjust:107.06%;ascent-override:90.49%;descent-override:22.56%;line-gap-override:0%}'
const interPreload = [/^inter-latin-400-normal-.*\.woff2$/, /^inter-latin-600-normal-.*\.woff2$/]
  .map((rx) => `<link rel="preload" href="${font(rx)}" as="font" type="font/woff2" crossorigin />`)
  .join('\n')
fs.writeFileSync(path.join(dist, 'pages.css'), fontCss + '\n' + fs.readFileSync(path.join(root, 'content', 'pages.css'), 'utf8'))

const NAV = [
  ['/services/', 'Services'],
  ['/work/', 'Work'],
  ['/about/', 'About'],
  ['/insights/', 'Insights'],
  ['/contact/', 'Contact'],
]
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const words = (html) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length

const NAV_AR = { Services: 'الخدمات', Work: 'أعمالنا', About: 'من نحن', Insights: 'مقالات', Contact: 'تواصل' }

const FOOT = {
  en: { blurb: 'A small, founder-led team in Bahrain building production-grade software for GCC founders, SMBs and enterprise teams.', pages: 'Pages', home: 'Home', ll: 'LetterLock case study', privacy: 'Privacy', terms: 'Terms', touch: 'Get in touch', wa: 'WhatsApp', play: 'Play LetterLock', rights: 'All rights reserved.' },
  ar: { blurb: 'فريق صغير بقيادة مؤسسيه في البحرين، يبني برمجيات جاهزة للإنتاج لمؤسسي الخليج والشركات الصغيرة والمتوسطة وفرق المؤسسات الكبرى.', pages: 'الصفحات', home: 'الرئيسية', ll: 'دراسة حالة LetterLock', privacy: 'الخصوصية', terms: 'الشروط', touch: 'تواصل معنا', wa: 'واتساب', play: 'العب LetterLock', rights: 'جميع الحقوق محفوظة.' },
}
function footer(ar, lp) {
  const L = FOOT[ar ? 'ar' : 'en']
  return `<footer class="site-foot">
  <div class="wrap foot-grid">
    <div>
      <p class="foot-brand">RAL Technologies</p>
      <p>${L.blurb}</p>
      <p>RAL SOFTWARE SERVICES, ${ar ? 'مملكة البحرين' : 'Kingdom of Bahrain'}</p>
    </div>
    <nav aria-label="${L.pages}">
      <p class="foot-label">${L.pages}</p>
      <a href="${lp('/')}">${L.home}</a>${NAV.map(([h, l]) => `<a href="${lp(h)}">${ar ? NAV_AR[l] : l}</a>`).join('')}<a href="${lp('/work/letterlock/')}">${L.ll}</a><a href="${lp('/ral-hr/')}">RAL HR</a><a href="${lp('/privacy/')}">${L.privacy}</a><a href="${lp('/terms/')}">${L.terms}</a>
    </nav>
    <nav aria-label="${GEO_L[ar ? 'ar' : 'en'].guides}">
      <p class="foot-label">${GEO_L[ar ? 'ar' : 'en'].guides}</p>
      ${GUIDE_LINKS.map(([h, en, a]) => `<a href="${lp(h)}">${ar ? a : en}</a>`).join('')}
    </nav>
    <div>
      <p class="foot-label">${L.touch}</p>
      <a href="mailto:info@raltech.dev">info@raltech.dev</a>
      <a href="https://wa.me/97338218181">${L.wa} <span dir="ltr">+973 3821 8181</span></a>
      <a href="https://letterlock.raltech.dev/">${L.play}</a>
    </div>
  </div>
  <p class="wrap copy">© 2026 RAL Technologies. ${L.rights}</p>
</footer>`
}

// GEO helpers: answer-first box, FAQ, sources, breadcrumbs, per-section OG image.
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim()
const FAQ_HEAD = /<h2[^>]*>(Frequently asked questions|الأسئلة الشائعة|أسئلة شائعة)<\/h2>([\s\S]*?)(?=<h2|$)/
const faqFromBody = (body) => {
  const m = body.match(FAQ_HEAD)
  return m ? [...m[2].matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((x) => ({ q: x[1], a: x[2] })) : []
}
const ogImage = (enPath) => SITE + '/og/' + (enPath.startsWith(COMPLIANCE_BASE) ? 'compliance' : enPath.startsWith('/insights/') ? 'insights' : 'home') + '.png'
const GEO_L = {
  en: { answer: 'Quick answer', faq: 'Frequently asked questions', sources: 'Sources', home: 'Home', insights: 'Insights', compliance: 'Bahrain HR compliance', guides: 'Guides' },
  ar: { answer: 'الإجابة المختصرة', faq: 'الأسئلة الشائعة', sources: 'المصادر', home: 'الرئيسية', insights: 'مقالات', compliance: 'الامتثال في الموارد البشرية بالبحرين', guides: 'أدلة' },
}
function breadcrumbs(enPath, ar, name) {
  const G = GEO_L[ar ? 'ar' : 'en']
  const pre = ar ? '/ar' : ''
  const trail = [[G.home, pre + '/']]
  if (enPath.startsWith('/insights/') && enPath !== '/insights/') trail.push([G.insights, pre + '/insights/'])
  if (enPath.startsWith(COMPLIANCE_BASE) && enPath !== COMPLIANCE_BASE) trail.push([G.compliance, pre + COMPLIANCE_BASE])
  trail.push([name, pre + enPath])
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: strip(n), item: SITE + u })) }
}

// Reading layout (R3): cover, sticky table of contents, progress bar (CSS scroll timeline,
// zero JS), styled FAQ/sources, CTA block and related reads. Static HTML + pages.css only.
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, '') } catch { return '' } }
const READ_L = {
  en: { toc: 'On this page', related: 'Keep reading', min: 'min read', featured: 'Featured guide', go: 'Read the guide', crumbs: 'Breadcrumb',
    hrK: 'RAL HR', hrH: 'Run your next Bahrain payday <span class="serif">with the checks built in.</span>', hrP: 'Payroll, SIO, the WPS file and end of service, in Arabic and English. Try the full demo in your browser, or book a walkthrough on WhatsApp.', hrA: 'Try the RAL HR demo', wa: 'Book a demo on WhatsApp', waText: 'Hi RAL, I read your guide and would like a RAL HR demo.',
    genK: 'Work with us', genH: 'Something like this <span class="serif">in your business?</span>', genP: 'Tell us what your team does by hand today, and we will tell you honestly what is worth building.', genA: 'Tell us about it', genWa: 'Message us on WhatsApp', genWaText: 'Hi RAL, I read your article and would like to talk about a project.' },
  ar: { toc: 'في هذه الصفحة', related: 'اقرأ أيضًا', min: 'دقائق قراءة', featured: 'دليل مميز', go: 'اقرأ الدليل', crumbs: 'مسار التنقل',
    hrK: 'RAL HR', hrH: 'شغّل يوم رواتبك القادم في البحرين <span class="serif">والتدقيق مدمج.</span>', hrP: 'الرواتب والتأمينات الاجتماعية وملف نظام حماية الأجور ومكافأة نهاية الخدمة، بالعربية والإنجليزية. جرّب العرض الكامل في متصفحك، أو احجز جولة عبر واتساب.', hrA: 'جرّب عرض RAL HR', wa: 'احجز عرضًا عبر واتساب', waText: 'مرحبًا RAL، قرأت دليلكم وأرغب في عرض لنظام RAL HR.',
    genK: 'اعمل معنا', genH: 'شيء مشابه <span class="serif">في عملك؟</span>', genP: 'أخبرنا بما يقوم به فريقك يدويًا اليوم، وسنخبرك بصراحة بما يستحق البناء.', genA: 'أخبرنا عنه', genWa: 'راسلنا عبر واتساب', genWaText: 'مرحبًا RAL، قرأت مقالكم وأرغب في الحديث عن مشروع.' },
}
const HR_RX = /wps|sio|-hr|hr-|payroll|end-of-service|lmra|leave|overtime|gratuity|holiday|labour|employment|bahrainisation|document-expiry/
const isHr = (enPath) => enPath.startsWith(COMPLIANCE_BASE) || HR_RX.test(enPath)
const READS = { en: pages.filter((x) => x.type === 'article'), ar: arPages.filter((x) => x.type === 'article') }
function related(p, enPath, lang) {
  const hr = isHr(enPath), comp = enPath.startsWith(COMPLIANCE_BASE)
  return READS[lang].filter((x) => x.path !== p.path).map((x, i) => {
    const e = lang === 'ar' ? x.path.replace(/^\/ar/, '') : x.path
    return { x: { ...x, ...(extras[e]?.[lang] || {}) }, s: (isHr(e) === hr ? 2 : 0) + (e.startsWith(COMPLIANCE_BASE) === comp ? 1 : 0) - i * 0.001 }
  }).sort((a, b) => b.s - a.s).slice(0, 3).map((r) => r.x)
}
function anchorize(html) {
  const toc = []
  const out = html.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/g, (m, attrs = '', inner) => {
    const idm = attrs.match(/\sid="([^"]+)"/)
    const id = idm ? idm[1] : 's-' + (toc.length + 1)
    toc.push([id, strip(inner)])
    return idm ? m : `<h2 id="${id}"${attrs}>${inner}</h2>`
  })
  return { out, toc }
}
function readMain(p, { enPath, ar, lang, lp, byline, answerHtml, prose }) {
  const R = READ_L[lang], G = GEO_L[lang]
  const { out, toc } = anchorize(prose)
  const hasToc = toc.length >= 3
  const list = toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')
  const comp = enPath.startsWith(COMPLIANCE_BASE)
  const trail = [[G.home, lp('/')], comp ? [G.compliance, lp(COMPLIANCE_BASE)] : [G.insights, lp('/insights/')]]
  if (enPath === COMPLIANCE_BASE) trail.pop()
  const hr = isHr(enPath)
  const wa = 'https://wa.me/97338218181?text=' + encodeURIComponent(hr ? R.waText : R.genWaText)
  const cta = hr
    ? `<p class="eyebrow">${R.hrK}</p><h2>${R.hrH}</h2><p>${R.hrP}</p><div class="art-cta-row"><a class="btn btn-p" href="${ar ? '/ar/ral-hr/' : '/ral-hr/'}#demo">${R.hrA}</a><a class="btn btn-g" href="${wa}" target="_blank" rel="noopener">${R.wa}</a></div>`
    : `<p class="eyebrow">${R.genK}</p><h2>${R.genH}</h2><p>${R.genP}</p><div class="art-cta-row"><a class="btn btn-p" href="${lp('/contact/')}">${R.genA}</a><a class="btn btn-g" href="${wa}" target="_blank" rel="noopener">${R.genWa}</a></div>`
  const rel = related(p, enPath, lang).map((x) => `<li><a href="${x.path}"><span class="rel-k">${strip(x.eyebrow || x.tag || '')}</span><span class="rel-t">${esc(strip(x.title))}</span><span class="rel-d">${esc(x.description)}</span>${x.readMinutes ? `<span class="rel-m">${x.readMinutes} ${R.min}</span>` : ''}</a></li>`).join('\n')
  return `<main class="art-main">
  <article class="art${hasToc ? ' has-toc' : ''}">
    <header class="art-cover">
      <nav class="crumbs" aria-label="${R.crumbs}">${trail.map(([n, u]) => `<a href="${u}">${n}</a>`).join('')}</nav>
      <p class="eyebrow">${p.eyebrow}</p>
      <h1>${p.h1}</h1>
      ${p.lead ? `<p class="lead">${p.lead}</p>` : ''}
      ${byline}
    </header>${hasToc ? `
    <aside class="toc" aria-label="${R.toc}"><p class="toc-label">${R.toc}</p><ol>${list}</ol></aside>` : ''}
    <div class="art-body">
      ${answerHtml}${hasToc ? `
      <details class="toc-m"><summary>${R.toc}</summary><ol>${list}</ol></details>` : ''}
      <div class="prose">
${out}
      </div>
    </div>
  </article>
  <section class="art-cta"><div class="art-cta-in">${cta}</div></section>${rel ? `
  <section class="related" aria-labelledby="rel-h"><h2 id="rel-h">${R.related}</h2><ul class="rel-grid">
${rel}
  </ul></section>` : ''}
</main>`
}
function featured(lang) {
  const R = READ_L[lang]
  const c = (lang === 'ar' ? arPages : pages).find((x) => x.path === (lang === 'ar' ? '/ar' : '') + COMPLIANCE_BASE)
  if (!c) return ''
  return `
    <a class="feature" href="${c.path}"><span class="feature-k">${R.featured}</span><span class="feature-t">${esc(strip(c.title))}</span><span class="feature-d">${esc(c.description)}</span><span class="feature-go">${R.go} <i aria-hidden="true">${lang === 'ar' ? '←' : '→'}</i></span></a>`
}

function template(p, lang = 'en') {
  const ar = lang === 'ar'
  const enPath = ar ? p.path.replace(/^\/ar/, '') : p.path
  p = { ...p, ...(extras[enPath]?.[lang] || {}) }
  const G = GEO_L[lang]
  const faq = p.faq || faqFromBody(p.body)
  const faqHtml = p.faq ? `\n<h2>${G.faq}</h2>\n<div class="faq-list">\n${p.faq.map((f) => `<div class="faq-item"><h3>${f.q}</h3>\n<p>${f.a}</p></div>`).join('\n')}\n</div>` : ''
  const sourcesHtml = p.sources ? `\n<h2>${G.sources}</h2>\n<ol class="sources">\n${p.sources.map(([n, u]) => `  <li><a href="${u}" rel="noopener">${n}</a><span class="src-host" dir="ltr">${host(u)}</span></li>`).join('\n')}\n</ol>` : ''
  const reviewedHtml = p.reviewed ? `\n<p class="reviewed">${p.reviewed}</p>` : ''
  const answerHtml = p.answer ? `<div class="answer">\n      <p class="answer-label">${G.answer}</p>\n      ${p.answer}\n    </div>` : ''
  const read = p.type === 'article'
  const hub = enPath === '/insights/'
  const og = ogImage(enPath)
  const hasPair = AR_SET.has(enPath)
  const lp = (h) => (ar && AR_SET.has(h) ? '/ar' + h : h)
  const toggleHref = hasPair ? (ar ? enPath : '/ar' + enPath) : ar ? '/' : '/ar/'
  const toggle = `<a class="lang-toggle" href="${toggleHref}" hreflang="${ar ? 'en' : 'ar'}">${ar ? 'English' : 'عربي'}</a>`
  const url = SITE + p.path
  const title = `${p.title} | RAL Technologies`
  const nav = NAV.map(([href, label]) => `<a href="${lp(href)}"${enPath.startsWith(href) ? ' aria-current="page"' : ''}>${ar ? NAV_AR[label] : label}</a>`).join('') + toggle
  const org = { '@type': 'Organization', name: 'RAL Technologies', url: SITE + '/' }
  const main = p.type === 'article'
    ? { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.description, image: og, inLanguage: lang, datePublished: p.published, dateModified: p.updated, mainEntityOfPage: url, author: org, publisher: { ...org, logo: { '@type': 'ImageObject', url: SITE + '/android-chrome-512x512.png' } } }
    : { '@context': 'https://schema.org', '@type': 'WebPage', name: p.title, description: p.description, url, inLanguage: lang, ...(p.updated ? { dateModified: p.updated } : {}), isPartOf: { '@type': 'WebSite', name: 'RAL Technologies', url: SITE + '/' } }
  const lds = [main]
  if (enPath !== '/') lds.push(breadcrumbs(enPath, ar, p.title))
  if (faq.length) lds.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: strip(f.q), acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })) })
  const byline = p.type !== 'article' ? '' : ar
    ? `<p class="byline">بقلم فريق RAL Technologies · نُشر في <time datetime="${p.published}" dir="ltr">${p.published}</time> · ${p.readMinutes} دقائق قراءة</p>`
    : `<p class="byline">By the RAL Technologies team · Published <time datetime="${p.published}">${p.published}</time> · ${p.readMinutes} min read</p>`
  return `<!doctype html>
<html lang="${lang}"${ar ? ' dir="rtl"' : ''}>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="theme-color" content="#0c0715" />
<meta name="google-adsense-account" content="ca-pub-7138183978612183" />
<script src="/ads-loader.js" defer></script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(p.description)}" />
<meta name="robots" content="index, follow" />
<link rel="canonical" href="${url}" />
<link rel="icon" type="image/x-icon" href="/favicon.ico" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />
<meta property="og:type" content="${p.type === 'article' ? 'article' : 'website'}" />
<meta property="og:site_name" content="RAL Technologies" />
<meta property="og:title" content="${esc(p.title)}" />
<meta property="og:description" content="${esc(p.description)}" />
<meta property="og:url" content="${url}" />
<meta property="og:image" content="${og}" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:locale" content="${ar ? 'ar_AR' : 'en_US'}" />${hasPair ? '\n' + alternates(enPath) : ''}
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:image" content="${og}" />
<meta name="twitter:title" content="${esc(p.title)}" />
<meta name="twitter:description" content="${esc(p.description)}" />
${ar ? '' : interPreload + '\n'}<link rel="stylesheet" href="/pages.css" />${ar ? '\n<link rel="preload" href="/fonts/plex-arabic-600.woff2" as="font" type="font/woff2" crossorigin />' : ''}
${lds.map((l) => `<script type="application/ld+json">${JSON.stringify(l).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>${read ? '\n<div class="read-progress" aria-hidden="true"></div>' : ''}
<header class="site-head">
  <div class="wrap head-row">
    <a class="brand" href="${lp('/')}" aria-label="${ar ? 'الصفحة الرئيسية لـ RAL Technologies' : 'RAL Technologies home'}">RAL<span>Technologies</span></a>
    <nav class="site-nav" aria-label="${ar ? 'القائمة الرئيسية' : 'Main'}">${nav}</nav>
  </div>
</header>
${read ? readMain(p, { enPath, ar, lang, lp, byline, answerHtml, prose: `${p.body}${p.more || ''}${faqHtml}${sourcesHtml}${reviewedHtml}` }) : `<main class="wrap${hub ? ' hub' : ''}">
  <article>
    <p class="eyebrow">${p.eyebrow}</p>
    <h1>${p.h1}</h1>
    ${p.lead ? `<p class="lead">${p.lead}</p>` : ''}
    ${byline}
    ${answerHtml}${hub ? featured(lang) : ''}
    <div class="prose">
${p.body}${p.more || ''}${faqHtml}${sourcesHtml}${reviewedHtml}
    </div>
  </article>
</main>`}
${footer(ar, lp)}
</body>
</html>
`
}

for (const p of pages) {
  const dir = path.join(dist, ...p.path.split('/').filter(Boolean))
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), template(p))
}
for (const p of arPages) {
  const dir = path.join(dist, ...p.path.split('/').filter(Boolean))
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), template(p, 'ar'))
}

// 3. Sitemap -------------------------------------------------------------------
const newest = pages.reduce((m, p) => (p.updated > m ? p.updated : m), '')
const urls = [{ loc: SITE + '/', lastmod: newest, pri: '1.0' }]
urls.push({ loc: SITE + '/ral-hr/', lastmod: newest, pri: '0.9' }, { loc: SITE + '/ral-hr/inquire/', lastmod: newest, pri: '0.5' })
urls.push({ loc: SITE + '/ar/', lastmod: newest, pri: '1.0' })
urls.push({ loc: SITE + '/ar/ral-hr/', lastmod: newest, pri: '0.9' }, { loc: SITE + '/ar/ral-hr/inquire/', lastmod: newest, pri: '0.5' })
for (const p of arPages) urls.push({ loc: SITE + p.path, lastmod: p.updated, pri: '0.7' })
for (const p of pages) urls.push({ loc: SITE + p.path, lastmod: p.updated, pri: (p.path === '/privacy/' || p.path === '/terms/') ? '0.3' : p.type === 'article' ? '0.7' : '0.8' })
fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls
    .map((u) => { const en = u.loc.slice(SITE.length).replace(/^\/ar\//, '/'); const alt = AR_SET.has(en) ? ['en', 'ar', 'x-default'].map((h) => `\n    <xhtml:link rel="alternate" hreflang="${h}" href="${SITE}${h === 'ar' ? '/ar' + en : en}" />`).join('') : ''; return `  <url>\n    <loc>${u.loc}</loc>${alt}\n    <lastmod>${u.lastmod}</lastmod>\n    <priority>${u.pri}</priority>\n  </url>` })
    .join('\n')}\n</urlset>\n`,
)
// 4. llms.txt + llms-full.txt (GEO: a plain map of the site for AI answer engines)
{
  const line = (p) => `- [${strip(p.title)}](${SITE}${p.path}): ${strip(p.description)}`
  const comp = pages.filter((p) => p.path.startsWith(COMPLIANCE_BASE))
  const arts = pages.filter((p) => p.type === 'article' && !p.path.startsWith(COMPLIANCE_BASE))
  const rest = pages.filter((p) => !comp.includes(p) && !arts.includes(p) && !['/privacy/', '/terms/'].includes(p.path))
  const intro = `# RAL Technologies

> RAL Technologies (legal name RAL SOFTWARE SERVICES) is a founder-led software company in the Kingdom of Bahrain. It builds custom software and AI automation for founders, SMEs and enterprise teams across the GCC, and makes RAL HR, an HR and payroll system built for Bahrain: WPS salary files, SIO contributions for Bahraini and non-Bahraini staff, end of service gratuity, LMRA work permit and Bahrainisation tracking, leave, attendance and an AI assistant, in Arabic and English.

Contact: info@raltech.dev, WhatsApp +973 3821 8181. Every page has an Arabic version under /ar/ (for example ${SITE}/ar/ral-hr/).
`
  const llms = `${intro}
## Products
- [RAL HR](${SITE}/ral-hr/): HR and payroll for Bahrain. WPS files, SIO, end of service, LMRA and document expiries, leave, attendance, payslips and Ask RAL, in Arabic and English. From BD 1 per employee a month.
- [Book a RAL HR demo](${SITE}/ral-hr/inquire/): ask for a walkthrough or a quote.

## Bahrain HR compliance
${comp.map(line).join('\n')}

## Company
${rest.map(line).join('\n')}

## Guides and articles
${arts.map(line).join('\n')}

## Optional
- [Privacy policy](${SITE}/privacy/)
- [Terms](${SITE}/terms/)
- [Full text of the guides](${SITE}/llms-full.txt)
`
  fs.writeFileSync(path.join(dist, 'llms.txt'), llms)
  const text = (h) => h.replace(/<h2[^>]*>/g, '\n## ').replace(/<h3[^>]*>/g, '\n### ').replace(/<li[^>]*>/g, '\n- ').replace(/<\/(p|h2|h3|tr)>/g, '\n').replace(/<\/t[dh]>/g, ' | ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim()
  const full = [...comp, ...arts].map((p0) => {
    const p = { ...p0, ...(extras[p0.path]?.en || {}) }
    const faq = (p.faq || []).map((f) => `\n### ${strip(f.q)}\n${strip(f.a)}`).join('\n')
    return `# ${strip(p.title)}\nURL: ${SITE}${p.path}\nUpdated: ${p.updated}\n\n${p.answer ? strip(p.answer) + '\n\n' : ''}${text(p.body)}${faq ? '\n\n## Frequently asked questions' + faq : ''}${p.sources ? '\n\nSources: ' + p.sources.map((x) => x[1]).join(', ') : ''}`
  })
  fs.writeFileSync(path.join(dist, 'llms-full.txt'), intro + '\n' + full.join('\n\n---\n\n') + '\n')
}
console.log(`prerender: EN homepage ${words(appHtml)} words + ${pages.length} pages; AR homepage ${words(arAppHtml)} words + ${arPages.length} pages + 404; ${urls.length} sitemap URLs`)
