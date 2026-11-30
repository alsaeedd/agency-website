// 2027 home (R2): every string for the sections below the Prompt to Product
// sequence, EN + AR side by side so the two never drift.
import type { Lang } from "../../i18n";
import letterlockMark from "../../assets/letterlock-mark.svg";

export interface WorkItem {
  key: string;
  url: string;
  host: string;
  caseStudy?: string;
  bg: string;
  ink: string;
  logo: string;
  logoClass: string;
  /** Base path of live-site screenshot (.avif/.webp, 1440w + -800 suffix). */
  shot?: string;
  tag: Record<Lang, string>;
  title: Record<Lang, string>;
  line: Record<Lang, string>;
  facts: Record<Lang, string[]>;
}

export const WORK: WorkItem[] = [
  {
    key: "palmnplate",
    url: "https://www.palmandplate.com",
    host: "palmandplate.com",
    bg: "#A8302E",
    ink: "#F5E8D5",
    logo: "/assets/opt/palmnplate.webp",
    shot: "/assets/work/palmnplate",
    logoClass: "is-mark",
    tag: { en: "Hospitality · Membership", ar: "ضيافة · عضويات" },
    title: { en: "A members-only dining club, online.", ar: "نادي طعام حصري للأعضاء، على الإنترنت." },
    line: {
      en: "Tiered memberships, live event booking and a member portal. A concept on paper, now a business members across Bahrain use every week.",
      ar: "عضويات متدرجة، وحجز مباشر للفعاليات، وبوابة للأعضاء. فكرة على الورق أصبحت نشاطًا تجاريًا يستخدمه أعضاء في أنحاء البحرين كل أسبوع.",
    },
    facts: { en: ["Full platform", "Design to deploy", "Live"], ar: ["منصة كاملة", "من التصميم إلى الإطلاق", "يعمل الآن"] },
  },
  {
    key: "knightsgate",
    url: "https://www.kgadvisers.com",
    host: "kgadvisers.com",
    bg: "#0B2545",
    ink: "#C9A24A",
    logo: "/assets/opt/knightsgate-full.webp",
    shot: "/assets/work/knightsgate",
    logoClass: "is-plate",
    tag: { en: "Capital · Partnerships", ar: "استثمار · شراكات" },
    title: { en: "A web presence that earns trust first.", ar: "حضور رقمي يكسب الثقة أولًا." },
    line: {
      en: "A calm, editorial site for a Bahrain advisory firm. Leadership, services and contact in one place, fast and fully indexable from day one.",
      ar: "موقع هادئ بطابع تحريري لشركة استشارات بحرينية. القيادة والخدمات والتواصل في مكان واحد، سريع وقابل للفهرسة من اليوم الأول.",
    },
    facts: { en: ["Website", "Navy + gold system", "Live"], ar: ["موقع إلكتروني", "هوية كحلية وذهبية", "يعمل الآن"] },
  },
  {
    key: "letterlock",
    url: "https://letterlock.raltech.dev",
    host: "letterlock.raltech.dev",
    caseStudy: "/work/letterlock/",
    bg: "#0a0e1f",
    ink: "#FFD166",
    logo: letterlockMark,
    shot: "/assets/work/letterlock",
    logoClass: "is-mark",
    tag: { en: "Our own game · Web app", ar: "لعبتنا الخاصة · تطبيق ويب" },
    title: { en: "Letterlock, a trivia board game.", ar: "Letterlock، لعبة أسئلة على لوحة." },
    line: {
      en: "Two teams lock letters on a fair hex board. 40,000+ questions in English and Arabic, and every phone in the room becomes a buzzer.",
      ar: "فريقان يحجزان الحروف على لوحة سداسية عادلة. أكثر من 40,000 سؤال بالعربية والإنجليزية، وكل هاتف في الغرفة يصبح جرس إجابة.",
    },
    facts: { en: ["Game engine", "Real-time multiplayer", "Free to play"], ar: ["محرك لعبة", "لعب جماعي لحظي", "مجانية"] },
  },
];

