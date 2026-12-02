// v2 home: the sections below the hero / journey.
// Scroll storytelling (docs/redesign/v2/PLAYBOOK.md §4): every scrubbed
// section is a CSS `position: sticky` stage driven by ONE damped progress
// value from scrollStage.ts. Only transform, opacity and one SVG stroke move.
// Entrances are fire-once GSAP (ScrollTrigger once, top 82%, expo.out).
// Static mode (html[data-motion="static"]) gets the finished layout.
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useIsoLayoutEffect } from "../../isoLayoutEffect";
import { useLang, localePath } from "../../i18n";
import { SITES, SERVICES, FLOW, PROCESS, HR_FACTS, HR_SCREENS, CLIENTS, T } from "./copy";
import type { ArtKind } from "./copy";
import { predecode } from "../../lib/predecode";
import { addScene, absTop, clamp01, isStatic, isWeak, warmImages, writer } from "./scrollStage";
import "./home.css";

gsap.registerPlugin(ScrollTrigger);

const WA = "https://wa.me/97338218181";

/* ── shared bits ─────────────────────────────────────────────────────── */

/** Fire-once entrance for every [data-rv] inside each [data-rv-group]. */
function useReveal(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || isStatic()) return;
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>("[data-rv-group]").forEach((g) => {
        const items = g.querySelectorAll("[data-rv]");
        if (!items.length) return;
        gsap.from(items, {
          y: 28,
          autoAlpha: 0,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.12,
          scrollTrigger: { trigger: g, start: "top 82%", once: true },
        });
      });
    }, el);
    return () => ctx.revert();
  }, [ref]);
}

const IcoArrow = () => (
  <svg className="hm-flip" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);
const IcoOut = () => (
  <svg className="hm-flip" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 11l6-6M6.5 5H11v4.5" />
  </svg>
);

function Btn({ kind, href, onClick, out, children }: { kind: "primary" | "ghost"; href?: string; onClick?: () => void; out?: boolean; children: React.ReactNode }) {
  const inner = (
    <>
      <span>{children}</span>
      <span className="hm-btn-ico">{out ? <IcoOut /> : <IcoArrow />}</span>
    </>
  );
  const cls = `hm-btn hm-btn--${kind}`;
  if (href) {
    return (
      <a className={cls} href={href} {...(out ? { target: "_blank", rel: "noopener" } : {})}>
        {inner}
      </a>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick}>
      {inner}
    </button>
  );
}

