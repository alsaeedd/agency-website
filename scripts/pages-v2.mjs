// v2 helpers for the static pages (prerender.mjs): shared footer markup (styles
// in src/components/Footer.css), cover art and card art from the REAL RAL HR
// screens in public/shots (never invented UI), Arabic strings for the 404.

const HR_RX = /wps|sio|-hr|hr-|payroll|end-of-service|lmra|leave|overtime|gratuity|holiday|labour|employment|bahrainisation|document-expiry|bahrain-hr-compliance/
const SHOT_RX = [
  [/wps/, 'hr-wps'], [/sio|social-insurance/, 'hr-sio'], [/end-of-service|gratuity/, 'hr-eosb'],
  [/lmra|bahrainisation/, 'hr-bahrainisation'], [/payslip/, 'hr-payslip'], [/leave|holiday/, 'hr-leave'],
  [/document-expiry|onboarding/, 'hr-people'], [/payroll|overtime|month-end/, 'hr-payroll-run'],
]
const CAP = {
  'hr-wps': ['WPS salary file', 'ملف نظام حماية الأجور'], 'hr-sio': ['Social insurance register', 'سجل التأمين الاجتماعي'],
  'hr-eosb': ['End of service liability', 'التزامات نهاية الخدمة'], 'hr-bahrainisation': ['Bahrainisation', 'البحرنة'],
  'hr-payslip': ['Payslip', 'قسيمة الراتب'], 'hr-leave': ['Leave overview', 'نظرة على الإجازات'], 'hr-people': ['People', 'الموظفون'],
  'hr-payroll-run': ['Payroll run', 'مسيرة الرواتب'], 'hr-dashboard': ['Dashboard', 'لوحة التحكم'], 'hr-ar-dashboard': ['Dashboard in Arabic', 'لوحة التحكم بالعربية'],
}
const enOf = (p) => p.replace(/^\/ar(?=\/)/, '')
export function shotFor(path, lang) {
  const e = enOf(path)
  for (const [rx, s] of SHOT_RX) if (rx.test(e)) return s
  return HR_RX.test(e) ? (lang === 'ar' ? 'hr-ar-dashboard' : 'hr-dashboard') : ''
}
const pic = (s, sizes, alt, extra = '') =>
  `<picture><source type="image/avif" srcset="/shots/${s}-1024.avif 1024w, /shots/${s}-2048.avif 2048w" sizes="${sizes}"><img src="/shots/${s}-1024.webp" srcset="/shots/${s}-1024.webp 1024w, /shots/${s}-2048.webp 2048w" sizes="${sizes}" width="2048" height="1280" alt="${alt}" decoding="async"${extra}></picture>`

// Article cover: a real RAL HR screen for HR topics, an abstract still life otherwise.
export function coverArt(enPath, lang) {
  const s = shotFor(enPath, lang)
  if (!s) return `<div class="art-fig art-fig--abs" aria-hidden="true"><i></i><b></b></div>`
  const ar = lang === 'ar', cap = CAP[s][ar ? 1 : 0]
  return `<figure class="art-fig"><div class="art-fig-frame"><span class="art-fig-bar" aria-hidden="true"><i></i><i></i><i></i><b dir="ltr">hr.raltech.dev</b></span>${pic(s, '(min-width: 1120px) 460px, 92vw', (ar ? 'شاشة من RAL HR: ' : 'A screen from RAL HR: ') + cap)}</div><figcaption>${ar ? 'من داخل RAL HR' : 'Inside RAL HR'}<span>${cap}</span></figcaption></figure>`
}
// Non-HR card covers: one editorial word for the topic (typographic, no stock art).
const TOPIC = [
  [/website/, ['Websites', 'المواقع']], [/spreadsheet/, ['Spreadsheets', 'الجداول']], [/vendor/, ['Vendors', 'الموردون']],
  [/workflows-with-ai/, ['Guardrails', 'الضوابط']], [/automation/, ['Automation', 'الأتمتة']], [/game|hex/, ['Hexagons', 'السداسيات']],
]
const topicWord = (path, lang) => { const e = enOf(path); const t = TOPIC.find(([rx]) => rx.test(e)); return t ? t[1][lang === 'ar' ? 1 : 0] : (lang === 'ar' ? 'ملاحظات' : 'Notes') }
const thumb = (path, lang) => {
  const s = shotFor(path, lang)
  return s ? `<span class="card-art">${pic(s, '(min-width: 900px) 380px, 92vw', '', ' loading="lazy"')}</span>` : `<span class="card-art card-art--abs" aria-hidden="true"><i></i><em>${topicWord(path, lang)}</em></span>`
}
export const relArt = thumb
// Hub: give every card in a .cards list its cover thumbnail.
export const cardArt = (html, lang) => html.replace(/(<ul class="cards[^"]*">)([\s\S]*?)<\/ul>/g, (m, open, inner) =>
  open + inner.replace(/<li>([\s\S]*?)<\/li>/g, (mm, c) => `<li>${thumb((c.match(/href="([^"]+)"/) || [])[1] || '', lang)}${c}</li>`) + '</ul>')

