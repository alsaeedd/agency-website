// 2027 home (R2): the sections after the Prompt to Product sequence.
// Motion rules (docs/redesign/SPEC.md §4): fire-once entrances only, start
// "top 80%", expo.out, stagger 0.1 to 0.15, transform / opacity / clip-path.
// Static mode (html[data-motion="static"]) gets the finished layout.
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLang, localePath } from "../../i18n";
import { WORK, SERVICES, PROCESS, CLIENTS, T, bookingLabel } from "./copy";
import "./home.css";

gsap.registerPlugin(ScrollTrigger);

const WA = "https://wa.me/97338218181";

/** Run `build` inside a gsap.context bound to `ref`, unless the page is static. */
function useEntrance(ref: React.RefObject<HTMLElement | null>, build: (el: HTMLElement) => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el || document.documentElement.dataset.motion === "static") return;
    const ctx = gsap.context(() => build(el), el);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/** A paused-until-visible timeline that plays once. */
const onceTl = (trigger: Element, start = "top 80%") =>
  gsap.timeline({
    defaults: { ease: "expo.out", duration: 1.1 },
    scrollTrigger: { trigger, start, once: true },
  });

const headIn = (tl: gsap.core.Timeline, head: Element | null) => {
  if (head) tl.from(head.children, { y: 24, autoAlpha: 0, stagger: 0.1 }, 0);
};

function Head({ eyebrow, title, intro, center }: { eyebrow: string; title: React.ReactNode; intro?: string; center?: boolean }) {
  return (
    <header className={center ? "h-head h-head--center" : "h-head"}>
      <p className="h-eyebrow">{eyebrow}</p>
      <h2 className="h-h2">{title}</h2>
      {intro && <p className="h-intro">{intro}</p>}
    </header>
  );
}

/* ── 8. Work ─────────────────────────────────────────────────────────── */
export function Work() {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);

  useEntrance(ref, (el) => {
    headIn(onceTl(el), el.querySelector(".h-head"));
    el.querySelectorAll<HTMLElement>(".wk-card").forEach((card) => {
      const tl = onceTl(card, "top 78%");
      tl.fromTo(
        card.querySelector(".wk-shot"),
        { clipPath: "inset(8% 6% 8% 6% round 24px)" },
        { clipPath: "inset(0% 0% 0% 0% round 24px)", duration: 1.3 },
        0,
      )
        .from(card.querySelector(".wk-logo, .wk-img"), { scale: card.querySelector(".wk-img") ? 1.08 : 0.86, autoAlpha: 0, duration: 1.3 }, 0.1)
        .from(card.querySelectorAll(".wk-body > *"), { y: 26, autoAlpha: 0, stagger: 0.11 }, 0.15);
    });
  });

  return (
    <section className="h-sec wk" id="work" ref={ref} aria-labelledby="wk-h">
      <div className="h-wrap">
        <header className="h-head">
          <p className="h-eyebrow">{L.workEyebrow}</p>
          <h2 className="h-h2" id="wk-h">{L.workH}</h2>
          <p className="h-intro">{L.workIntro}</p>
        </header>
        <div className="wk-list">
          {WORK.map((w, i) => (
            <article
              key={w.key}
              className={i % 2 ? "wk-card is-flip" : "wk-card"}
              style={{ "--wk-bg": w.bg, "--wk-ink": w.ink } as React.CSSProperties}
            >
              <a className="wk-shot" href={w.url} target="_blank" rel="noopener" aria-label={`${L.visit}: ${w.host}`}>
                <span className="wk-bar" aria-hidden="true">
                  <i /><i /><i />
                  <span className="wk-url">{w.host}</span>
                </span>
                <span className="wk-stage">
                  {w.shot ? (
                    <picture>
                      <source type="image/avif" srcSet={`${w.shot}-800.avif 800w, ${w.shot}.avif 1440w`} sizes="(max-width: 900px) 92vw, 760px" />
                      <img className="wk-img" src={`${w.shot}-800.webp`} srcSet={`${w.shot}-800.webp 800w, ${w.shot}.webp 1440w`} sizes="(max-width: 900px) 92vw, 760px" width={1440} height={900} alt={`${w.host} home page`} loading="lazy" decoding="async" />
                    </picture>
                  ) : (
                    <img className={`wk-logo ${w.logoClass}`} src={w.logo} alt="" loading="lazy" decoding="async" />
                  )}
                </span>
              </a>
              <div className="wk-body">
                <p className="wk-tag">{w.tag[lang]}</p>
                <h3 className="wk-title">{w.title[lang]}</h3>
                <p className="wk-line">{w.line[lang]}</p>
                <ul className="wk-facts">
                  {w.facts[lang].map((f) => <li key={f}>{f}</li>)}
                </ul>
                <div className="wk-links">
                  <a href={w.url} target="_blank" rel="noopener">{L.visit} <span aria-hidden="true">↗</span></a>
                  {w.caseStudy && <a href={localePath(lang, w.caseStudy)}>{L.caseStudy}</a>}
                </div>
              </div>
            </article>
          ))}
        </div>
        <p className="wk-all">
          <a href={localePath(lang, "/work/")}>{L.allWork} <span aria-hidden="true" className="h-arrow">→</span></a>
        </p>
      </div>
    </section>
  );
}

