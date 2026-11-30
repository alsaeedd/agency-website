// GEO extras merged into existing pages at build time (scripts/prerender.mjs,
// template()). Keyed by the English path; each entry may set, per language:
//   answer:  HTML for the "Quick answer" box shown under the H1 (2-3 sentences)
//   more:    HTML appended after the body (checklists, related links)
//   faq:     [{ q, a }] rendered as an FAQ section + FAQPage JSON-LD
//            (pages whose body already has an "Frequently asked questions" H2
//            get FAQPage JSON-LD parsed from the body automatically, so do not
//            set faq on those or the page gets two FAQ sections)
//   sources: [[label, url]] rendered as a Sources list
//   reviewed: e.g. 'Last reviewed: Nov 2026'
// Owner rule: never name or compare any other company or HR product.

// Compliance hub + topic pages live in content/compliance.mjs.
export const COMPLIANCE_BASE = '/bahrain-hr-compliance/'
const B = COMPLIANCE_BASE

// Quiet "Guides" group in the static-page footer: [path, English, Arabic].
export const GUIDE_LINKS = [
  [B, 'Bahrain HR compliance', 'الامتثال في الموارد البشرية'],
  [B + 'wps/', 'WPS salary files', 'نظام حماية الأجور'],
  [B + 'sio/', 'SIO contributions', 'اشتراكات التأمين الاجتماعي'],
  [B + 'end-of-service/', 'End of service', 'مكافأة نهاية الخدمة'],
  [B + 'lmra-bahrainisation/', 'LMRA and Bahrainisation', 'التصاريح والبحرنة'],
  ['/insights/choosing-an-hr-system-bahrain/', 'Choosing an HR system', 'اختيار نظام موارد بشرية'],
]

const REV_EN = 'Last reviewed: Nov 2026'
const REV_AR = 'آخر مراجعة: نوفمبر 2026'
const SRC = {
  wps: ['LMRA: Wage Protection System', 'https://www.lmra.gov.bh/en/page/show/633'],
  wpsSteps: ['LMRA: how employers register and pay through WPS', 'https://www.lmra.gov.bh/en/page/show/638'],
  labour: ['Labour Law for the Private Sector, Law No. 36 of 2012', 'https://www.lloc.gov.bh/FullEn/K3612.docx'],
  sioEos: ['SIO: end of service benefits for non-Bahraini workers', 'https://www.sio.gov.bh/en/end-of-service-benefits'],
  sioLaw: ['Law No. 14 of 2022 amending the Social Insurance Law', 'https://www.lloc.gov.bh/FullEn/K1422.docx'],
}
const SRC_AR = {
  wps: ['هيئة تنظيم سوق العمل: نظام حماية الأجور', SRC.wps[1]],
  wpsSteps: ['هيئة تنظيم سوق العمل: التسجيل والدفع عبر نظام حماية الأجور', SRC.wpsSteps[1]],
  labour: ['قانون العمل في القطاع الأهلي، القانون رقم 36 لسنة 2012', SRC.labour[1]],
  sioEos: ['الهيئة العامة للتأمين الاجتماعي: مكافأة نهاية الخدمة لغير البحرينيين', SRC.sioEos[1]],
  sioLaw: ['القانون رقم 14 لسنة 2022 بتعديل قانون التأمين الاجتماعي', SRC.sioLaw[1]],
}

const rel = (ar, links) => ar
  ? `\n<h2>أدلة ذات صلة</h2>\n<ul>\n${links.map(([h, en, a]) => `  <li><a href="/ar${h}">${a}</a></li>`).join('\n')}\n</ul>`
  : `\n<h2>Related guides</h2>\n<ul>\n${links.map(([h, en]) => `  <li><a href="${h}">${en}</a></li>`).join('\n')}\n</ul>`
const L = {
  hub: [B, 'Bahrain HR compliance guide 2026', 'دليل الامتثال في الموارد البشرية بالبحرين 2026'],
  wps: [B + 'wps/', 'WPS in Bahrain explained: salary files, banks and deadlines', 'شرح نظام حماية الأجور: الملفات والبنوك والمواعيد'],
  sio: [B + 'sio/', 'SIO contribution rates for 2026', 'نسب اشتراكات التأمين الاجتماعي 2026'],
  eos: [B + 'end-of-service/', 'How to calculate end of service in Bahrain, with a worked example', 'كيف تحسب مكافأة نهاية الخدمة في البحرين مع مثال محلول'],
  lmra: [B + 'lmra-bahrainisation/', 'LMRA permit fees and Bahrainisation tracking', 'رسوم التصاريح ومتابعة البحرنة'],
  choose: ['/insights/choosing-an-hr-system-bahrain/', 'How to choose an HR system in Bahrain (2026)', 'كيف تختار نظام موارد بشرية في البحرين (2026)'],
  ralhr: ['/ral-hr/', 'RAL HR: HR and payroll built for Bahrain', 'RAL HR: نظام موارد بشرية ورواتب مصمم للبحرين'],
}

