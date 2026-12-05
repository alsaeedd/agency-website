// v2 home: every string for the sections below the hero, EN + AR side by
// side so the two never drift. Source: docs/redesign/v2/BRAND-CONTENT.md
// (copy deck). Real content only: every site is live, every screen is the
// real product, every number is one the owner confirmed.
import type { Lang } from "../../i18n";

type L2 = Record<Lang, string>;

/** Real client sites. Shots come from public/shots/manifest.json. No url = shown, never linked. */
export interface Site {
  key: string;
  name: L2;
  url?: string;
  host?: string;
  desk: string;
  mob: string;
  tag: L2;
  line: L2;
  caseStudy?: string;
}

export const SITES: Site[] = [
  {
    key: "letterlock",
    name: { en: "Letterlock", ar: "Letterlock" },
    url: "https://letterlock.raltech.dev",
    host: "letterlock.raltech.dev",
    desk: "letterlock-desktop-hero",
    mob: "letterlock-mobile-hero",
    caseStudy: "/work/letterlock/",
    tag: { en: "Our own game · Web app", ar: "لعبتنا الخاصة · تطبيق ويب" },
    line: {
      en: "A trivia board game for two teams. 40,000+ questions in English and Arabic.",
      ar: "لعبة أسئلة على لوحة لفريقين. أكثر من 40,000 سؤال بالعربية والإنجليزية.",
    },
  },
  {
    key: "palmandplate",
    name: { en: "Palm & Plate", ar: "Palm & Plate" },
    url: "https://www.palmandplate.com",
    host: "palmandplate.com",
    desk: "palmandplate-desktop-hero",
    mob: "palmandplate-mobile-hero",
    tag: { en: "Hospitality · Membership", ar: "ضيافة · عضويات" },
    line: {
      en: "Tiered memberships, event booking and a member portal. Members use it every week.",
      ar: "عضويات متدرجة وحجز للفعاليات وبوابة للأعضاء. يستخدمها الأعضاء كل أسبوع.",
    },
  },
  {
    key: "knightsgate",
    name: { en: "Knights Gate Advisers", ar: "Knights Gate Advisers" },
    url: "https://www.kgadvisers.com",
    host: "kgadvisers.com",
    desk: "knightsgate-desktop-hero",
    mob: "knightsgate-mobile-hero",
    tag: { en: "Advisory · Website", ar: "استشارات · موقع إلكتروني" },
    line: {
      en: "A calm, editorial site for a Bahrain advisory firm. Fast and indexable from day one.",
      ar: "موقع هادئ بطابع تحريري لشركة استشارات بحرينية. سريع وقابل للفهرسة من اليوم الأول.",
    },
  },
  {
    key: "lastone",
    name: { en: "Last 1", ar: "Last 1" },
    url: "https://lastoneco.com",
    host: "lastoneco.com",
    desk: "lastone-desktop-hero",
    mob: "lastone-mobile-hero",
    tag: { en: "Safety tech · Product site", ar: "تقنية سلامة · موقع منتج" },
    line: {
      en: "The site for a bus safety system built in Bahrain that counts every entry and exit.",
      ar: "موقع نظام سلامة للحافلات طُوّر في البحرين، يحصي كل صعود ونزول.",
    },
  },
  {
    key: "custompc",
    name: { en: "CustomPC Bahrain", ar: "CustomPC Bahrain" },
    url: "https://www.custompcbh.com",
    host: "custompcbh.com",
    desk: "custompc-desktop-hero",
    mob: "custompc-mobile-hero",
    tag: { en: "Retail · 3D website", ar: "تجزئة · موقع ثلاثي الأبعاد" },
    line: {
      en: "Custom PC builds, with a 3D model of the case right on the home page.",
      ar: "تجميعات حواسيب مخصصة، مع نموذج ثلاثي الأبعاد للصندوق في الصفحة الرئيسية.",
    },
  },
  {
    key: "kaakbsemsom",
    name: { en: "Kaak Bsemsom", ar: "كعك بسمسم" },
    url: "https://www.kaakbsemsom.com",
    host: "kaakbsemsom.com",
    desk: "kaakbsemsom-desktop-hero",
    mob: "kaakbsemsom-mobile-hero",
    tag: { en: "Food · Bilingual site", ar: "مطاعم · موقع بلغتين" },
    line: {
      en: "Fresh kaak from Lebanon, with the full menu online in Arabic and English.",
      ar: "كعك طازج من لبنان، والقائمة كاملة على الإنترنت بالعربية والإنجليزية.",
    },
  },
  {
    key: "yellowsports",
    name: { en: "Yellow Sports", ar: "Yellow Sports" },
    url: "https://www.yellowsportsbh.com",
    host: "yellowsportsbh.com",
    desk: "yellowsports-desktop-hero",
    mob: "yellowsports-mobile-hero",
    tag: { en: "Retail · Online store", ar: "تجزئة · متجر إلكتروني" },
    line: {
      en: "A sports store in Bahrain, with its products online and orders on WhatsApp.",
      ar: "متجر رياضي في البحرين، منتجاته على الإنترنت والطلب عبر واتساب.",
    },
  },
  {
    key: "earningsync",
    name: { en: "EarningSync", ar: "EarningSync" },
    url: "https://earningsync.com",
    host: "earningsync.com",
    desk: "earningsync-desktop-hero",
    mob: "earningsync-mobile-hero",
    tag: { en: "Fintech · Website", ar: "تقنية مالية · موقع إلكتروني" },
    line: {
      en: "The site for a copy trading platform, with a calculator built in.",
      ar: "موقع منصة لنسخ التداول، مع حاسبة مدمجة.",
    },
  },
  {
    key: "aljawhara",
    name: { en: "Aljohara", ar: "الجوهرة" },
    desk: "aljawhara-desktop-hero",
    mob: "aljawhara-mobile-hero",
    tag: { en: "Operations · Web app", ar: "عمليات · تطبيق ويب" },
    line: {
      en: "An operations platform, Arabic first, with sign-in by phone number.",
      ar: "منصة عمليات بالعربية أولًا، مع تسجيل الدخول برقم الهاتف.",
    },
  },
];

