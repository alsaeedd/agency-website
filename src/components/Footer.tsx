import "./Footer.css";
import { useLang, localePath } from "../i18n";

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
  en: { desc: "A small, founder-led team in Bahrain building production-grade software for GCC founders, SMBs and enterprise teams. Most of the time, you can WhatsApp us before lunch.", local: "Engineered in Bahrain", legal: "RAL SOFTWARE SERVICES, Kingdom of Bahrain", touch: "Get in touch", email: "Email", wa: "WhatsApp", studio: "Studio", guides: "Guides", services: "Services", work: "Work", about: "About", insights: "Insights", contact: "Start a project", privacy: "Privacy", terms: "Terms", social: "RAL Technologies on social media", rights: "All rights reserved." },
  ar: { desc: "فريق صغير بقيادة مؤسسيه في البحرين، يبني برمجيات جاهزة للإنتاج لمؤسسي الخليج والشركات الصغيرة والمتوسطة وفرق المؤسسات. وفي أغلب الأحيان يمكنك مراسلتنا على واتساب قبل الغداء.", local: "صُمم وطُوّر في البحرين", legal: "RAL SOFTWARE SERVICES، مملكة البحرين", touch: "تواصل معنا", email: "البريد الإلكتروني", wa: "واتساب", studio: "الاستوديو", guides: "أدلة", services: "الخدمات", work: "أعمالنا", about: "من نحن", insights: "مقالات", contact: "ابدأ مشروعك", privacy: "الخصوصية", terms: "الشروط", social: "RAL Technologies على وسائل التواصل", rights: "جميع الحقوق محفوظة." },
};

interface FooterProps {
  onContactClick: () => void;
}

export default function Footer({ onContactClick }: FooterProps) {
  const lang = useLang();
  const L = FOOT_T[lang];
  const lp = (h: string) => localePath(lang, h);
  return (
    <footer className="ft">
      <div className="ft-in">
        <div className="ft-grid">
          <div className="ft-brand">
            <a href={lp("/")} className="ft-logo" aria-label="RAL Technologies">
              <img src="/assets/opt/logo-main-160.webp" width={40} height={40} alt="" loading="lazy" decoding="async" />
              <span>RAL Technologies</span>
            </a>
            <p className="ft-desc">{L.desc}</p>
            <p className="ft-local"><span className="ft-dot" aria-hidden="true" />{L.local}</p>
            <p className="ft-legal">{L.legal}</p>
          </div>

          <nav className="ft-col" aria-label={L.studio}>
            <p className="ft-label">{L.studio}</p>
            <a href={lp("/work/")}>{L.work}</a>
            <a href={lp("/services/")}>{L.services}</a>
            <a href={lp("/ral-hr/")}>RAL HR</a>
            <a href={lp("/about/")}>{L.about}</a>
            <a href={lp("/insights/")}>{L.insights}</a>
            <button type="button" onClick={onContactClick}>{L.contact}</button>
          </nav>

          <nav className="ft-col" aria-label={L.guides}>
            <p className="ft-label">{L.guides}</p>
            {GUIDES.map(([h, en, ar]) => (
              <a key={h} href={lp(h)}>{lang === "ar" ? ar : en}</a>
            ))}
          </nav>

          <div className="ft-col">
            <p className="ft-label">{L.touch}</p>
            <a className="ft-big" href="mailto:info@raltech.dev">info@raltech.dev</a>
            <a className="ft-big" href="https://wa.me/97338218181" target="_blank" rel="noopener noreferrer">
              {L.wa} <span dir="ltr">+973 3821 8181</span>
            </a>
            <div className="ft-socials" aria-label={L.social}>
              <a
                href="https://instagram.com/raltechh"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="ft-social"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://www.tiktok.com/@raltechh"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="ft-social"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19.32 5.56a5.13 5.13 0 0 1-3.78-4.25V1H12.4v13.13a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.31 0 .61.05.89.13V8.07a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 19.97a6.34 6.34 0 0 0 10.86-4.43V8.5a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-2.11-1.06z" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/company/raltechh/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="ft-social"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.23 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.72V1.72C24 .77 23.21 0 22.22 0z" />
                </svg>
              </a>
              <a
                href="https://wa.me/97338218181"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="ft-social"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.817 11.817 0 0 1 8.413 3.488 11.824 11.824 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="ft-bar">
          <span>&copy; 2026 RAL Technologies. {L.rights}</span>
          <span className="ft-legal-links">
            <a href={lp("/privacy/")}>{L.privacy}</a>
            <a href={lp("/terms/")}>{L.terms}</a>
          </span>
        </div>
      </div>
    </footer>
  );
}
