// GEO extras merged into existing pages at build time (scripts/prerender.mjs,
// template()). Keyed by the English path; each entry may set, per language:
//   answer:  HTML for the "Quick answer" box shown under the H1 (2-3 sentences)
//   faq:     [{ q, a }] rendered as an FAQ section + FAQPage JSON-LD
//            (pages whose body already has an "Frequently asked questions" H2
//            get FAQPage JSON-LD parsed from the body automatically)
//   sources: [[label, url]] rendered as a Sources list
//   reviewed: e.g. 'Last reviewed: Nov 2026'
// Owner rule: never name or compare any other company or HR product.

// Compliance hub lives here (pages to be added in content/compliance.mjs).
export const COMPLIANCE_BASE = '/bahrain-hr-compliance/'

// Quiet "Guides" group in the static-page footer: [path, English, Arabic].
export const GUIDE_LINKS = [
  ['/insights/wps-payroll-bahrain-guide/', 'WPS payroll guide', 'دليل نظام حماية الأجور'],
  ['/insights/sio-contributions-explained/', 'SIO contributions', 'اشتراكات التأمين الاجتماعي'],
  ['/insights/end-of-service-gratuity-bahrain/', 'End of service', 'مكافأة نهاية الخدمة'],
  ['/insights/lmra-work-permit-lifecycle/', 'LMRA work permits', 'تصاريح عمل هيئة تنظيم سوق العمل'],
  ['/insights/choosing-an-hr-system-bahrain/', 'Choosing an HR system', 'اختيار نظام موارد بشرية'],
]

export const extras = {
  '/insights/choosing-an-hr-system-bahrain/': {
    en: {
      answer: '<p>Choose an HR system in Bahrain by checking, in order: does it produce a correct WPS salary file for your bank, calculate SIO contributions for both Bahraini and non-Bahraini staff, work out end of service from your actual records, and warn you before LMRA permits and documents expire? After that, look at Bahrainisation tracking, a real Arabic interface, payroll and leave. <a href="/ral-hr/">RAL HR</a> was built around exactly this list.</p>',
    },
    ar: {
      answer: '<p>عند اختيار نظام موارد بشرية في البحرين، تحقّق بالترتيب: هل يُصدر ملف رواتب صحيحًا لنظام حماية الأجور يقبله بنكك، ويحسب اشتراكات التأمين الاجتماعي للموظفين البحرينيين وغير البحرينيين، ويحسب مكافأة نهاية الخدمة من سجلاتك الفعلية، وينبّهك قبل انتهاء تصاريح العمل والمستندات؟ بعد ذلك انظر إلى متابعة نسب البحرنة، والواجهة العربية الحقيقية، والرواتب والإجازات. صُمّم <a href="/ar/ral-hr/">RAL HR</a> حول هذه القائمة تحديدًا.</p>',
    },
  },
}