/** A real screenshot from public/shots (AVIF + WebP, two widths). */
function Shot({ id, mobile, sizes, alt = "", className }: { id: string; mobile?: boolean; sizes: string; alt?: string; className?: string }) {
  const [a, b] = mobile ? [390, 780] : [1024, 2048];
  const set = (f: string) => `/shots/${id}-${a}.${f} ${a}w, /shots/${id}-${b}.${f} ${b}w`;
  return (
    <picture className={className}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <img
        ref={predecode}
        src={`/shots/${id}-${a}.webp`}
        srcSet={set("webp")}
        sizes={sizes}
        width={mobile ? 390 : 1024}
        height={mobile ? 844 : 640}
        alt={alt}
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}

function Head({ eyebrow, children, intro, id, center }: { eyebrow: string; children: React.ReactNode; intro?: string; id?: string; center?: boolean }) {
  return (
    <header className={center ? "hm-head is-center" : "hm-head"} data-rv-group>
      <p className="hm-eyebrow" data-rv>{eyebrow}</p>
      <h2 className="hm-h2" id={id} data-rv>{children}</h2>
      {intro && <p className="hm-intro" data-rv>{intro}</p>}
    </header>
  );
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/* ── Work: horizontal gallery of real live sites ─────────────────────── */
export function Work() {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);

  // A native sideways rail (owner request: the old pin turned a scroll DOWN into a slide
  // SIDEWAYS). Touch, trackpad, shift+wheel, mouse drag and the arrows move it; a plain
  // vertical wheel or swipe just carries on down the page. One rAF per rail scroll writes
  // transform and opacity only; layout is measured on mount and on resize.
  useIsoLayoutEffect(() => {
    const sec = ref.current;
    if (!sec) return;
    const rail = sec.querySelector<HTMLElement>(".wk-rail")!;
    const track = sec.querySelector<HTMLElement>(".wk-track")!;
    const cards = Array.from(sec.querySelectorAll<HTMLElement>(".wk-card"));
    const phones = cards.map((c) => c.querySelector<HTMLElement>(".wk-phone"));
    const idx = sec.querySelector<HTMLElement>(".wk-idx")!;
    const meter = sec.querySelector<HTMLElement>(".wk-meter i")!;
    const [prevB, nextB] = Array.from(sec.querySelectorAll<HTMLButtonElement>(".wk-arr"));
    const w = writer();
    const still = isStatic();
    const smooth = (): ScrollBehavior =>
      still || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    let rtl = false;
    let weak = false;
    let railW = 1;
    let max = 0;
    let centers: number[] = [];
    let snaps: number[] = [];
    let lastIdx = -1;
    let edges = "";
    let raf = 0;
    // logical position from the start edge; RTL scrollLeft runs from 0 down to -max
    const pos = () => Math.abs(rail.scrollLeft);
    const setX = (x: number, behavior: ScrollBehavior) => rail.scrollTo({ left: rtl ? -x : x, behavior });

    const update = () => {
      raf = 0;
      const x = pos();
      w(meter, "transform", `scaleX(${(max > 0 ? Math.min(x / max, 1) : 0).toFixed(4)})`);
      let best = 0;
      let bestD = Infinity;
      for (let i = 0; i < cards.length; i++) {
        const rel = (centers[i] - x - railW / 2) / railW;
        const d = Math.abs(rel);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
        if (still) continue;
        const a = Math.min(d, 1);
        w(cards[i], "transform", `scale(${(1 - a * 0.07).toFixed(4)})`);
        w(cards[i], "opacity", (1 - a * 0.5).toFixed(3));
        // weak tiers: no phone parallax, so a dimmed card stays one layer (no render surface per card)
        if (!weak) w(phones[i], "transform", `translate3d(${((rtl ? 1 : -1) * rel * 36).toFixed(1)}px,0,0)`);
      }
      if (best !== lastIdx) {
        lastIdx = best;
        idx.textContent = pad2(Math.min(best + 1, SITES.length));
      }
      const e = `${x <= 2 ? 1 : 0}${x >= max - 2 ? 1 : 0}`;
      if (e !== edges) {
        edges = e;
        prevB.setAttribute("aria-disabled", String(e[0] === "1"));
        nextB.setAttribute("aria-disabled", String(e[1] === "1"));
      }
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const measure = () => {
      weak = isWeak();
      rtl = getComputedStyle(sec).direction === "rtl";
      railW = rail.clientWidth || 1;
      max = Math.max(0, rail.scrollWidth - railW);
      const tw = track.offsetWidth;
      centers = cards.map((c) => {
        const mid = c.offsetLeft + c.offsetWidth / 2;
        return rtl ? tw - mid : mid;
      });
      snaps = centers.map((c) => Math.min(Math.max(c - railW / 2, 0), max));
      queue();
    };
    // next / previous snap stop from x (the first and last cards clamp to the rail ends)
    const stop = (x: number, dir: number) =>
      dir > 0 ? snaps.find((s) => s > x + 4) : [...snaps].reverse().find((s) => s < x - 4);
    const go = (dir: number) => {
      const t = stop(pos(), dir);
      if (t !== undefined) setX(t, smooth());
    };
    const onPrev = () => go(-1);
    const onNext = () => go(1);

    // Wheel: Lenis (gestureOrientation vertical) eats any wheel with a deltaY and its
    // allowNestedScroll only looks for vertical scrollers, so a sideways trackpad swipe
    // with a little vertical noise never reached the rail. Sideways-led wheels (and
    // shift+wheel) stop here and scroll the rail natively; vertical ones bubble to Lenis.
    // In RTL a shift+wheel down would scroll physically right, back toward the start, so
    // there each wheel burst steps one card in reading order instead.
    let sideUntil = 0;
    let stepUntil = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || max <= 0) return;
      const ax = Math.abs(e.deltaX);
      const ay = Math.abs(e.deltaY);
      if (rtl && e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        if (e.timeStamp >= stepUntil) go(Math.sign(e.deltaX || e.deltaY));
        stepUntil = e.timeStamp + 350;
        return;
      }
      if (ax > ay || e.shiftKey || (ax > 0 && e.timeStamp < sideUntil)) {
        if (ax > ay) sideUntil = e.timeStamp + 160;
        e.stopPropagation();
      }
    };

    // Mouse drag (mouse only: touch and pen pan natively). Snap is off while dragging and
    // comes back once the glide to the chosen card ends, so it never jumps.
    type Drag = { id: number; x0: number; s0: number; on: boolean; lx: number; lt: number; v: number };
    let drag: Drag | null = null;
    let eatUntil = 0;
    let unsnap = 0;
    const resnap = () => {
      window.clearTimeout(unsnap);
      rail.classList.remove("is-drag");
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || max <= 0) return;
      drag = { id: e.pointerId, x0: e.clientX, s0: rail.scrollLeft, on: false, lx: e.clientX, lt: e.timeStamp, v: 0 };
    };
    const onMove = (e: PointerEvent) => {
      const d = drag;
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x0;
      if (!d.on) {
        if (Math.abs(dx) < 6) return;
        d.on = true;
        resnap();
        rail.classList.add("is-drag");
        rail.setPointerCapture(e.pointerId);
      }
      const dt = e.timeStamp - d.lt;
      if (dt > 0) d.v = (e.clientX - d.lx) / dt;
      d.lx = e.clientX;
      d.lt = e.timeStamp;
      rail.scrollLeft = d.s0 - dx;
    };
    const onUp = (e: PointerEvent) => {
      const d = drag;
      if (!d || e.pointerId !== d.id) return;
      drag = null;
      if (!d.on) return;
      eatUntil = performance.now() + 120;
      const x = pos();
      const v = e.timeStamp - d.lt > 90 ? 0 : d.v;
      // a flick moves one card on; a slow release settles on the nearest card
      const fwd = rtl ? v : -v;
      let t = Math.abs(v) > 0.25 ? stop(x, fwd) : undefined;
      if (t === undefined) t = snaps.reduce((b, s) => (Math.abs(s - x) < Math.abs(b - x) ? s : b), 0);
      setX(t, smooth());
      if (Math.abs(t - x) < 1) return resnap();
      rail.addEventListener("scrollend", resnap, { once: true });
      unsnap = window.setTimeout(resnap, 900);
    };
    const onClick = (e: MouseEvent) => {
      if (performance.now() < eatUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    const noDrag = (e: DragEvent) => e.preventDefault();

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(rail);
    ro.observe(track);
    const cold = still ? null : warmImages(sec);
    rail.addEventListener("scroll", queue, { passive: true });
    rail.addEventListener("wheel", onWheel, { passive: false });
    rail.addEventListener("pointerdown", onDown);
    rail.addEventListener("pointermove", onMove);
    rail.addEventListener("pointerup", onUp);
    rail.addEventListener("pointercancel", onUp);
    rail.addEventListener("click", onClick, true);
    rail.addEventListener("dragstart", noDrag);
    prevB.addEventListener("click", onPrev);
    nextB.addEventListener("click", onNext);
    return () => {
      cancelAnimationFrame(raf);
      resnap();
      ro.disconnect();
      cold?.();
      rail.removeEventListener("scroll", queue);
      rail.removeEventListener("wheel", onWheel);
      rail.removeEventListener("pointerdown", onDown);
      rail.removeEventListener("pointermove", onMove);
      rail.removeEventListener("pointerup", onUp);
      rail.removeEventListener("pointercancel", onUp);
      rail.removeEventListener("click", onClick, true);
      rail.removeEventListener("dragstart", noDrag);
      rail.removeEventListener("scrollend", resnap);
      prevB.removeEventListener("click", onPrev);
      nextB.removeEventListener("click", onNext);
    };
  }, []);

  return (
    <section className="hm wk" id="work" ref={ref} aria-labelledby="wk-h">
      <div className="hm-wrap wk-head">
        <Head eyebrow={L.workEyebrow} id="wk-h" intro={L.workIntro}>{L.workH}</Head>
        <div className="wk-side">
          <div className="wk-nav">
            <button type="button" className="wk-arr" aria-label={L.workPrev} aria-controls="wk-rail" aria-disabled="true">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            </button>
            <button type="button" className="wk-arr" aria-label={L.workNext} aria-controls="wk-rail" aria-disabled="false">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </div>
          <div className="wk-count" aria-hidden="true">
            <p dir="ltr"><span className="wk-idx">01</span><span className="wk-of"> / {pad2(SITES.length)}</span></p>
            <span className="wk-meter"><i /></span>
            <span className="wk-of">{L.workOf}</span>
          </div>
        </div>
      </div>
      <div className="wk-rail" id="wk-rail">
        <ol className="wk-track">
          {SITES.map((s) => {
            // a site without a url is shown but never linked (owner request)
            const inner = (
              <>
                <span className="wk-core">
                  <span className="wk-bar" aria-hidden="true">
                    <i /><i /><i />
                    {s.host && <span className="wk-url">{s.host}</span>}
                  </span>
                  <Shot className="wk-media" id={s.desk} sizes="(max-width: 767px) 80vw, 600px" alt={`${s.host ?? s.name.en} home page`} />
                </span>
                <span className="wk-phone" aria-hidden="true">
                  <Shot id={s.mob} mobile sizes="(max-width: 767px) 22vw, 150px" />
                </span>
              </>
            );
            return (
              <li className="wk-card" key={s.key}>
                {s.url ? (
                  <a className="wk-shell" href={s.url} target="_blank" rel="noopener" aria-label={`${L.visit}: ${s.host}`}>{inner}</a>
                ) : (
                  <div className="wk-shell">{inner}</div>
                )}
                <div className="wk-meta">
                  <p className="wk-tag">{s.tag[lang]}</p>
                  <h3 className="wk-name">{s.name[lang]}</h3>
                  <p className="wk-line">{s.line[lang]}</p>
                  {(s.url || s.caseStudy) && (
                    <p className="wk-links">
                      {s.url && <a href={s.url} target="_blank" rel="noopener">{L.visit} <IcoOut /></a>}
                      {s.caseStudy && <a href={localePath(lang, s.caseStudy)}>{L.caseStudy}</a>}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
          <li className="wk-card wk-end">
            <p className="wk-end-h">{L.allWorkH}</p>
            <Btn kind="ghost" href={localePath(lang, "/work/")}>{L.allWork}</Btn>
          </li>
        </ol>
      </div>
    </section>
  );
}

/* ── Services: sticky card stack, each card a real artifact ──────────── */
function Art({ kind }: { kind: ArtKind }) {
  const lang = useLang();
  if (kind === "web") {
    return (
      <div className="sv-art sv-art--web" aria-hidden="true">
        <span className="sv-win"><span className="sv-winbar"><i /><i /><i /></span><Shot id="knightsgate-desktop-hero" sizes="(max-width: 767px) 80vw, 520px" /></span>
        <span className="sv-ph"><Shot id="kaakbsemsom-mobile-hero" mobile sizes="140px" /></span>
      </div>
    );
  }
  if (kind === "apps") {
    return (
      <div className="sv-art sv-art--apps" aria-hidden="true">
        <span className="sv-ph sv-ph--a"><Shot id="hr-mobile-home" mobile sizes="(max-width: 767px) 36vw, 200px" /></span>
        <span className="sv-ph sv-ph--b"><Shot id="letterlock-mobile-hero" mobile sizes="(max-width: 767px) 36vw, 200px" /></span>
      </div>
    );
  }
  if (kind === "auto") {
    return (
      <ol className="sv-art sv-art--auto">
        {FLOW[lang].map(([t, d], i) => (
          <li className="sv-node" key={t} style={{ "--i": i } as React.CSSProperties}>
            <span className="sv-node-ico" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                {i === 0 && <path d="M4 18l1.4-3.6A7.5 7.5 0 1 1 9 18.2L4 18z" />}
                {i === 1 && <><ellipse cx="12" cy="6" rx="7" ry="2.6" /><path d="M5 6v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 12v6c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-6" /></>}
                {i === 2 && <><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" /></>}
                {i === 3 && <><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></>}
              </svg>
              {i === 0 && <b className="sv-live" />}
            </span>
            <span className="sv-node-t">{t}</span>
            <span className="sv-node-d">{d}</span>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <div className="sv-art sv-art--soft" aria-hidden="true">
      <span className="sv-win"><span className="sv-winbar"><i /><i /><i /></span><Shot id="hr-people" sizes="(max-width: 767px) 80vw, 560px" /></span>
    </div>
  );
}

export function Services() {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);

  useIsoLayoutEffect(() => {
    const sec = ref.current;
    if (!sec || isStatic()) return;
    const stack = sec.querySelector<HTMLElement>(".sv-stack")!;
    const cards = Array.from(stack.querySelectorAll<HTMLElement>(".sv-card"));
    const shells = cards.map((c) => c.querySelector<HTMLElement>(".sv-shell"));
    const dims = cards.map((c) => c.querySelector<HTMLElement>(".sv-dim"));
    const w = writer();
    const n = cards.length;
    let s: number[] = [];
    let D: number[] = [];
    let start = 0;
    let end = 1;
    return addScene({
      warm: sec,
      measure: () => {
        let acc = absTop(stack);
        const hs: number[] = [];
        const st: number[] = [];
        const tops: number[] = [];
        cards.forEach((c, i) => {
          const cs = getComputedStyle(c);
          tops[i] = acc;
          hs[i] = c.offsetHeight;
          st[i] = parseFloat(cs.top) || 0;
          acc += hs[i] + (parseFloat(cs.marginBottom) || 0);
        });
        s = tops.map((t, i) => t - st[i]);
        D = cards.map((_, i) => (i ? Math.max(1, hs[i - 1] + st[i - 1] - st[i]) : 1));
        start = s[0];
        end = s[n - 1];
        return [start, end];
      },
      update: (p) => {
        const yd = start + p * (end - start);
        for (let i = 0; i < n - 1; i++) {
          let depth = 0;
          for (let k = i + 1; k < n; k++) depth += clamp01((yd - (s[k] - D[k])) / D[k]);
          w(shells[i], "transform", `scale(${(1 - depth * 0.05).toFixed(4)})`);
          w(dims[i], "opacity", (Math.min(depth, 1) * 0.62).toFixed(3));
        }
      },
    });
  }, []);

  return (
    <section className="hm sv" id="services" ref={ref} aria-labelledby="sv-h">
      <div className="hm-wrap">
        <Head eyebrow={L.svcEyebrow} id="sv-h" intro={L.svcIntro}>{L.svcH}</Head>
        <ol className="sv-stack">
          {SERVICES[lang].map((s, i) => (
            <li className={`sv-card sv-card--${s.art}`} key={s.t} style={{ "--i": i } as React.CSSProperties}>
              <div className="sv-shell">
                <div className="sv-core">
                  <div className="sv-text">
                    <span className="sv-num" dir="ltr">{pad2(i + 1)} <span>/ 04</span></span>
                    <h3 className="sv-t">{s.t}</h3>
                    <p className="sv-d">{s.d}</p>
                    <ul className="sv-e">{s.e.map((e) => <li key={e}>{e}</li>)}</ul>
                    <p className="sv-cap">{s.cap}</p>
                  </div>
                  <Art kind={s.art} />
                </div>
                <span className="sv-dim" aria-hidden="true" />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ── Process: the line draws down an S-path, steps light as it passes ── */
export function Process() {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);

  useIsoLayoutEffect(() => {
    const sec = ref.current;
    if (!sec) return;
    const field = sec.querySelector<HTMLElement>(".pr-field")!;
    const svg = sec.querySelector<SVGSVGElement>(".pr-svg--track")!;
    const svgD = sec.querySelector<SVGSVGElement>(".pr-svg--draw")!;
    const reveal = sec.querySelector<HTMLElement>(".pr-reveal")!;
    const trackP = svg.querySelector<SVGPathElement>(".pr-track")!;
    const drawP = svgD.querySelector<SVGPathElement>(".pr-draw")!;
    const head = sec.querySelector<HTMLElement>(".pr-head")!;
    const steps = Array.from(sec.querySelectorAll<HTMLElement>(".pr-step"));
    const nodes = steps.map((s) => s.querySelector<HTMLElement>(".pr-node")!);
    const w = writer();
    const N = 240;
    const sx = new Float32Array(N);
    const sy = new Float32Array(N);
    let fh = 1;
    let y0 = 0;
    let y1 = 1;
    let nodeY: number[] = [];
    const lit: boolean[] = [];

    const build = (): [number, number] => {
      const fr = field.getBoundingClientRect();
      const pts = nodes.map((n) => {
        const r = n.getBoundingClientRect();
        return [r.left + r.width / 2 - fr.left, r.top + r.height / 2 - fr.top];
      });
      nodeY = pts.map((p) => p[1]);
      const lead = Math.min(90, fr.height * 0.06);
      y0 = pts[0][1] - lead;
      y1 = pts[pts.length - 1][1] + lead;
      let d = `M${pts[0][0]},${y0} L${pts[0][0]},${pts[0][1]}`;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1];
        const [bx, by] = pts[i];
        const m = (by - ay) / 2;
        d += ` C${ax},${ay + m} ${bx},${by - m} ${bx},${by}`;
      }
      d += ` L${pts[pts.length - 1][0]},${y1}`;
      fh = fr.height;
      svg.setAttribute("viewBox", `0 0 ${fr.width} ${fr.height}`);
      svgD.setAttribute("viewBox", `0 0 ${fr.width} ${fr.height}`);
      trackP.setAttribute("d", d);
      drawP.setAttribute("d", d);
      const len = drawP.getTotalLength() || 1;
      for (let j = 0; j < N; j++) {
        const pt = drawP.getPointAtLength((len * j) / (N - 1));
        sx[j] = pt.x;
        sy[j] = pt.y;
      }
      const top = absTop(field);
      const line = window.innerHeight * 0.62;
      return [top + y0 - line, top + y1 - line];
    };

    const update = (p: number) => {
      const yt = y0 + p * (y1 - y0);
      let lo = 0;
      let hi = N - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (sy[mid] < yt) lo = mid + 1;
        else hi = mid;
      }
      const j = lo;
      const jp = Math.max(0, j - 1);
      const span = sy[j] - sy[jp];
      const f = span > 0.01 ? clamp01((yt - sy[jp]) / span) : 1;
      const x = sx[jp] + (sx[j] - sx[jp]) * f;
      const y = sy[jp] + (sy[j] - sy[jp]) * f;
      // The path only ever runs downward, so "drawn up to yt" is a horizontal cut.
      // Two counter-moving transforms (clip box up, line back down) reveal it on the
      // compositor: the line is rastered once instead of repainting the SVG per frame.
      const cut = Math.max(0, fh - yt).toFixed(1);
      w(reveal, "transform", `translate3d(0,-${cut}px,0)`);
      w(svgD, "transform", `translate3d(0,${cut}px,0)`);
      w(head, "transform", `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`);
      w(head, "opacity", p > 0.001 && p < 0.999 ? "1" : "0");
      steps.forEach((s, i) => {
        const on = yt >= nodeY[i] - 2;
        if (on !== lit[i]) {
          lit[i] = on;
          s.classList.toggle("is-lit", on);
        }
      });
    };

    if (isStatic()) {
      build();
      update(1);
      return;
    }
    return addScene({ measure: build, update });
  }, [lang]);

  return (
    <section className="hm pr" id="process" ref={ref} aria-labelledby="pr-h">
      <div className="hm-wrap">
        <Head eyebrow={L.procEyebrow} id="pr-h" intro={L.procIntro}>{L.procH}</Head>
        <div className="pr-field">
          <svg className="pr-svg pr-svg--track" aria-hidden="true" preserveAspectRatio="none">
            <path className="pr-track" />
          </svg>
          <div className="pr-reveal" aria-hidden="true">
            <svg className="pr-svg pr-svg--draw" preserveAspectRatio="none">
              <defs>
                <linearGradient id="pr-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#d1c4e9" />
                  <stop offset="1" stopColor="#a78bfa" />
                </linearGradient>
              </defs>
              <path className="pr-draw" stroke="url(#pr-grad)" />
            </svg>
          </div>
          <span className="pr-head" aria-hidden="true" />
          <ol className="pr-steps">
            {PROCESS[lang].map((s, i) => (
              <li className="pr-step" key={s.t}>
                <span className="pr-node" aria-hidden="true">{pad2(i + 1)}</span>
                <div className="pr-card">
                  <span className="pr-num" aria-hidden="true">{pad2(i + 1)}</span>
                  <h3 className="pr-t">{s.t}</h3>
                  <p className="pr-d">{s.d}</p>
                  <p className="pr-get">
                    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
                    {s.get}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ── RAL HR: prod's layout, now a sticky tour of the real product ────── */
export function RalHrBlock() {
  const lang = useLang();
  const L = T[lang];
  const facts = HR_FACTS[lang];
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);

  useIsoLayoutEffect(() => {
    const sec = ref.current;
    if (!sec || isStatic()) return;
    const tour = sec.querySelector<HTMLElement>(".hr-tour")!;
    const screens = Array.from(sec.querySelectorAll<HTMLElement>(".hr-screen"));
    const caps = Array.from(sec.querySelectorAll<HTMLElement>(".hr-cap-i"));
    const factEls = Array.from(sec.querySelectorAll<HTMLElement>(".hr-fact"));
    const bars = factEls.map((f) => f.querySelector<HTMLElement>(".hr-meter i"));
    const pin = sec.querySelector<HTMLElement>(".hr-pin")!;
    const win = sec.querySelector<HTMLElement>(".hr-win");
    const back = sec.querySelector<HTMLElement>(".hr-back");
    const slip = sec.querySelector<HTMLElement>(".hr-slip");
    const phone = sec.querySelector<HTMLElement>(".hr-phone");
    const w = writer();
    const steps = screens.length - 1;
    let active = -1;
    return addScene({
      warm: sec,
      // Range = the sticky travel (tour minus the 100svh pin), not innerHeight: phone toolbars
      // change innerHeight (and fire resize) on every direction change, which re-measured the
      // range mid-scroll and lurched the tour about a tenth of a screen while the finger held still.
      measure: () => {
        const top = absTop(tour);
        return [top, top + tour.offsetHeight - pin.offsetHeight];
      },
      update: (p) => {
        const s = p * steps;
        // o[k]: how far screen k has faded in over the one below it.
        const o = screens.map((_, k) => (k ? clamp01((s - (k - 1) - 0.3) / 0.4) : 1));
        for (let k = 0; k < screens.length; k++) {
          if (k) w(screens[k], "opacity", o[k].toFixed(3));
          w(caps[k], "opacity", (o[k] * (1 - (o[k + 1] ?? 0))).toFixed(3));
        }
        const intro = clamp01(s * 2.5);
        w(win, "transform", `scale(${(0.94 + 0.06 * intro).toFixed(4)})`);
        w(back, "transform", `translate3d(0,${(-s * 14).toFixed(1)}px,0)`);
        // entrance offsets stay inside the pin on short screens (1366x657): slip 40px, phone 28px + a small scale
        w(slip, "transform", `translate3d(0,${((1 - intro) * 40 - s * 10).toFixed(1)}px,0)`);
        w(slip, "opacity", intro.toFixed(3));
        const ph = clamp01((s - (steps - 1) - 0.2) / 0.6);
        w(phone, "transform", `translate3d(0,${((1 - ph) * 28).toFixed(1)}px,0) scale(${(0.94 + 0.06 * ph).toFixed(4)})`);
        w(phone, "opacity", ph.toFixed(3));
        bars.forEach((b, i) => w(b, "transform", `scaleX(${clamp01(s - i - 0.3).toFixed(4)})`));
        const a = Math.min(factEls.length - 1, Math.max(0, Math.floor(s - 0.5)));
        if (a !== active) {
          active = a;
          factEls.forEach((f, i) => f.classList.toggle("is-on", i === a));
        }
      },
    });
  }, []);

  return (
    <section className="hm hr" id="ralhr" ref={ref} aria-labelledby="hr-h">
      <div className="hm-wrap hr-head" data-rv-group>
        <p className="hm-eyebrow" data-rv>{L.hrEyebrow}</p>
        <h2 className="hr-title" id="hr-h" data-rv>
          <span className="hr-name">RAL HR</span>
          <span className="hr-sub">{L.hrSub}<span className="serif-accent">{L.hrAccent}</span></span>
        </h2>
        <p className="hm-intro" data-rv>{L.hrIntro}</p>
      </div>

      <div className="hr-tour">
        <div className="hr-pin">
          <div className="hm-wrap hr-grid">
            <figure className="hr-stage">
              <span className="hr-back" aria-hidden="true"><Shot id="hr-dashboard" sizes="(max-width: 899px) 60vw, 520px" /></span>
              <div className="hr-win">
                <div className="hr-win-core">
                  <div className="hr-bar">
                    <i /><i /><i />
                    <span className="hr-url">hr.raltech.dev</span>
                    <span className="hr-cap" aria-live="off">
                      {HR_SCREENS.map((sc, i) => (
                        <span className="hr-cap-i" key={sc.id} style={i ? { opacity: 0 } : undefined}>{sc.cap[lang]}</span>
                      ))}
                    </span>
                  </div>
                  <div className="hr-screens">
                    {HR_SCREENS.map((sc) => (
                      <Shot key={sc.id} className="hr-screen" id={sc.id} sizes="(max-width: 899px) 94vw, 780px" alt={L.hrAlt + sc.cap[lang]} />
                    ))}
                  </div>
                  <span className="hr-tint" aria-hidden="true" />
                </div>
              </div>
              <span className="hr-slip" aria-hidden="true"><Shot id="hr-payslip" sizes="(max-width: 899px) 40vw, 320px" /></span>
              <span className="hr-phone" aria-hidden="true"><Shot id="hr-mobile-pay" mobile sizes="(max-width: 899px) 24vw, 170px" /></span>
            </figure>
            <ol className="hr-facts">
              {facts.map((f, i) => (
                <li className={i ? "hr-fact" : "hr-fact is-on"} key={f.t}>
                  <span className="hr-fig">{f.fig}</span>
                  <span className="hr-fact-t">{f.t}</span>
                  <span className="hr-fact-d">{f.d}</span>
                  <span className="hr-meter" aria-hidden="true"><i /></span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <div className="hm-wrap hr-offer" data-rv-group>
        <p className="hr-price" data-rv>
          <span className="hr-price-from">{L.hrFrom}</span>
          <span className="hr-price-num">{L.hrPrice}</span>
          <span className="hr-price-per">{L.hrPer}</span>
        </p>
        <div className="hm-ctas" data-rv>
          <Btn kind="primary" href={localePath(lang, "/ral-hr/")}>{L.hrExplore}</Btn>
          <Btn kind="ghost" href={localePath(lang, "/ral-hr/") + "#demo"} out>{L.hrDemo}</Btn>
        </div>
        <p className="hr-candid" data-rv>{L.hrCandid}</p>
      </div>
    </section>
  );
}

/* ── Clients: prod's two rows of free-floating logos. A self-running CSS
   marquee (home.css, compositor only, every tier, stops only for
   prefers-reduced-motion) plus the UAT scroll drift on a wrapper: page
   scroll pushes each row along its running direction (one damped value
   from scrollStage), so the rows speed up while scrolling and ease back
   to the base speed. The offset wraps by one copy width, so it never
   runs out of logos. ──────────────────────────────────────────────── */
export function Clients() {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);

  useIsoLayoutEffect(() => {
    const sec = ref.current;
    if (!sec || isStatic()) return;
    const rows = Array.from(sec.querySelectorAll<HTMLElement>(".cl-row"));
    const drifts = rows.map((r) => r.querySelector<HTMLElement>(".cl-drift"));
    const tracks = rows.map((r) => r.querySelector<HTMLElement>(".cl-track"));
    const w = writer();
    let range = 0;
    let rtl = false;
    let copy: number[] = [];
    return addScene({
      measure: () => {
        const vw = window.innerWidth;
        range = vw * (vw < 768 ? 0.55 : 0.24);
        rtl = getComputedStyle(sec).direction === "rtl";
        copy = tracks.map((t) => (t ? t.getBoundingClientRect().width / 4 : 0));
        const top = absTop(sec);
        return [top - window.innerHeight, top + sec.offsetHeight];
      },
      update: (p) => {
        drifts.forEach((d, i) => {
          const c = copy[i];
          if (!d || !c) return;
          // row 0 runs toward the inline start, row 1 toward the end; scrolling down pushes each one forward
          const dir = (i ? 1 : -1) * (rtl ? -1 : 1);
          let x = (dir * p * range) % c;
          // keep the offset inside one copy on the side the 4 copies extend to (seamless, no gap)
          if (rtl ? x < 0 : x > 0) x += rtl ? c : -c;
          w(d, "transform", `translate3d(${x.toFixed(2)}px,0,0)`);
        });
      },
    });
  }, [lang]);

  const half = Math.ceil(CLIENTS.length / 2);
  const rows = [CLIENTS.slice(0, half), CLIENTS.slice(half)];

  return (
    <section className="hm cl" id="clients" ref={ref} aria-labelledby="cl-h">
      <div className="hm-wrap">
        <Head eyebrow={L.cliEyebrow} id="cl-h" intro={L.cliIntro} center>
          {L.cliH}<span className="serif-accent">{L.cliAccent}</span>
        </Head>
      </div>
      <div className="cl-rows" data-rv-group>
        {rows.map((row, r) => (
          <div className="cl-row" key={r} data-rv>
            <div className="cl-drift">
            <div className="cl-track">
              {[0, 1, 2, 3].flatMap((copy) =>
                row.map((c) => {
                  const dup = copy !== 1;
                  const img = <img src={`/assets/clients/${c.key}.webp`} alt={dup ? "" : c.name} loading="lazy" decoding="async" />;
                  const cls = `cl-logo cl-logo--${c.key}${c.href ? " is-linked" : ""}`;
                  return c.href ? (
                    <a
                      key={`${copy}-${c.key}`}
                      className={cls}
                      href={c.href}
                      target="_blank"
                      rel="noopener"
                      aria-label={`${L.cliVisit} ${c.name}`}
                      aria-hidden={dup || undefined}
                      tabIndex={dup ? -1 : undefined}
                    >
                      {img}
                      <span className="cl-label" aria-hidden="true">{L.cliVisit} {c.name}<IcoOut /></span>
                    </a>
                  ) : (
                    <span key={`${copy}-${c.key}`} className={cls} aria-hidden={dup || undefined}>{img}</span>
                  );
                }),
              )}
            </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Closing CTA ─────────────────────────────────────────────────────── */
export function Closing({ onContactClick }: { onContactClick: () => void }) {
  const lang = useLang();
  const L = T[lang];
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);

  return (
    <section className="hm end" id="start" ref={ref} aria-labelledby="end-h">
      <div className="hm-wrap end-inner" data-rv-group>
        <p className="hm-eyebrow" data-rv>{L.endEyebrow}</p>
        <h2 className="end-h" id="end-h" data-rv>{L.endH}</h2>
        <p className="end-sub" data-rv>{L.endSub}</p>
        <div className="hm-ctas" data-rv>
          <Btn kind="primary" onClick={onContactClick}>{L.endCta}</Btn>
          <Btn kind="ghost" href={WA} out>{L.endWa}</Btn>
        </div>
        <p className="end-mail" data-rv>
          <a href="mailto:info@raltech.dev">info@raltech.dev</a>
          <span aria-hidden="true"> · </span>
          <a href={WA} target="_blank" rel="noopener" dir="ltr">+973 3821 8181</a>
        </p>
      </div>
    </section>
  );
}