export const SERVICES: Record<Lang, { t: string; d: string; e: string }[]> = {
  en: [
    { t: "Websites", d: "Fast, bilingual sites that bring in customers, not just compliments.", e: "Landing pages, company sites, online stores" },
    { t: "Apps", d: "iOS and Android apps your customers actually keep on their phone.", e: "Booking, loyalty, ordering, member apps" },
    { t: "AI + Automation", d: "Leads, follow-ups and invoices that move on their own while you sleep.", e: "WhatsApp bots, CRM flows, AI assistants" },
    { t: "Custom software", d: "Dashboards, portals and internal tools shaped around how you already work.", e: "Admin panels, client portals, replacing spreadsheets" },
  ],
  ar: [
    { t: "مواقع إلكترونية", d: "مواقع سريعة بلغتين تجلب لك العملاء، لا المجاملات فقط.", e: "صفحات هبوط، مواقع شركات، متاجر إلكترونية" },
    { t: "تطبيقات", d: "تطبيقات iOS وأندرويد يحتفظ بها عملاؤك فعلًا على هواتفهم.", e: "حجوزات، ولاء، طلبات، تطبيقات أعضاء" },
    { t: "ذكاء اصطناعي وأتمتة", d: "عملاء محتملون ومتابعات وفواتير تتحرك وحدها وأنت نائم.", e: "بوتات واتساب، مسارات CRM، مساعدات ذكية" },
    { t: "برمجيات مخصصة", d: "لوحات تحكم وبوابات وأدوات داخلية مفصّلة على طريقة عملك الحالية.", e: "لوحات إدارة، بوابات عملاء، بديل لجداول إكسل" },
  ],
};

export const PROCESS: Record<Lang, { t: string; d: string }[]> = {
  en: [
    { t: "We talk", d: "A call or a WhatsApp chat. You tell us what's broken, we tell you straight if we're the right fit." },
    { t: "We scope it", d: "A clear plan, a fixed price and a date. In writing, within a few days." },
    { t: "We build it", d: "You see progress every week on a real link, not in a slide deck." },
    { t: "We ship and stay", d: "Launch day, then we stick around for fixes, changes and the next idea." },
  ],
  ar: [
    { t: "نتحدث", d: "مكالمة أو محادثة واتساب. تخبرنا بالمشكلة، ونخبرك بصراحة إن كنا الخيار المناسب." },
    { t: "نحدد النطاق", d: "خطة واضحة، وسعر ثابت، وموعد تسليم. مكتوبة خلال أيام قليلة." },
    { t: "نبني", d: "ترى التقدم كل أسبوع على رابط حقيقي، لا في عرض تقديمي." },
    { t: "نطلق ونبقى معك", d: "يوم الإطلاق، ثم نبقى معك للإصلاحات والتعديلات والفكرة التالية." },
  ],
};

export const CLIENTS: { name: string; src: string; tone: "light" | "dark"; href?: string }[] = [
  { name: "Palm & Plate", src: "/assets/opt/palmnplate.webp", tone: "dark", href: "https://www.palmandplate.com" },
  { name: "Knights Gate", src: "/assets/opt/knightsgate.webp", tone: "light", href: "https://www.kgadvisers.com" },
  { name: "Shfeek", src: "/assets/opt/shfeek.webp", tone: "dark" },
  { name: "Kaak Bsemsom", src: "/assets/opt/kaakbsemsom.webp", tone: "light", href: "https://www.kaakbsemsom.com" },
  { name: "CustomPC", src: "/assets/opt/custompc.webp", tone: "dark", href: "https://www.custompcbh.com" },
  { name: "Yellow Sports", src: "/assets/opt/yellowsports.webp", tone: "light", href: "https://www.yellowsportsbh.com" },
  { name: "EarningSync", src: "/assets/opt/earningsync.webp", tone: "dark", href: "https://www.earningsync.com" },
  { name: "Jerar", src: "/assets/opt/jerar.webp", tone: "light" },
  { name: "Last 1", src: "/assets/opt/lastone.webp", tone: "dark", href: "https://lastoneco.com" },
  { name: "Golden Touch", src: "/assets/opt/goldentouch.webp", tone: "light" },
  { name: "Baby Details", src: "/assets/opt/babydetails.webp", tone: "light" },
];

