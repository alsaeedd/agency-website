import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { useLang, localePath, type Lang } from "../../i18n";
import { getDeviceProfile } from "../../lib/deviceProfile";
import { DAMP, OVERLAYS, RESTS, SCENE_STARTS, WEB_RESTS, clamp01, getLenis, smooth } from "../../three/bus";
import type { Engine } from "../../three/engine";
import { JourneyStills, createStills, stillUrl, type Stills } from "./JourneyStills";
import "./Journey.css";

/**
 * v2 home hero: a scroll-driven 3D camera journey (docs/redesign/v2/PLAYBOOK.md).
 *
 * - The hero h1, sub and CTAs are real HTML, painted before any JS (SSR).
 * - A tall section scrolls a sticky stage. ONE gsap.ticker callback reads the
 *   scroll position (a number, never layout), damps it twice (dt-based) and
 *   writes the overlay (transform/opacity only) and the 3D frame.
 * - three.js loads after first paint (idle), renders into the stage canvas.
 * - T0/T1 or no WebGL2: the same stage, copy and progress over engine stills
 *   with CSS parallax (JourneyStills.tsx, .jr--stills); three.js never loads.
 * - Reduced motion: the same copy as a stacked sequence of those stills
 *   (html[data-reduced-motion="true"] or .jr--static).
 */

type Copy = { tag: string; line: string };
const T: Record<Lang, {
  eyebrow: string; h1: string; sub: string; cta: string; work: string;
  scenes: string[]; lines: Record<string, Copy>; chips: [string, string][]; apps: string;
  hrCta: string; endCta: string; scroll: string;
}> = {
  en: {
    eyebrow: "RAL Technologies, Bahrain",
    h1: "You have the idea. We build the rest.",
    sub: "Websites, apps, AI automation and our own payroll system, RAL HR. One team in Bahrain that scopes it, builds it and stays after launch.",
    cta: "Start a project",
    work: "See our work",
    scroll: "Scroll",
    scenes: ["The prompt", "Idea", "Scope", "Websites", "Apps", "AI + automation", "RAL HR", "Launch"],
    lines: {
      idea: { tag: "Idea", line: "Every project starts as one message." },
      scope: { tag: "Scope", line: "We ask the hard questions, then send a plan, a price and a date. In writing." },
      web: { tag: "Websites", line: "A website that loads fast, speaks Arabic and English, and brings in enquiries." },
      apps: { tag: "Apps", line: "An app your customers actually keep on their phone." },
      auto: { tag: "AI + automation", line: "Orders, invoices and follow-ups move on their own. Nobody retypes anything." },
      hr: { tag: "RAL HR", line: "Payroll that checks your WPS file before the bank does." },
      launch: { tag: "Launch", line: "Launch day. Then we stay for the fixes, the changes and the next idea." },
      end: { tag: "Your turn", line: "So, what are we building?" },
    },
    chips: [["Knights Gate Advisers", "kgadvisers.com"], ["Palm & Plate", "palmandplate.com"], ["Kaak Bsemsom", "kaakbsemsom.com"]],
    apps: "Letterlock, Palm & Plate, Al Johara, RAL HR",
    hrCta: "Explore RAL HR",
    endCta: "Start a project",
  },
  ar: {
    eyebrow: "RAL Technologies، البحرين",
    h1: "الفكرة عندك، والباقي علينا.",
    sub: "مواقع وتطبيقات وأتمتة بالذكاء الاصطناعي، ونظام الرواتب الخاص بنا RAL HR. فريق واحد في البحرين يحدد النطاق ويبني ويبقى معك بعد الإطلاق.",
    cta: "ابدأ مشروعك",
    work: "شاهد أعمالنا",
    scroll: "مرّر",
    scenes: ["الرسالة", "الفكرة", "النطاق", "المواقع", "التطبيقات", "الذكاء الاصطناعي والأتمتة", "RAL HR", "الإطلاق"],
    lines: {
      idea: { tag: "الفكرة", line: "كل مشروع يبدأ برسالة واحدة." },
      scope: { tag: "النطاق", line: "نطرح الأسئلة الصعبة، ثم نرسل خطة وسعرًا وموعدًا. مكتوبة." },
      web: { tag: "المواقع", line: "موقع سريع، بالعربية والإنجليزية، يجلب لك الاستفسارات." },
      apps: { tag: "التطبيقات", line: "تطبيق يبقى فعلًا على هواتف عملائك." },
      auto: { tag: "الذكاء الاصطناعي والأتمتة", line: "الطلبات والفواتير والمتابعات تتحرك وحدها. لا أحد يعيد إدخال شيء." },
      hr: { tag: "RAL HR", line: "رواتب تدقق ملف WPS قبل أن يصل إلى البنك." },
      launch: { tag: "الإطلاق", line: "يوم الإطلاق. ثم نبقى معك للإصلاحات والتعديلات والفكرة التالية." },
      end: { tag: "دورك", line: "إذن، ماذا سنبني؟" },
    },
    chips: [["Knights Gate Advisers", "kgadvisers.com"], ["Palm & Plate", "palmandplate.com"], ["Kaak Bsemsom", "kaakbsemsom.com"]],
    apps: "Letterlock، Palm & Plate، Al Johara، RAL HR",
    hrCta: "استكشف RAL HR",
    endCta: "ابدأ مشروعك",
  },
};