export type ArtKind = "web" | "apps" | "auto" | "soft";

export const SERVICES: Record<Lang, { t: string; d: string; e: string[]; art: ArtKind; cap: string }[]> = {
  en: [
    { t: "Websites", d: "Bilingual sites that load fast and turn visitors into enquiries.", e: ["Company sites", "Landing pages", "Online stores"], art: "web", cap: "kgadvisers.com · kaakbsemsom.com" },
    { t: "Apps", d: "iOS and Android apps for booking, ordering and loyalty.", e: ["Booking", "Ordering", "Loyalty", "Member apps"], art: "apps", cap: "RAL HR · Letterlock" },
    { t: "AI + automation", d: "WhatsApp, your CRM and your invoices, connected so nobody copies data by hand.", e: ["WhatsApp flows", "CRM sync", "AI assistants"], art: "auto", cap: "One message in, the rest moves on its own" },
    { t: "Custom software", d: "Portals, dashboards and internal tools that replace the spreadsheet.", e: ["Admin panels", "Client portals", "Internal tools"], art: "soft", cap: "RAL HR, built in-house from scratch" },
  ],
  ar: [
    { t: "مواقع إلكترونية", d: "مواقع بلغتين، سريعة، تحوّل الزوار إلى استفسارات.", e: ["مواقع شركات", "صفحات هبوط", "متاجر إلكترونية"], art: "web", cap: "kgadvisers.com · kaakbsemsom.com" },
    { t: "تطبيقات", d: "تطبيقات iOS وأندرويد للحجز والطلبات وبرامج الولاء.", e: ["حجوزات", "طلبات", "ولاء", "تطبيقات أعضاء"], art: "apps", cap: "RAL HR · Letterlock" },
    { t: "ذكاء اصطناعي وأتمتة", d: "واتساب ونظام العملاء والفواتير، مترابطة حتى لا ينسخ أحد البيانات يدويًا.", e: ["مسارات واتساب", "مزامنة CRM", "مساعدات ذكية"], art: "auto", cap: "رسالة واحدة، والباقي يتحرك وحده" },
    { t: "برمجيات مخصصة", d: "بوابات ولوحات تحكم وأدوات داخلية تحل محل جداول إكسل.", e: ["لوحات إدارة", "بوابات عملاء", "أدوات داخلية"], art: "soft", cap: "RAL HR، بنيناه بأنفسنا من الصفر" },
  ],
};

/** The automation illustration: what moves, not invented numbers. */
export const FLOW: Record<Lang, [string, string][]> = {
  en: [["WhatsApp", "A customer sends an order"], ["Your CRM", "Saved, nobody retypes it"], ["Invoice", "Created and sent"], ["Follow-up", "Goes out on time"]],
  ar: [["واتساب", "عميل يرسل طلبًا"], ["نظام العملاء", "يُحفظ دون إعادة إدخال"], ["الفاتورة", "تُنشأ وتُرسل"], ["المتابعة", "تُرسل في وقتها"]],
};