export const extras = {
  '/insights/choosing-an-hr-system-bahrain/': {
    en: {
      answer: '<p>Choose an HR system in Bahrain by checking, in order: does it produce a correct WPS salary file for your bank, calculate SIO contributions for both Bahraini and non-Bahraini staff, work out end of service from your actual records, and warn you before LMRA permits and documents expire? After that, look at Bahrainisation tracking, a real Arabic interface, payroll and leave. <a href="/ral-hr/">RAL HR</a> was built around exactly this list.</p>',
      more: `
<h2>What is the 2026 checklist for a Bahrain HR system?</h2>
<p>Take this list into every demo and ask to see each item working with your own data:</p>
<ul>
  <li><strong>WPS:</strong> produces the LMRA salary file and checks CPRs, accounts and totals before upload. See <a href="${B}wps/">how WPS works</a>.</li>
  <li><strong>SIO 2026 rates:</strong> employer pension at 15% for Bahraini staff, rising each year to 17% in 2028, and rates kept in one place so a change does not mean editing every employee. See <a href="${B}sio/">SIO contributions</a>.</li>
  <li><strong>End of service since March 2024:</strong> the monthly 4.2% or 8.4% SIO contribution for non-Bahraini workers, and the employer portion for service before March 2024. See <a href="${B}end-of-service/">the worked example</a>.</li>
  <li><strong>LMRA and Bahrainisation:</strong> permit, CPR and passport expiry alerts, and a live Bahrainisation figure. See <a href="${B}lmra-bahrainisation/">permits and Bahrainisation</a>.</li>
  <li><strong>Arabic that staff actually use:</strong> right-to-left screens and payslips, not a translated menu.</li>
  <li><strong>Data and hosting:</strong> roles, a full change log, backups, and a clear answer on where data is stored.</li>
  <li><strong>Migration:</strong> a plan to move employee records and opening balances from spreadsheets.</li>
</ul>
<h2>How does RAL HR cover this checklist?</h2>
<p><a href="/ral-hr/">RAL HR</a> is built in Bahrain around these items: the LMRA salary file, SIO and end of service worked out every month, Bahrainisation reporting and expiry alerts, in Arabic and English. <a href="/ral-hr/inquire/">Book a demo</a> or <a href="https://wa.me/97338218181" rel="noopener">message us on WhatsApp</a>.</p>${rel(false, [L.hub, L.wps, L.sio])}`,
      faq: [
        { q: 'What is the most important feature of an HR system in Bahrain?', a: 'A correct WPS salary file and correct SIO contributions, because both are checked by government systems every month. Everything else is easier to fix later.' },
        { q: 'Should an HR system in Bahrain support Arabic?', a: 'Yes, properly: right-to-left screens, Arabic payslips and reports, so staff and managers can use it without translation.' },
        { q: 'How long does it take to move to a new HR system?', a: 'For a small company, usually a few weeks: clean the employee data, import it with opening balances, run one payroll in parallel, then switch.' },
      ],
    },
    ar: {
      answer: '<p>عند اختيار نظام موارد بشرية في البحرين، تحقّق بالترتيب: هل يُصدر ملف رواتب صحيحًا لنظام حماية الأجور يقبله بنكك، ويحسب اشتراكات التأمين الاجتماعي للموظفين البحرينيين وغير البحرينيين، ويحسب مكافأة نهاية الخدمة من سجلاتك الفعلية، وينبّهك قبل انتهاء تصاريح العمل والمستندات؟ بعد ذلك انظر إلى متابعة نسب البحرنة، والواجهة العربية الحقيقية، والرواتب والإجازات. صُمّم <a href="/ar/ral-hr/">RAL HR</a> حول هذه القائمة تحديدًا.</p>',
      more: `
<h2>ما قائمة التحقق لعام 2026 لنظام موارد بشرية في البحرين؟</h2>
<p>خذ هذه القائمة إلى كل عرض توضيحي واطلب رؤية كل بند يعمل ببياناتك:</p>
<ul>
  <li><strong>حماية الأجور:</strong> يُصدر ملف رواتب الهيئة ويدقق الأرقام الشخصية والحسابات والمجاميع قبل الرفع. راجع <a href="/ar${B}wps/">كيف يعمل نظام حماية الأجور</a>.</li>
  <li><strong>نسب التأمين الاجتماعي 2026:</strong> تقاعد صاحب العمل 15% للبحرينيين ترتفع سنويًا حتى 17% في 2028، مع حفظ النسب في مكان واحد. راجع <a href="/ar${B}sio/">اشتراكات التأمين الاجتماعي</a>.</li>
  <li><strong>نهاية الخدمة منذ مارس 2024:</strong> اشتراك الهيئة الشهري 4.2% أو 8.4% لغير البحرينيين، وحصة صاحب العمل عن الخدمة قبل مارس 2024. راجع <a href="/ar${B}end-of-service/">المثال المحلول</a>.</li>
  <li><strong>التصاريح والبحرنة:</strong> تنبيهات انتهاء التصاريح والبطاقات السكانية وجوازات السفر، ونسبة بحرنة محدثة. راجع <a href="/ar${B}lmra-bahrainisation/">التصاريح والبحرنة</a>.</li>
  <li><strong>عربية يستخدمها الموظفون فعلًا:</strong> شاشات وقسائم رواتب من اليمين إلى اليسار، لا قائمة مترجمة فقط.</li>
  <li><strong>البيانات والاستضافة:</strong> صلاحيات وسجل كامل للتغييرات ونسخ احتياطية وإجابة واضحة عن مكان حفظ البيانات.</li>
  <li><strong>الانتقال:</strong> خطة لنقل ملفات الموظفين والأرصدة الافتتاحية من جداول البيانات.</li>
</ul>
<h2>كيف يغطي RAL HR هذه القائمة؟</h2>
<p>بُني <a href="/ar/ral-hr/">RAL HR</a> في البحرين حول هذه البنود: ملف رواتب الهيئة، وحساب التأمين الاجتماعي ونهاية الخدمة كل شهر، وتقارير البحرنة وتنبيهات الانتهاء، بالعربية والإنجليزية. <a href="/ar/ral-hr/inquire/">احجز عرضًا توضيحيًا</a> أو <a href="https://wa.me/97338218181" rel="noopener">راسلنا على WhatsApp</a>.</p>${rel(true, [L.hub, L.wps, L.sio])}`,
      faq: [
        { q: 'ما أهم ميزة في نظام الموارد البشرية بالبحرين؟', a: 'ملف رواتب صحيح لنظام حماية الأجور واشتراكات تأمين اجتماعي صحيحة، لأن الجهات الحكومية تتحقق منهما كل شهر. أما الباقي فإصلاحه لاحقًا أسهل.' },
        { q: 'هل يجب أن يدعم نظام الموارد البشرية في البحرين اللغة العربية؟', a: 'نعم، دعمًا حقيقيًا: شاشات من اليمين إلى اليسار وقسائم رواتب وتقارير بالعربية، حتى يستخدمه الموظفون والمديرون دون ترجمة.' },
        { q: 'كم يستغرق الانتقال إلى نظام موارد بشرية جديد؟', a: 'للشركة الصغيرة عادة بضعة أسابيع: تنظيف بيانات الموظفين، واستيرادها مع الأرصدة الافتتاحية، وتشغيل دورة رواتب واحدة بالتوازي، ثم الانتقال.' },
      ],
    },
  },
  '/insights/wps-payroll-bahrain-guide/': {
    en: {
      answer: '<p>WPS is the LMRA Wage Protection System: every private employer in Bahrain pays wages through a CBB-licensed bank or payment provider registered with the LMRA, and uploads a monthly payroll file in the LMRA system so each worker\'s pay can be matched. For an SME the job is simple but strict: correct CPRs and accounts, totals that match, and the file approved on time. Not complying can block LMRA services.</p>',
      more: rel(false, [L.wps, L.hub, L.choose]),
      faq: [
        { q: 'Does WPS apply to small businesses in Bahrain?', a: 'Yes. The LMRA states that the upgraded WPS covers all private sector employers.' },
        { q: 'What are the steps to start using WPS?', a: 'Appoint a Wage Responsible Person, register the salary account with a CBB-licensed bank or provider registered with the LMRA, upload the payroll file in the LMRA Expat Management System each month, and approve the payment at the bank.' },
        { q: 'Why do WPS salary files get rejected?', a: 'Mostly small data errors: a wrong CPR, a closed or mistyped account, or file totals that do not match the payment requested from the bank.' },
      ],
      sources: [SRC.wps, SRC.wpsSteps],
      reviewed: REV_EN,
    },
    ar: {
      answer: '<p>نظام حماية الأجور هو نظام هيئة تنظيم سوق العمل: يدفع كل صاحب عمل في القطاع الخاص بالبحرين الأجور عبر بنك أو مزوّد دفع مرخّص من مصرف البحرين المركزي ومسجّل لدى الهيئة، ويرفع ملف رواتب شهريًا في نظام الهيئة لتُطابَق أجرة كل عامل. والمهمة للمنشآت الصغيرة والمتوسطة بسيطة لكنها صارمة: أرقام شخصية وحسابات صحيحة، ومجاميع متطابقة، واعتماد الملف في موعده. وقد يؤدي عدم الالتزام إلى إيقاف خدمات الهيئة.</p>',
      more: rel(true, [L.wps, L.hub, L.choose]),
      faq: [
        { q: 'هل ينطبق نظام حماية الأجور على الشركات الصغيرة في البحرين؟', a: 'نعم. تذكر هيئة تنظيم سوق العمل أن النظام المطوّر يشمل جميع أصحاب العمل في القطاع الخاص.' },
        { q: 'ما خطوات البدء في نظام حماية الأجور؟', a: 'تعيين مسؤول عن الأجور، وتسجيل حساب الرواتب لدى بنك أو مزوّد مرخّص ومسجّل لدى الهيئة، ورفع ملف الرواتب في نظام إدارة الوافدين كل شهر، واعتماد الدفع في البنك.' },
        { q: 'لماذا تُرفض ملفات رواتب حماية الأجور؟', a: 'غالبًا لأخطاء صغيرة في البيانات: رقم شخصي خاطئ، أو حساب مغلق أو مكتوب خطأ، أو مجاميع في الملف لا تطابق المبلغ المطلوب من البنك.' },
      ],
      sources: [SRC_AR.wps, SRC_AR.wpsSteps],
      reviewed: REV_AR,
    },
  },
  '/insights/end-of-service-gratuity-bahrain/': {
    en: {
      answer: '<p>To calculate end of service in Bahrain, take the last basic wage plus social allowance, multiply by half a month for each of the first three years of service and by one month for each year after that, and count part years pro rata (Labour Law Article 116). For non-Bahraini workers, service from 1 March 2024 is funded by monthly employer contributions to the SIO (4.2%, then 8.4% after three years), and the SIO pays that part at exit. See the <a href="' + B + 'end-of-service/">2026 worked example</a>.</p>',
      more: rel(false, [L.eos, L.sio, L.hub]),
      sources: [SRC.labour, SRC.sioEos],
      reviewed: REV_EN,
    },
    ar: {
      answer: '<p>لحساب مكافأة نهاية الخدمة في البحرين، خذ آخر أجر أساسي مضافًا إليه العلاوة الاجتماعية، واضربه في نصف شهر عن كل سنة من السنوات الثلاث الأولى وفي شهر عن كل سنة بعدها، واحسب كسور السنة بالتناسب (المادة 116 من قانون العمل). وللعمال غير البحرينيين، تُموَّل الخدمة منذ 1 مارس 2024 باشتراكات شهرية يدفعها صاحب العمل للهيئة العامة للتأمين الاجتماعي (4.2% ثم 8.4% بعد ثلاث سنوات)، وتصرف الهيئة هذا الجزء عند المغادرة. راجع <a href="/ar' + B + 'end-of-service/">المثال المحلول لعام 2026</a>.</p>',
      more: rel(true, [L.eos, L.sio, L.hub]),
      sources: [SRC_AR.labour, SRC_AR.sioEos],
      reviewed: REV_AR,
    },
  },
  '/insights/sio-contributions-explained/': {
    en: { more: rel(false, [L.sio, L.eos, L.hub]) },
    ar: { more: rel(true, [L.sio, L.eos, L.hub]) },
  },
  '/insights/lmra-work-permit-lifecycle/': {
    en: { more: rel(false, [L.lmra, L.wps, L.hub]) },
    ar: { more: rel(true, [L.lmra, L.wps, L.hub]) },
  },
  '/insights/payroll-month-end-checklist/': {
    en: { more: rel(false, [L.hub, L.wps, L.sio]) },
    ar: { more: rel(true, [L.hub, L.wps, L.sio]) },
  },
}
