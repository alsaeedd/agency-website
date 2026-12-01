import { useEffect, useRef, useState } from "react";
import logoMain from "../../assets/logo_main.png";
import "./Navbar.css";
import { useLang, altPath, localePath } from "../i18n";

const NAV_AR: Record<string, string> = {
  Home: "الرئيسية",
  Work: "أعمالنا",
  Process: "طريقة عملنا",
  Services: "الخدمات",
  About: "من نحن",
  Clients: "عملاؤنا",
  "RAL HR": "RAL HR",
  "Contact Us": "تواصل معنا",
  "Start a project": "ابدأ مشروعك",
};

// RAL HR keeps its own tab and its exact path (/ral-hr/, /ar/ral-hr/).
const navLinks = [
  { href: "#work", text: "Work" },
  { href: "#services", text: "Services" },
  { href: "#process", text: "Process" },
  { href: "#clients", text: "Clients" },
  { href: "/ral-hr/", text: "RAL HR" },
];

const DESKTOP_BREAKPOINT = 900;

interface NavbarProps {
  onContactClick: () => void;
  scrollToSection: (selector: string) => void;
  /** Prefix for "#section" links on pages other than home, e.g. "/". */
  linkBase?: string;
  /** Link shown as the current page. */
  activeHref?: string;
  /** Solid bar from the top (product pages). */
  showAtTop?: boolean;
}

/**
 * 2027 navbar: one thin solid bar (no backdrop-filter), a CSS scroll-driven
 * progress line (compositor only, zero JS per frame), EN/AR switch and the
 * contact CTA. Mobile: full-screen sheet with body lock + Escape close.
 */
export default function Navbar({ onContactClick, scrollToSection, linkBase = "", activeHref, showAtTop = false }: NavbarProps) {
  const lang = useLang();
  const ar = lang === "ar";
  const label = (s: string) => (ar ? NAV_AR[s] ?? s : s);
  const [alt, setAlt] = useState(ar ? "/" : "/ar/");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setAlt(altPath(location.pathname)), []);

  // Only re-render when the threshold is crossed, never per scroll event.
  useEffect(() => {
    let last = false;
    const onScroll = () => {
      const s = window.scrollY > 24;
      if (s !== last) {
        last = s;
        setScrolled(s);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Move focus into the sheet; Escape closes it and hands focus back to the burger.
    menuRef.current?.querySelector<HTMLElement>(".navbar-mobile-link")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      burgerRef.current?.focus();
    };
    const onResize = () => { if (window.innerWidth >= DESKTOP_BREAKPOINT) setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  const hrefFor = (href: string) =>
    href.startsWith("#") ? (linkBase && localePath(lang, linkBase)) + href : localePath(lang, href);
  // activeHref may arrive locale-prefixed (/ar/ral-hr/): match either form.
  const isActive = (href: string) => !!activeHref && (href === activeHref || hrefFor(href) === activeHref);

  const onLink = (e: React.MouseEvent, href: string, fromMenu = false) => {
    if (!href.startsWith("#") || linkBase) return;
    e.preventDefault();
    if (fromMenu) {
      setMenuOpen(false);
      requestAnimationFrame(() => scrollToSection(href));
    } else scrollToSection(href);
  };

  const langToggle = (
    <a className="lang-toggle" href={alt} hrefLang={ar ? "en" : "ar"} aria-label={ar ? "English" : "العربية"}>
      <span className={ar ? undefined : "is-on"} lang="en">EN</span>
      <span className="lang-sep" aria-hidden="true">/</span>
      <span className={ar ? "is-on" : undefined} lang="ar">عربي</span>
    </a>
  );

  return (
    <>
      <header className={"navbar" + (scrolled ? " nav-scrolled" : "") + (showAtTop ? " nav-solid" : "")}>
        <div className="navbar-inner">
          <a href={localePath(lang, "/")} className="navbar-logo" aria-label={label("Home")}>
            <img src={logoMain} alt="" className="navbar-logo-icon" width="34" height="34" />
          </a>

          <nav className="navbar-nav" aria-label={ar ? "القائمة" : "Main"}>
            {navLinks.slice(1).map((link) => (
              <a
                key={link.href}
                href={hrefFor(link.href)}
                className={isActive(link.href) ? "is-active" : undefined}
                aria-current={isActive(link.href) ? "page" : undefined}
                onClick={(e) => onLink(e, link.href)}
              >
                {label(link.text)}
              </a>
            ))}
          </nav>

          <div className="navbar-actions">
            {langToggle}
            <button type="button" onClick={onContactClick} className="navbar-contact-btn">
              {label("Start a project")}
            </button>
            <button
              ref={burgerRef}
              type="button"
              className={"navbar-hamburger" + (menuOpen ? " is-open" : "")}
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={ar ? (menuOpen ? "إغلاق القائمة" : "فتح القائمة") : menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
            >
              <span className="burger-line" />
              <span className="burger-line" />
            </button>
          </div>
        </div>
        <span className="navbar-progress" aria-hidden="true" />
      </header>

      <div ref={menuRef} id="mobile-menu" role="dialog" aria-modal="true" aria-label={ar ? "القائمة" : "Menu"} className={"navbar-mobile-menu" + (menuOpen ? " is-open" : "")} aria-hidden={!menuOpen}>
        <div className="navbar-mobile-content">
          <nav className="navbar-mobile-nav">
            {navLinks.map((link, i) => (
              <a
                key={link.href}
                href={hrefFor(link.href)}
                style={{ transitionDelay: menuOpen ? 60 + i * 50 + "ms" : "0ms" }}
                className={"navbar-mobile-link" + (isActive(link.href) ? " is-active" : "")}
                aria-current={isActive(link.href) ? "page" : undefined}
                tabIndex={menuOpen ? undefined : -1}
                onClick={(e) => onLink(e, link.href, true)}
              >
                {label(link.text)}
              </a>
            ))}
          </nav>
          <button
            type="button"
            tabIndex={menuOpen ? undefined : -1}
            onClick={() => { setMenuOpen(false); onContactClick(); }}
            className="navbar-mobile-contact-btn"
          >
            {label("Start a project")}
          </button>
          {langToggle}
        </div>
      </div>
    </>
  );
}