export const PROCESS: Record<Lang, { t: string; d: string; get: string }[]> = {
  en: [
    { t: "We talk.", d: "A call or a WhatsApp chat. We tell you straight if we're the right fit.", get: "A straight answer" },
    { t: "We scope it.", d: "A plan, a fixed price and a date, in writing before any work starts.", get: "Plan, price and date" },
    { t: "We build it.", d: "You see progress every week on a real link, not a slide deck.", get: "A live link, every week" },
    { t: "We launch and stay.", d: "Fixes, changes and the next idea.", get: "We stay after launch" },
  ],
  ar: [
    { t: "نتحدث.", d: "مكالمة أو محادثة واتساب، ونخبرك بصراحة إن كنا الخيار المناسب.", get: "إجابة صريحة" },
    { t: "نحدد النطاق.", d: "خطة وسعر ثابت وموعد، مكتوبة قبل أن يبدأ أي عمل.", get: "خطة وسعر وموعد" },
    { t: "نبني.", d: "ترى التقدم كل أسبوع على رابط حقيقي، لا في عرض تقديمي.", get: "رابط حي كل أسبوع" },
    { t: "نطلق ونبقى معك.", d: "للإصلاحات والتعديلات والفكرة التالية.", get: "نبقى معك بعد الإطلاق" },
  ],
};

export const HR_FACTS: Record<Lang, { fig: string; t: string; d: string }[]> = {
  en: [
    { fig: "10/10", t: "WPS columns checked", d: "Every row of your LMRA salary file, before you download it." },
    { fig: "2", t: "SIO shares per person", d: "Employee and employer, Bahraini and expat, every month." },
    { fig: "2024", t: "End of service, worked out", d: "Old labour law and the 2024 SIO scheme." },
    { fig: "AR/EN", t: "On every screen", d: "Arabic and English on web, iOS and Android." },
  ],
  ar: [
    { fig: "10/10", t: "أعمدة WPS مدققة", d: "كل صف في ملف رواتب LMRA، قبل أن تنزّله." },
    { fig: "2", t: "حصتا SIO لكل موظف", d: "حصة الموظف وصاحب العمل، للبحرينيين والوافدين، كل شهر." },
    { fig: "2024", t: "مكافأة نهاية الخدمة، محسوبة", d: "قانون العمل القديم ونظام SIO لعام 2024." },
    { fig: "عربي/EN", t: "على كل شاشة", d: "العربية والإنجليزية على الويب وiOS وأندرويد." },
  ],
};

/** Real RAL HR screens, in tour order. Labels match the manifest. */
export const HR_SCREENS: { id: string; cap: L2 }[] = [
  { id: "hr-payroll-run", cap: { en: "Payroll run, November 2026", ar: "دورة الرواتب، نوفمبر 2026" } },
  { id: "hr-wps", cap: { en: "WPS salary file", ar: "ملف رواتب WPS" } },
  { id: "hr-sio", cap: { en: "Social insurance (SIO) register", ar: "سجل التأمين الاجتماعي SIO" } },
  { id: "hr-eosb", cap: { en: "End of service liability", ar: "التزامات نهاية الخدمة" } },
  { id: "hr-ar-dashboard", cap: { en: "Dashboard in Arabic", ar: "لوحة التحكم بالعربية" } },
];

export interface ClientLogo { name: string; key: string; href?: string; tone?: "invert" }

/** Prod's client strip (owner: keep it as prod has it), hi-res trimmed WebP. */
export const CLIENTS: ClientLogo[] = [
  { name: "Last 1", key: "lastone", href: "https://lastoneco.com" },
  { name: "Baby Details", key: "babydetails" },
  { name: "Kaak Bsemsom", key: "kaakbsemsom", href: "https://www.kaakbsemsom.com" },
  { name: "Knights Gate", key: "knightsgate", href: "https://www.kgadvisers.com" },
  { name: "Yellow Sports", key: "yellowsports", href: "https://www.yellowsportsbh.com" },
  { name: "Jerar", key: "jerar" },
  { name: "Golden Touch", key: "goldentouch" },
  { name: "Palm & Plate", key: "palmnplate", href: "https://www.palmandplate.com" },
  { name: "Aljohara", key: "aljohara" },
  { name: "EarningSync", key: "earningsync", href: "https://earningsync.com" },
  { name: "CustomPC", key: "custompc", href: "https://www.custompcbh.com" },
  { name: "Shfeek", key: "shfeek" },
];

