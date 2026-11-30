import "./Footer.css";
import { useLang, localePath } from "../i18n";

// v2 footer: a horizon at the bottom of the page. Giant RAL wordmark in the
// "sky", link columns sitting on the horizon glow. Static pages render the same
// markup from scripts/prerender.mjs footer() and share this stylesheet.
const B = "/bahrain-hr-compliance/";
// Same list as GUIDE_LINKS in content/geo-extras.mjs (static pages footer).
const GUIDES: [string, string, string][] = [
  [B, "Bahrain HR compliance", "الامتثال في الموارد البشرية"],
  [B + "wps/", "WPS salary files", "نظام حماية الأجور"],
  [B + "sio/", "SIO contributions", "اشتراكات التأمين الاجتماعي"],
  [B + "end-of-service/", "End of service", "مكافأة نهاية الخدمة"],
  [B + "lmra-bahrainisation/", "LMRA and Bahrainisation", "التصاريح والبحرنة"],
  ["/insights/choosing-an-hr-system-bahrain/", "Choosing an HR system", "اختيار نظام موارد بشرية"],
];

const FOOT_T = {
  en: { kicker: "Engineered in Bahrain", h: "Got something to build?", hs: "Tell us about it.", sub: "Tell us what you're working on. We'll pick it up on WhatsApp.", waCta: "Message us on WhatsApp", desc: "A small, founder-led team in Bahrain building production-grade software for GCC founders, SMBs and enterprise teams.", legal: "RAL SOFTWARE SERVICES, Kingdom of Bahrain", touch: "Get in touch", wa: "WhatsApp", studio: "Studio", guides: "Guides", services: "Services", work: "Work", about: "About", insights: "Insights", contact: "Start a project", privacy: "Privacy", terms: "Terms", social: "RAL Technologies on social media", rights: "All rights reserved.", top: "Back to top" },
  ar: { kicker: "صُمم وطُوّر في البحرين", h: "لديك شيء تريد بناءه؟", hs: "أخبرنا عنه.", sub: "أخبرنا بما تعمل عليه، وسنكمل الحديث على واتساب.", waCta: "راسلنا على واتساب", desc: "فريق صغير بقيادة مؤسسيه في البحرين، يبني برمجيات جاهزة للإنتاج لمؤسسي الخليج والشركات الصغيرة والمتوسطة وفرق المؤسسات.", legal: "RAL SOFTWARE SERVICES، مملكة البحرين", touch: "تواصل معنا", wa: "واتساب", studio: "الاستوديو", guides: "أدلة", services: "الخدمات", work: "أعمالنا", about: "من نحن", insights: "مقالات", contact: "ابدأ مشروعك", privacy: "الخصوصية", terms: "الشروط", social: "RAL Technologies على وسائل التواصل", rights: "جميع الحقوق محفوظة.", top: "إلى الأعلى" },
};

const SOCIAL: [string, string, JSX.Element][] = [
  ["https://instagram.com/raltechh", "Instagram", <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" stroke="none" /></svg>],
  ["https://www.tiktok.com/@raltechh", "TikTok", <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19.32 5.56a5.13 5.13 0 0 1-3.78-4.25V1H12.4v13.13a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.31 0 .61.05.89.13V8.07a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 19.97a6.34 6.34 0 0 0 10.86-4.43V8.5a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-2.11-1.06z" /></svg>],
  ["https://www.linkedin.com/company/raltechh/", "LinkedIn", <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z" /></svg>],
];
const ARROW = <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

interface FooterProps {
  onContactClick: () => void;
}

export default function Footer({ onContactClick }: FooterProps) {
  const lang = useLang();
  const L = FOOT_T[lang];
  const lp = (h: string) => localePath(lang, h);
  return (
    <footer className="fx">
      <div className="fx-in">
        <div className="fx-call">
          <p className="fx-kicker"><span className="fx-dot" aria-hidden="true" />{L.kicker}</p>
          <p className="fx-h">{L.h} <span className="fx-serif">{L.hs}</span></p>
          <p className="fx-sub">{L.sub}</p>
          <div className="fx-ctas">
            <a className="fx-btn" href="https://wa.me/97338218181" target="_blank" rel="noopener noreferrer"><span>{L.waCta}</span><i>{ARROW}</i></a>
            <a className="fx-mail" href="mailto:info@raltech.dev">info@raltech.dev</a>
          </div>
        </div>
        <p className="fx-word" aria-hidden="true">RAL</p>
      </div>
      <div className="fx-ground">
        <div className="fx-grid" aria-hidden="true" />
        <div className="fx-in fx-cols">
          <div className="fx-brand">
            <a href={lp("/")} className="fx-logo" aria-label="RAL Technologies">
              <img src="/assets/opt/logo-main-160.webp" width={36} height={36} alt="" loading="lazy" decoding="async" />
              <span>RAL Technologies</span>
            </a>
            <p>{L.desc}</p>
            <p className="fx-legal">{L.legal}</p>
          </div>
          <nav className="fx-col" aria-label={L.studio}>
            <p className="fx-label">{L.studio}</p>
            <a href={lp("/work/")}>{L.work}</a>
            <a href={lp("/services/")}>{L.services}</a>
            <a href={lp("/ral-hr/")}>RAL HR</a>
            <a href={lp("/about/")}>{L.about}</a>
            <a href={lp("/insights/")}>{L.insights}</a>
            <button type="button" onClick={onContactClick}>{L.contact}</button>
          </nav>
          <nav className="fx-col" aria-label={L.guides}>
            <p className="fx-label">{L.guides}</p>
            {GUIDES.map(([h, en, ar]) => <a key={h} href={lp(h)}>{lang === "ar" ? ar : en}</a>)}
          </nav>
          <div className="fx-col">
            <p className="fx-label">{L.touch}</p>
            <a href="mailto:info@raltech.dev">info@raltech.dev</a>
            <a href="https://wa.me/97338218181" target="_blank" rel="noopener noreferrer">{L.wa} <bdi dir="ltr">+973 3821 8181</bdi></a>
            <div className="fx-social" aria-label={L.social} role="group">
              {SOCIAL.map(([h, n, icon]) => <a key={n} href={h} target="_blank" rel="noopener noreferrer" aria-label={n}>{icon}</a>)}
            </div>
          </div>
        </div>
        <div className="fx-in fx-bar">
          <span>&copy; 2026 RAL Technologies. {L.rights}</span>
          <span className="fx-legal-links">
            <a href={lp("/privacy/")}>{L.privacy}</a>
            <a href={lp("/terms/")}>{L.terms}</a>
            <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }}>{L.top}</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