/* ── 9. Services ─────────────────────────────────────────────────────── */
export function Services() {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);

  useEntrance(ref, (el) => {
    headIn(onceTl(el), el.querySelector(".h-head"));
    const tl = onceTl(el.querySelector(".sv-grid")!, "top 82%");
    tl.from(el.querySelectorAll(".sv-rule"), { scaleX: 0, stagger: 0.12, duration: 1.2 }, 0)
      .from(el.querySelectorAll(".sv-in"), { y: 28, autoAlpha: 0, stagger: 0.12 }, 0.08);
  });

  return (
    <section className="h-sec sv" id="services" ref={ref}>
      <div className="h-wrap">
        <Head eyebrow={L.svcEyebrow} title={L.svcH} intro={L.svcIntro} />
        <ol className="sv-grid">
          {SERVICES[lang].map((s, i) => (
            <li className="sv-item" key={s.t}>
              <span className="sv-rule" aria-hidden="true" />
              <div className="sv-in">
                <span className="sv-num">0{i + 1}</span>
                <h3 className="sv-t">{s.t}</h3>
                <p className="sv-d">{s.d}</p>
                <p className="sv-e">{s.e}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ── 10. RAL HR teaser ───────────────────────────────────────────────── */
export function RalHrBlock() {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);
  const poster = lang === "ar" ? "/assets/ral-hr/ralhr-tour-poster-ar.jpg" : "/assets/ral-hr/ralhr-tour-poster.webp";

  useEntrance(ref, (el) => {
    const tl = onceTl(el, "top 75%");
    tl.from(el.querySelectorAll(".hr-copy > *"), { y: 26, autoAlpha: 0, stagger: 0.1 }, 0)
      .from(el.querySelector(".hr-phone"), { y: 70, rotate: lang === "ar" ? 3 : -3, autoAlpha: 0, duration: 1.4 }, 0.1)
      .from(el.querySelector(".hr-badge"), { y: 16, scale: 0.92, autoAlpha: 0, ease: "power3.out", duration: 0.7 }, 0.75);
  });

  return (
    <section className="h-sec hr" id="ralhr" ref={ref} aria-labelledby="hr-h">
      <div className="h-wrap hr-grid">
        <div className="hr-copy">
          <p className="h-eyebrow">{L.hrEyebrow}</p>
          <h2 className="h-h2" id="hr-h">
            {L.hrH1} <span className="serif-accent">{L.hrH2}</span>
          </h2>
          <p className="h-intro">{L.hrIntro}</p>
          <ul className="hr-points">
            {L.hrPoints.map((p) => <li key={p}>{p}</li>)}
          </ul>
          <p className="hr-price">{L.hrPrice}</p>
          <div className="hr-ctas">
            <a className="p2p-btn p2p-btn--primary" href={localePath(lang, "/ral-hr/")}>
              {L.hrCta} <span aria-hidden="true" className="h-arrow">→</span>
            </a>
          </div>
        </div>
        <div className="hr-visual">
          <div className="hr-phone">
            <img src={poster} width={720} height={1280} alt={L.hrAlt} loading="lazy" decoding="async" />
          </div>
          <p className="hr-badge">
            <span className="hr-tick" aria-hidden="true">✓</span>
            {lang === "ar" ? "تم الدفع. ملف WPS جاهز." : "Paid. WPS file ready."}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ── 11. Process ─────────────────────────────────────────────────────── */
export function Process() {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);

  useEntrance(ref, (el) => {
    headIn(onceTl(el), el.querySelector(".h-head"));
    // The line itself is a CSS scroll-driven animation where supported;
    // elsewhere it draws once via a class + transition.
    const tl = onceTl(el.querySelector(".pr-track")!, "top 78%");
    tl.call(() => el.classList.add("is-in"), [], 0)
      .from(el.querySelectorAll(".pr-dot"), { scale: 0.4, autoAlpha: 0, stagger: 0.14, ease: "back.out(2)", duration: 0.7 }, 0.1)
      .from(el.querySelectorAll(".pr-text"), { y: 22, autoAlpha: 0, stagger: 0.14 }, 0.18);
  });

  return (
    <section className="h-sec pr" id="process" ref={ref}>
      <div className="h-wrap">
        <Head eyebrow={L.procEyebrow} title={L.procH} />
        <div className="pr-track">
          <span className="pr-line" aria-hidden="true" />
          <ol className="pr-steps">
            {PROCESS[lang].map((s, i) => (
              <li className="pr-step" key={s.t}>
                <span className="pr-dot" aria-hidden="true">{i + 1}</span>
                <div className="pr-text">
                  <h3 className="pr-t">{s.t}</h3>
                  <p className="pr-d">{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ── 12. Clients ─────────────────────────────────────────────────────── */
export function Clients() {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);

  // The marquee (T2+ only, CSS) runs only while the strip is on screen.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle("is-on", e.isIntersecting), { rootMargin: "80px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEntrance(ref, (el) => {
    const tl = onceTl(el, "top 82%");
    headIn(tl, el.querySelector(".h-head"));
    tl.from(el.querySelector(".cl-viewport"), { autoAlpha: 0, y: 20 }, 0.2);
  });

  const logo = (c: (typeof CLIENTS)[number], dup: boolean, i: number) => {
    const img = <img src={c.src} alt={dup ? "" : c.name} loading="lazy" decoding="async" />;
    const cls = `cl-logo is-${c.tone}${dup ? " is-dup" : ""}`;
    return c.href ? (
      <a key={i} className={cls} href={c.href} target="_blank" rel="noopener" aria-hidden={dup || undefined} tabIndex={dup ? -1 : undefined}>{img}</a>
    ) : (
      <span key={i} className={cls} aria-hidden={dup || undefined}>{img}</span>
    );
  };

  return (
    <section className="h-sec cl" id="clients" ref={ref}>
      <div className="h-wrap">
        <Head eyebrow={L.cliEyebrow} title={L.cliH} center />
      </div>
      <div className="cl-viewport">
        <div className="cl-track">
          {CLIENTS.map((c, i) => logo(c, false, i))}
          {CLIENTS.map((c, i) => logo(c, true, i + CLIENTS.length))}
        </div>
      </div>
    </section>
  );
}

/* ── 13. Closing CTA ─────────────────────────────────────────────────── */
export function Closing({ onContactClick }: { onContactClick: () => void }) {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);

  useEntrance(ref, (el) => {
    const tl = onceTl(el, "top 72%");
    tl.from(el.querySelectorAll(".end-line > span"), { yPercent: 110, stagger: 0.13, duration: 1.2 }, 0)
      .from(el.querySelectorAll(".end-fade"), { y: 20, autoAlpha: 0, stagger: 0.1 }, 0.25);
  });

  return (
    <section className="h-sec end" id="start" ref={ref} aria-labelledby="end-h">
      <div className="h-wrap end-inner">
        <p className="h-eyebrow end-fade">
          <span className="end-dot" aria-hidden="true" />
          {L.endEyebrow} · {bookingLabel(lang)}
        </p>
        <h2 className="end-h" id="end-h">
          <span className="end-line"><span>{L.endH1}</span></span>
          <span className="end-line"><span className="serif-accent">{L.endH2}</span></span>
        </h2>
        <p className="end-sub end-fade">{L.endSub}</p>
        <div className="end-ctas end-fade">
          <button type="button" className="p2p-btn p2p-btn--primary" onClick={onContactClick}>{L.endCta}</button>
          <a className="p2p-btn p2p-btn--ghost" href={WA} target="_blank" rel="noopener">{L.endWa}</a>
        </div>
        <p className="end-mail end-fade">
          <a href="mailto:info@raltech.dev">info@raltech.dev</a>
          <span aria-hidden="true"> · </span>
          <a href={WA} target="_blank" rel="noopener" dir="ltr">+973 3821 8181</a>
        </p>
      </div>
    </section>
  );
}