const LINE_KEYS = ["idea", "scope", "web", "apps", "auto", "hr", "launch", "end"] as const;

interface Props { onContactClick: () => void; onWork: () => void }

export default function Journey({ onContactClick, onWork }: Props) {
  const lang = useLang();
  const L = T[lang];
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current, stage = stageRef.current, host = canvasRef.current;
    if (!root || !stage || !host) return;
    const profile = getDeviceProfile();
    if (profile.reducedMotion) {
      root.classList.add("jr--static");
      // the stacked stills load only here (3D and stills modes never fetch these)
      root.querySelectorAll<HTMLImageElement>(".jr-still[data-src]").forEach((im) => { im.src = im.dataset.src!; });
      return;
    }
    // T0/T1 (low phones, weak GPUs, no WebGL) get the stills mode: no three.js request at all.
    let stills: Stills | null = null;
    const goStills = () => {
      if (stills) return;
      root.classList.add("jr--stills");
      stills = createStills(stage);
    };
    const hasGL2 = () => {
      try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
    };
    const use3D = profile.ptier >= 2 && hasGL2();
    if (!use3D) goStills();

    // ---- measurement (never in the loop) ----
    let start = 0, len = 1;
    const measure = () => {
      start = root.getBoundingClientRect().top + window.scrollY;
      len = Math.max(1, root.offsetHeight - stage.offsetHeight);
      engine?.resize();
      stills?.resize();
    };
    let rz = 0;
    const onResize = () => { window.clearTimeout(rz); rz = window.setTimeout(measure, 120); };
    const ro = new ResizeObserver(onResize);
    ro.observe(root);
    window.addEventListener("resize", onResize, { passive: true });

    // ---- inputs (cached numbers only) ----
    let nativeY = window.scrollY, touching = false, px = 0, py = 0;
    const onScroll = () => { nativeY = window.scrollY; };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = (e.clientX / window.innerWidth) * 2 - 1;
      py = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onTouch = (e: TouchEvent) => { touching = e.type === "touchstart" || e.type === "touchmove"; };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchend", onTouch, { passive: true });
    window.addEventListener("touchcancel", onTouch, { passive: true });

    let inView = true;
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; }, { rootMargin: "50px" });
    io.observe(root);

    // ---- overlay targets ----
    const ovEls = OVERLAYS.map((o) => root.querySelector<HTMLElement>(`[data-ov="${o.key}"]`));
    const chips = Array.from(root.querySelectorAll<HTMLElement>("[data-chip]"));
    const hudN = root.querySelector<HTMLElement>(".jr-hud-n");
    const hudL = root.querySelector<HTMLElement>(".jr-hud-l");
    const hudBar = root.querySelector<HTMLElement>(".jr-hud-bar i");
    const lastO = new Float32Array(OVERLAYS.length).fill(-1);
    const lastC = new Float32Array(chips.length).fill(-1);
    let lastScene = -1, lastBar = -1;

    const writeOv = (el: HTMLElement, o: number, dir: number) => {
      el.style.opacity = o.toFixed(3);
      el.style.transform = `translate3d(0,${((1 - o) * 26 * dir).toFixed(2)}px,0)`;
      // flip-only writes: re-setting the same value still dirties style on every frame
      const vis = o < 0.004 ? "hidden" : "visible", pe = o > 0.6 ? "auto" : "none";
      if (el.style.visibility !== vis) el.style.visibility = vis;
      if (el.style.pointerEvents !== pe) el.style.pointerEvents = pe;
    };

    // Copy fade windows [inStart, inEnd, outStart, outEnd]. The 3D keeps using OVERLAYS as is (engine.ts);
    // only the copy changes: where a scene's fade-out would cross the next fade-in, both are re-centred on
    // the midpoint with OV_GAP of empty stage between them, so two lines are never on screen together.
    const OV_FADE = 0.016, OV_GAP = 0.01;
    const ovWin = OVERLAYS.map((w, i) => { const f = i === 0 ? 0.035 : 0.022; return [w.in - f, w.in, w.out, w.out + f]; });
    for (let i = 0; i + 1 < ovWin.length; i++) {
      const a = ovWin[i], b = ovWin[i + 1];
      if (b[0] - a[3] >= OV_GAP - 1e-6) continue;
      const m = (OVERLAYS[i].out + OVERLAYS[i + 1].in) / 2;
      a[3] = m - OV_GAP / 2; a[2] = a[3] - OV_FADE;
      b[0] = m + OV_GAP / 2; b[1] = b[0] + OV_FADE;
    }

    const overlay = (p: number) => {
      for (let i = 0; i < OVERLAYS.length; i++) {
        const w = OVERLAYS[i], el = ovEls[i], v = ovWin[i];
        if (!el) continue;
        const o = (w.in < 0 ? 1 : smooth(v[0], v[1], p)) * (1 - smooth(v[2], v[3], p));
        if (Math.abs(o - lastO[i]) < 0.002) continue;
        lastO[i] = o;
        writeOv(el, o, p < w.rest ? 1 : -1);
      }
      for (let i = 0; i < chips.length; i++) {
        const r = WEB_RESTS[i];
        const a = i === 0 ? 0.376 : r - 0.02, b = i === chips.length - 1 ? 0.49 : r + 0.02;
        // hand off without overlap: the outgoing chip is gone before the next one fades in (they share one spot)
        const o = smooth(a, a + 0.008, p) * (1 - smooth(b - 0.008, b, p));
        if (Math.abs(o - lastC[i]) < 0.002) continue;
        lastC[i] = o;
        chips[i].style.opacity = o.toFixed(3);
        chips[i].style.transform = `translate3d(0,${((1 - o) * 10).toFixed(2)}px,0)`;
      }
      let s = 0;
      for (let i = 0; i < SCENE_STARTS.length; i++) if (p >= SCENE_STARTS[i] - 1e-4) s = i;
      if (s !== lastScene && hudN && hudL) {
        lastScene = s;
        hudN.textContent = String(s + 1).padStart(2, "0");
        hudL.textContent = L.scenes[s];
      }
      if (hudBar && Math.abs(p - lastBar) > 0.0005) {
        lastBar = p;
        hudBar.style.transform = `scaleY(${p.toFixed(4)})`;
      }
    };

    // ---- the one loop (gsap.ticker; Lenis ticks first, see App.tsx) ----
    let p1 = 0, p = 0, vel = 0, rawPrev = -1, idleT = 0, snapped = false;
    let force: number | null = null;
    let engine: Engine | null = null;
    measure();

    const tick = (time: number, deltaMs: number) => {
      const dt = Math.min(Math.max(deltaMs, 0.1) / 1000, 1 / 20);
      const lenis = getLenis();
      const y = lenis ? lenis.targetScroll : nativeY;
      const raw = force ?? clamp01((y - start) / len);
      if (force !== null) { p1 = p = raw; vel = 0; }
      else {
        const step = (raw - p1) * (1 - Math.exp(-DAMP.k1 * dt));
        const max = DAMP.maxRate * dt;
        p1 += step > max ? max : step < -max ? -max : step;
        const prev = p;
        p += (p1 - p) * (1 - Math.exp(-DAMP.k2 * dt));
        if (Math.abs(raw - p) < 2e-5 && Math.abs(raw - p1) < 2e-5) p1 = p = raw;
        const v = Math.abs(p - prev) / dt;
        vel = Math.max(v, vel * Math.pow(DAMP.velFriction, dt * 60));
      }

      // settle-snap (igloo auto-center): only near a rest, never while touching
      if (Math.abs(raw - rawPrev) > 1e-6) { idleT = 0; snapped = false; } else idleT += dt;
      rawPrev = raw;
      if (!snapped && !touching && force === null && idleT > DAMP.snapIdle && raw > 0.12 && raw < 0.985) {
        snapped = true;
        let best = RESTS[0];
        for (const r of RESTS) if (Math.abs(r - raw) < Math.abs(best - raw)) best = r;
        const d = Math.abs(best - raw);
        if (d > 0.006 && d < 0.05) {
          const top = start + best * len;
          if (lenis) lenis.scrollTo(top, { duration: 0.9, easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
          else window.scrollTo({ top, behavior: "smooth" });
        }
      }

      if (!inView) return;
      overlay(p);
      engine?.frame(p, vel, dt, time, px, py);
      stills?.frame(p);
    };
    gsap.ticker.add(tick);

    // ---- debug hooks for the harness / stills script ----
    const dbg = new URLSearchParams(location.search).has("jdebug");
    if (dbg) {
      (window as unknown as { __journey: unknown }).__journey = {
        goto: (v: number | null) => { force = v; },
        still: (w: number, h: number) => engine?.still(w, h) ?? null,
        ready: () => !!engine,
        mode: () => (stills ? "stills" : engine ? "3d" : "boot"),
        stats: () => engine?.stats() ?? null,
      };
    }

    // ---- lazy 3D after first paint ----
    let disposed = false, gone3D = false, handoff = 0;
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const boot = () => {
      if (gone3D) return;
      import("../../three/engine")
        .then((m) => m.createEngine({ host, lang, tier: getDeviceProfile().ptier, coarse: profile.coarse || profile.phone }))
        .then((e) => {
          if (disposed || gone3D) { e.dispose(); return; }
          engine = e;
          engine.resize();
          host.classList.add("is-on");
        })
        .catch((err) => { console.warn("[journey] 3D unavailable, stills fallback", err); goStills(); stills?.resize(); });
    };
    const bootId = !use3D ? 0 : ric ? ric(boot, { timeout: 1200 }) : window.setTimeout(boot, 300);

    // ---- live drop on a touch device (T2 -> T1): hand the stage to the stills, no blank frame ----
    // The stills fade in over the still-running canvas once the current scene has decoded (5 s cap),
    // then the engine goes. Scroll length and copy layout are the same in both modes (.jr--was3d
    // keeps the hero's slab row), so nothing moves under the reader.
    const onTier = (ev: Event) => {
      const t = (ev as CustomEvent<{ tier: number }>).detail?.tier;
      if (!(profile.coarse || profile.phone) || !use3D || gone3D || typeof t !== "number" || t >= 2) return;
      gone3D = true;
      root.classList.add("jr--was3d");
      if (!engine) { goStills(); stills?.resize(); return; }
      root.classList.add("jr--handoff");
      // one snapshot of the live view (DPR as live T2) becomes the current scene's still: no shift when it fades in
      let snap: { p: number; url: string } | undefined;
      try {
        const k = Math.min(window.devicePixelRatio || 1, 1.5);
        const url = engine.still(Math.round((host.clientWidth || stage.clientWidth) * k), Math.round((host.clientHeight || stage.clientHeight) * k));
        if (url && url.startsWith("data:image/") && url.length > 2000) snap = { p, url };
      } catch { /* the baked still for this scene is used */ }
      const s = createStills(stage, snap);
      stills = s;
      const t0 = performance.now();
      const wait = () => {
        if (disposed) return;
        if (!s.settled() && performance.now() - t0 < 5000) { handoff = window.setTimeout(wait, 100); return; }
        root.classList.add("jr--handoff-in");
        handoff = window.setTimeout(() => {
          root.classList.add("jr--stills");
          root.classList.remove("jr--handoff", "jr--handoff-in");
          const old = engine;
          engine = null;
          old?.dispose();
        }, 650);
      };
      wait();
    };
    window.addEventListener("ral:tier", onTier);

    return () => {
      disposed = true;
      window.removeEventListener("ral:tier", onTier);
      window.clearTimeout(handoff);
      const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      if (cic && "requestIdleCallback" in window) cic(bootId); else window.clearTimeout(bootId);
      gsap.ticker.remove(tick);
      ro.disconnect();
      io.disconnect();
      window.clearTimeout(rz);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchend", onTouch);
      window.removeEventListener("touchcancel", onTouch);
      engine?.dispose();
      engine = null;
      stills?.dispose();
      stills = null;
      root.classList.remove("jr--stills", "jr--was3d", "jr--handoff", "jr--handoff-in");
    };
  }, [lang, L]);

  return (
    <section ref={rootRef} className="jr" id="journey" aria-label={L.h1}>
      <div ref={stageRef} className="jr-stage">
        <div ref={canvasRef} className="jr-canvas" aria-hidden="true" />
        <JourneyStills />
        <div className="jr-vignette" aria-hidden="true" />

        <div className="jr-ov jr-hero" data-ov="hero">
          <p className="jr-eyebrow">{L.eyebrow}</p>
          <h1 className="jr-h1">{L.h1}</h1>
          <p className="jr-sub">{L.sub}</p>
          <div className="jr-ctas">
            <button type="button" className="jr-btn jr-btn--primary" onClick={onContactClick}>{L.cta}</button>
            <button type="button" className="jr-btn jr-btn--ghost" onClick={onWork}>{L.work}</button>
          </div>
          <div className="jr-slot" aria-hidden="true" />
          <span className="jr-scroll" aria-hidden="true">{L.scroll}<i /></span>
        </div>

        {LINE_KEYS.map((k, i) => (
          <div key={k} className={`jr-ov jr-line jr-line--${k}`} data-ov={k}>
            <img className="jr-still" data-src={stillUrl(k)} alt="" loading="lazy" decoding="async" width={1280} height={720} />
            <div className="jr-copy">
              <p className="jr-tag"><span>{String(i + 1).padStart(2, "0")}</span>{L.lines[k].tag}</p>
              <p className="jr-text">{L.lines[k].line}</p>
              {k === "web" && (
                <div className="jr-chips">
                  {L.chips.map(([n, u], j) => (
                    <span key={u} className="jr-chip" data-chip={j}><b>{n}</b>{u}</span>
                  ))}
                </div>
              )}
              {k === "apps" && <p className="jr-note">{L.apps}</p>}
              {k === "hr" && <a className="jr-btn jr-btn--ghost" href={localePath(lang, "/ral-hr/")}>{L.hrCta}</a>}
              {k === "end" && (
                <div className="jr-ctas">
                  <button type="button" className="jr-btn jr-btn--primary" onClick={onContactClick}>{L.endCta}</button>
                  <button type="button" className="jr-btn jr-btn--ghost" onClick={onWork}>{L.work}</button>
                </div>
              )}
            </div>
          </div>
        ))}

        <div className="jr-hud" aria-hidden="true">
          <span className="jr-hud-n">01</span>
          <span className="jr-hud-bar"><i /></span>
          <span className="jr-hud-l">{L.scenes[0]}</span>
        </div>
      </div>
    </section>
  );
}