const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const SOCIAL = [
  ['https://instagram.com/raltechh', 'Instagram', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" stroke="none"/></svg>'],
  ['https://www.tiktok.com/@raltechh', 'TikTok', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.32 5.56a5.13 5.13 0 0 1-3.78-4.25V1H12.4v13.13a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.31 0 .61.05.89.13V8.07a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 19.97a6.34 6.34 0 0 0 10.86-4.43V8.5a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-2.11-1.06z"/></svg>'],
  ['https://www.linkedin.com/company/raltechh/', 'LinkedIn', '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>'],
]
const FT = {
  en: { kicker: 'Engineered in Bahrain', h: 'Got something to build?', hs: 'Tell us about it.', sub: "Tell us what you're working on. We'll pick it up on WhatsApp.", waCta: 'Message us on WhatsApp', blurb: 'A small, founder-led team in Bahrain building production-grade software for GCC founders, SMBs and enterprise teams.', legal: 'RAL SOFTWARE SERVICES, Kingdom of Bahrain', pages: 'Pages', home: 'Home', ll: 'LetterLock case study', privacy: 'Privacy', terms: 'Terms', touch: 'Get in touch', wa: 'WhatsApp', play: 'Play LetterLock', social: 'RAL Technologies on social media', rights: 'All rights reserved.' },
  ar: { kicker: 'صُمم وطُوّر في البحرين', h: 'لديك شيء تريد بناءه؟', hs: 'أخبرنا عنه.', sub: 'أخبرنا بما تعمل عليه، وسنكمل الحديث على واتساب.', waCta: 'راسلنا على واتساب', blurb: 'فريق صغير بقيادة مؤسسيه في البحرين، يبني برمجيات جاهزة للإنتاج لمؤسسي الخليج والشركات الصغيرة والمتوسطة وفرق المؤسسات الكبرى.', legal: 'RAL SOFTWARE SERVICES، مملكة البحرين', pages: 'الصفحات', home: 'الرئيسية', ll: 'دراسة حالة LetterLock', privacy: 'الخصوصية', terms: 'الشروط', touch: 'تواصل معنا', wa: 'واتساب', play: 'العب LetterLock', social: 'RAL Technologies على وسائل التواصل', rights: 'جميع الحقوق محفوظة.' },
}
export function footerV2(ar, lp, { NAV, NAV_AR, GUIDE_LINKS, guides }) {
  const L = FT[ar ? 'ar' : 'en']
  return `<footer class="fx">
  <div class="fx-in">
    <div class="fx-call">
      <p class="fx-kicker"><span class="fx-dot" aria-hidden="true"></span>${L.kicker}</p>
      <p class="fx-h">${L.h} <span class="fx-serif">${L.hs}</span></p>
      <p class="fx-sub">${L.sub}</p>
      <div class="fx-ctas"><a class="fx-btn" href="https://wa.me/97338218181" target="_blank" rel="noopener noreferrer"><span>${L.waCta}</span><i>${ARROW}</i></a><a class="fx-mail" href="mailto:info@raltech.dev">info@raltech.dev</a></div>
    </div>
    <p class="fx-word" aria-hidden="true">RAL</p>
  </div>
  <div class="fx-ground">
    <div class="fx-grid" aria-hidden="true"></div>
    <div class="fx-in fx-cols">
      <div class="fx-brand"><a href="${lp('/')}" class="fx-logo" aria-label="RAL Technologies"><img src="/assets/opt/logo-main-160.webp" width="36" height="36" alt="" loading="lazy" decoding="async"><span>RAL Technologies</span></a><p>${L.blurb}</p><p class="fx-legal">${L.legal}</p></div>
      <nav class="fx-col" aria-label="${L.pages}"><p class="fx-label">${L.pages}</p><a href="${lp('/')}">${L.home}</a>${NAV.map(([h, l]) => `<a href="${lp(h)}">${ar ? NAV_AR[l] : l}</a>`).join('')}<a href="${lp('/ral-hr/')}">RAL HR</a><a href="${lp('/work/letterlock/')}">${L.ll}</a></nav>
      <nav class="fx-col" aria-label="${guides}"><p class="fx-label">${guides}</p>${GUIDE_LINKS.map(([h, en, a]) => `<a href="${lp(h)}">${ar ? a : en}</a>`).join('')}</nav>
      <div class="fx-col"><p class="fx-label">${L.touch}</p><a href="mailto:info@raltech.dev">info@raltech.dev</a><a href="https://wa.me/97338218181">${L.wa} <bdi dir="ltr">+973 3821 8181</bdi></a><a href="https://letterlock.raltech.dev/">${L.play}</a><div class="fx-social" role="group" aria-label="${L.social}">${SOCIAL.map(([h, n, svg]) => `<a href="${h}" target="_blank" rel="noopener noreferrer" aria-label="${n}">${svg}</a>`).join('')}</div></div>
    </div>
    <div class="fx-in fx-bar"><span>© 2026 RAL Technologies. ${L.rights}</span><span class="fx-legal-links"><a href="${lp('/privacy/')}">${L.privacy}</a><a href="${lp('/terms/')}">${L.terms}</a></span></div>
  </div>
</footer>`
}

// dist/ar/404.html is built from public/404.html with these swaps.
export const NF_AR = [
  ['That page does not exist.', 'هذه الصفحة غير موجودة.'],
  ['The link may be old, or the page has moved. Here is where most people head next.', 'ربما الرابط قديم أو نُقلت الصفحة. هذه أكثر الوجهات زيارة.'],
  ['Back to raltech.dev', 'العودة إلى الرئيسية'],
  ['RAL Technologies home', 'الصفحة الرئيسية لـ RAL Technologies'],
  ['href="/"', 'href="/ar/"'], ['href="/ral-hr/"', 'href="/ar/ral-hr/"'], ['href="/insights/"', 'href="/ar/insights/"'], ['href="/bahrain-hr-compliance/"', 'href="/ar/bahrain-hr-compliance/"'],
  ['HR and payroll, built for Bahrain', 'الموارد البشرية والرواتب، مصممة للبحرين'],
  ['>Insights<', '>مقالات<'], ['Guides and articles from the team', 'أدلة ومقالات من فريقنا'],
  ['Bahrain HR guides', 'أدلة الموارد البشرية في البحرين'], ['WPS, SIO, end of service and LMRA', 'حماية الأجور والتأمين الاجتماعي ونهاية الخدمة والتصاريح'],
  ['Or tell us what you were looking for.', 'أو أخبرنا عمّا كنت تبحث عنه.'], ['Message us on WhatsApp', 'راسلنا على واتساب'], ['Error 404', 'خطأ 404'],
]