export const T = {
  en: {
    workEyebrow: "Our work",
    workH: "Live sites, real clients.",
    workIntro: "Everything here is running right now. Click through and use it.",
    workOf: "live sites",
    workPrev: "Previous site",
    workNext: "Next site",
    visit: "Visit the live site",
    caseStudy: "Read the case study",
    allWorkH: "And the next one could be yours.",
    allWork: "See all work",
    svcEyebrow: "What we build",
    svcH: "Four things, one team.",
    svcIntro: "Websites, apps, AI automation and custom software. The people you talk to are the people who build it.",
    hrEyebrow: "Our own product",
    hrSub: "HR and payroll, ",
    hrAccent: "built for Bahrain.",
    hrIntro: "We build software for clients. RAL HR is our own: payroll for Bahrain companies still working in Excel and fixing rejected WPS files by hand.",
    hrFrom: "From",
    hrPrice: "BD 1",
    hrPer: "per employee a month",
    hrExplore: "Explore RAL HR",
    hrDemo: "Try the live demo",
    hrCandid: "Tell us how you run payroll today. If RAL HR isn't the right fit yet, we'll say so.",
    hrAlt: "RAL HR screen: ",
    procEyebrow: "How we work",
    procH: "Four steps, in writing.",
    procIntro: "A call, a fixed price in writing, weekly progress on a real link, then launch.",
    cliEyebrow: "Trusted by",
    cliH: "Teams that ",
    cliAccent: "ship.",
    cliIntro: "From first-time founders to banks, the same care on every brief.",
    cliVisit: "Visit",
    endEyebrow: "Start a project",
    endH: "So, what are we building?",
    endSub: "Tell us what you're working on. A few lines on WhatsApp is enough.",
    endCta: "Start a project",
    endWa: "Message us on WhatsApp",
  },
  ar: {
    workEyebrow: "أعمالنا",
    workH: "مواقع تعمل، وعملاء حقيقيون.",
    workIntro: "كل ما تراه هنا يعمل الآن. ادخل وجرّبه بنفسك.",
    workOf: "مواقع تعمل الآن",
    workPrev: "الموقع السابق",
    workNext: "الموقع التالي",
    visit: "زيارة الموقع",
    caseStudy: "اقرأ دراسة الحالة",
    allWorkH: "والمشروع التالي قد يكون مشروعك.",
    allWork: "كل أعمالنا",
    svcEyebrow: "ما نبنيه",
    svcH: "أربعة أشياء، وفريق واحد.",
    svcIntro: "مواقع وتطبيقات وأتمتة بالذكاء الاصطناعي وبرمجيات مخصصة. من تتحدث معهم هم من يبنون مشروعك.",
    hrEyebrow: "منتجنا الخاص",
    hrSub: "الموارد البشرية والرواتب، ",
    hrAccent: "مصممة للبحرين.",
    hrIntro: "نبني البرمجيات لعملائنا، أما RAL HR فهو منتجنا نحن: رواتب للشركات البحرينية التي ما زالت تعمل على إكسل وتصلح ملفات WPS المرفوضة يدويًا.",
    hrFrom: "ابتداءً من",
    hrPrice: "1 د.ب",
    hrPer: "لكل موظف شهريًا",
    hrExplore: "اكتشف RAL HR",
    hrDemo: "جرّب العرض المباشر",
    hrCandid: "أخبرنا كيف تدير الرواتب اليوم. وإن لم يكن RAL HR مناسبًا لك بعد، سنقولها بصراحة.",
    hrAlt: "شاشة من RAL HR: ",
    procEyebrow: "طريقة عملنا",
    procH: "أربع خطوات، مكتوبة.",
    procIntro: "مكالمة، ثم سعر ثابت مكتوب، وتقدم أسبوعي على رابط حقيقي، ثم الإطلاق.",
    cliEyebrow: "وثقوا بنا",
    cliH: "فرقٌ ",
    cliAccent: "تُنجز.",
    cliIntro: "من المؤسسين في مشروعهم الأول إلى البنوك، العناية نفسها في كل مشروع.",
    cliVisit: "زيارة موقع",
    endEyebrow: "ابدأ مشروعك",
    endH: "إذن، ماذا سنبني؟",
    endSub: "أخبرنا بما تعمل عليه. بضعة أسطر تكفي، ونكمل الحديث على واتساب.",
    endCta: "ابدأ مشروعك",
    endWa: "راسلنا على واتساب",
  },
} as const;