/** Next bookable quarter, e.g. "Q1 2027". Rolls forward on its own. */
export function bookingLabel(lang: Lang): string {
  const now = new Date();
  const q = Math.floor(now.getMonth() / 3) + 1;
  const nq = q === 4 ? 1 : q + 1;
  const y = q === 4 ? now.getFullYear() + 1 : now.getFullYear();
  return lang === "ar" ? `الربع ${nq} من ${y}` : `Q${nq} ${y}`;
}

export const T = {
  en: {
    workEyebrow: "Selected work",
    workH: "Real products, live right now.",
    workIntro: "Three things we've shipped. Click through, they're all in production.",
    visit: "Visit live site",
    caseStudy: "Read the case study",
    allWork: "See all work",
    svcEyebrow: "What we build",
    svcH: "Four things we do well.",
    svcIntro: "One small team scopes it, builds it and ships it. No subcontractors, no hand-offs.",
    hrEyebrow: "Our own product",
    hrH1: "HR and payroll,",
    hrH2: "built for Bahrain.",
    hrIntro: "We build software for clients. RAL HR is our own: payroll for Bahrain companies still living in Excel and fixing rejected WPS files by hand.",
    hrPoints: ["WPS salary file checked before you download it", "SIO shares and end of service worked out for you", "Arabic and English, on web, iOS and Android"],
    hrPrice: "From 1 BHD per employee a month",
    hrCta: "See RAL HR",
    hrAlt: "RAL HR app showing a payroll run",
    procEyebrow: "How it works",
    procH: "Four steps, no surprises.",
    cliEyebrow: "Clients",
    cliH: "Trusted by teams across Bahrain.",
    endEyebrow: "Now booking",
    endH1: "Got an idea?",
    endH2: "Let's build it.",
    endSub: "No formalities. Tell us what you have in mind, we're in Bahrain and probably online right now.",
    endCta: "Start a project",
    endWa: "WhatsApp us",
  },
  ar: {
    workEyebrow: "من أعمالنا",
    workH: "منتجات حقيقية، تعمل الآن.",
    workIntro: "ثلاثة مما أطلقناه. ادخل وجرّب، كلها تعمل فعلًا.",
    visit: "زيارة الموقع",
    caseStudy: "اقرأ دراسة الحالة",
    allWork: "كل أعمالنا",
    svcEyebrow: "ما نبنيه",
    svcH: "أربعة أشياء نتقنها.",
    svcIntro: "فريق صغير واحد يحدد النطاق ويبني ويطلق. بلا مقاولين من الباطن، وبلا تسليم بين أطراف.",
    hrEyebrow: "منتجنا الخاص",
    hrH1: "الموارد البشرية والرواتب،",
    hrH2: "مصممة للبحرين.",
    hrIntro: "نبني البرمجيات لعملائنا، أما RAL HR فهو منتجنا نحن: رواتب للشركات البحرينية التي ما زالت تعمل على إكسل وتصلح ملفات WPS المرفوضة يدويًا.",
    hrPoints: ["ملف رواتب WPS مدقق قبل أن تنزّله", "حصص SIO ومكافأة نهاية الخدمة محسوبة عنك", "بالعربية والإنجليزية، على الويب وiOS وأندرويد"],
    hrPrice: "ابتداءً من 1 د.ب لكل موظف شهريًا",
    hrCta: "اكتشف RAL HR",
    hrAlt: "تطبيق RAL HR يعرض دورة رواتب",
    procEyebrow: "طريقة عملنا",
    procH: "أربع خطوات، بلا مفاجآت.",
    cliEyebrow: "عملاؤنا",
    cliH: "فرق في أنحاء البحرين تثق بنا.",
    endEyebrow: "نستقبل المشاريع الآن",
    endH1: "عندك فكرة؟",
    endH2: "لنبنها معًا.",
    endSub: "لا حاجة للرسميات. أخبرنا بما في بالك، نحن في البحرين وعلى الأغلب متصلون الآن.",
    endCta: "ابدأ مشروعك",
    endWa: "راسلنا على واتساب",
  },
} as const;
