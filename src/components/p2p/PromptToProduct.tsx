import { useRef } from "react";
import { useIsoLayoutEffect } from "../../isoLayoutEffect";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLang, localePath } from "../../i18n";
import { getDeviceProfile } from "../../lib/deviceProfile";
import "./PromptToProduct.css";

/**
 * "Prompt to Product": the home hero + scroll story in one sticky stage.
 * One ScrollTrigger scrubs one timeline. CSS position: sticky holds the
 * stage (no GSAP pin). Only transform / opacity / clip-path animate.
 * Static mode (html[data-motion="static"], set at boot for T0 or
 * reduced motion) shows the same content as a plain stacked page.
 */

const T = {
  en: {
    prompt: "build me a business",
    h1a: "You bring the idea.",
    h1b: "We ship the business.",
    sub: "Websites, apps, AI automation and payroll, built in Bahrain by a small team that picks up the phone. Scroll and watch one come together.",
    cta: "Start a project",
    watch: "Watch it build",
    caps: [
      ["Custom software", "Real code, written for you. No templates."],
      ["Design", "Structure first. Pixels second."],
      ["Websites", "Fast, bilingual, and built to sell."],
      ["Apps", "The same idea, in your customer's pocket."],
      ["AI + Automation", "The busywork runs itself while you sleep."],
      ["RAL HR", "Payroll done before your coffee is."],
    ],
    hrLink: "See RAL HR",
    site: { brand: "Karak House", nav: ["Menu", "Visit", "Catering"], h: "Chai worth the drive.", p: "Fresh karak, every day, in Manama.", b: "Order now", cards: ["Menu", "Locations", "Catering"] },
    app: { hi: "Morning, Sara", usual: "Your usual", item: "Karak, less sugar", re: "Reorder", loyal: "7 of 10 cups", tabs: ["Home", "Order", "Rewards"] },
    flow: [["New lead on WhatsApp", "trigger"], ["AI qualifies it", "agent"], ["Booked in your CRM", "sync"], ["Invoice sent", "done"]],
    pay: { title: "Payroll", month: "November", run: "Running payroll", done: "Paid. WPS file ready.", total: "Total" },
    people: ["Fatima A.", "Yusuf K.", "Maryam S.", "Ali H."],
    shipH: "That's the whole trick. Your turn.",
    shipP: "Tell us what you want built. We reply on WhatsApp, usually the same day.",
    ship: "Ship it",
  },
  ar: {
    prompt: "ابنِ لي مشروعًا",
    h1a: "أنت تحمل الفكرة.",
    h1b: "ونحن نُطلق المشروع.",
    sub: "مواقع، وتطبيقات، وأتمتة بالذكاء الاصطناعي، ورواتب. نبنيها في البحرين بفريق صغير يرد على هاتفه. مرّر للأسفل وشاهد مشروعًا يكتمل أمامك.",
    cta: "ابدأ مشروعك",
    watch: "شاهده يُبنى",
    caps: [
      ["برمجيات مخصصة", "كود حقيقي يُكتب لك. بلا قوالب جاهزة."],
      ["التصميم", "الهيكل أولًا، ثم التفاصيل."],
      ["المواقع", "سريعة، بلغتين، ومصممة لتبيع."],
      ["التطبيقات", "الفكرة نفسها، في جيب عميلك."],
      ["الذكاء الاصطناعي والأتمتة", "الأعمال الروتينية تنجز نفسها وأنت نائم."],
      ["RAL HR", "الرواتب جاهزة قبل أن تبرد قهوتك."],
    ],
    hrLink: "تعرّف على RAL HR",
    site: { brand: "بيت الكرك", nav: ["القائمة", "زورونا", "الضيافة"], h: "كرك يستحق المشوار.", p: "كرك طازج كل يوم في المنامة.", b: "اطلب الآن", cards: ["القائمة", "الفروع", "الضيافة"] },
    app: { hi: "صباح الخير يا سارة", usual: "طلبك المعتاد", item: "كرك، سكر خفيف", re: "اطلب مجددًا", loyal: "٧ من ١٠ أكواب", tabs: ["الرئيسية", "اطلب", "المكافآت"] },
    flow: [["عميل جديد على واتساب", "trigger"], ["الذكاء الاصطناعي يؤهله", "agent"], ["يُسجَّل في نظام العملاء", "sync"], ["أُرسلت الفاتورة", "done"]],
    pay: { title: "الرواتب", month: "نوفمبر", run: "جارٍ صرف الرواتب", done: "تم الصرف. ملف WPS جاهز.", total: "الإجمالي" },
    people: ["فاطمة ع.", "يوسف ك.", "مريم س.", "علي ح."],
    shipH: "هذه هي الحكاية كلها. الآن دورك.",
    shipP: "أخبرنا بما تريد أن نبنيه. نرد على واتساب، غالبًا في اليوم نفسه.",
    ship: "أطلِقه",
  },
};

const AMOUNTS = ["1,250.000", "980.500", "1,410.000", "860.250"];

const CODE: [string, string][][] = [
  [["c", "// build me a business"]],
  [["k", "import"], ["p", " { studio } "], ["k", "from"], ["s", ' "@ral/kit"'], ["p", ";"]],
  [["k", "const"], ["p", " site = studio."], ["f", "web"], ["p", "({ lang: ["], ["s", '"en"'], ["p", ", "], ["s", '"ar"'], ["p", "] });"]],
  [["k", "const"], ["p", " app = site."], ["f", "toApp"], ["p", "({ ios, android });"]],
  [["p", "app."], ["f", "on"], ["p", "("], ["s", '"lead"'], ["p", ", ai."], ["f", "qualify"], ["p", ");"]],
  [["p", "hr.payroll."], ["f", "run"], ["p", "({ wps: "], ["k", "true"], ["p", " });"]],
  [["f", "ship"], ["p", "(site, app);"]],
];

interface Props {
  onContactClick: () => void;
  onWatch: () => void;
}

export default function PromptToProduct({ onContactClick, onWatch }: Props) {
  const lang = useLang();
  const t = T[lang];
  const root = useRef<HTMLElement>(null);

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    // Pause the caret blink while the section is off screen.
    const io = new IntersectionObserver(([e]) => el.classList.toggle("is-off", !e.isIntersecting));
    io.observe(el);
    if (document.documentElement.dataset.motion === "static") return () => io.disconnect();

    const scrub = getDeviceProfile().ptier >= 2 ? 0.5 : true;
    const mm = gsap.matchMedia();
    mm.add({ desk: "(min-width: 768px)", mob: "(max-width: 767.98px)" }, (ctx) => {
      const desk = !!ctx.conditions?.desk;
      const q = gsap.utils.selector(el);
      const frame = q(".p2p-frame")[0] as HTMLElement;
      const inset = () => {
        const w = frame.offsetWidth;
        const h = frame.offsetHeight;
        return w ? Math.max(0, ((w - h * 0.48) / 2 / w) * 100) : 30;
      };
      const setInset = () => frame.parentElement!.style.setProperty("--phone-inset", inset().toFixed(2) + "%");
      setInset();

      const tl = gsap.timeline({ defaults: { ease: "none" } });
      const caps = q(".p2p-cap");
      const capIn = (i: number, at: number) => tl.to(caps[i], { autoAlpha: 1, y: 0, duration: 0.35 }, at);
      const capOut = (i: number, at: number) => tl.to(caps[i], { autoAlpha: 0, y: -14, duration: 0.3 }, at);
      const fillProp = desk ? { scaleX: 1 } : { scaleY: 1 };

      // 0. Prompt hero lifts away, the device rises to center.
      tl.to(q(".p2p-hero"), { autoAlpha: 0, y: -70, duration: 0.8 }, 0)
        .to(q(".p2p-device"), { y: 0, scale: 1, opacity: 1, duration: 1, ease: "power2.out" }, 0)
        .to(q(".p2p-bg-b"), { opacity: 1, duration: 1 }, 0);
      // 1. Code streams in.
      capIn(0, 0.9);
      tl.to(q(".p2p-ln"), { clipPath: "inset(0% 0% 0% 0%)", duration: 0.3, stagger: 0.16 }, 1.0);
      // 2. Wireframe.
      capOut(0, 2.4); capIn(1, 2.6);
      tl.to(q(".p2p-code"), { autoAlpha: 0, duration: 0.35 }, 2.4)
        .to(q(".p2p-wire"), { autoAlpha: 1, duration: 0.2 }, 2.45)
        .to(q(".p2p-wf"), { opacity: 1, scale: 1, duration: 0.35, stagger: 0.07, ease: "power2.out" }, 2.5);
      // 3. Real website.
      capOut(1, 3.6); capIn(2, 3.8);
      tl.to(q(".p2p-site"), { autoAlpha: 1, duration: 0.5 }, 3.6)
        .to(q(".p2p-wire"), { autoAlpha: 0, duration: 0.4 }, 3.9)
        .to(q(".p2p-si"), { y: 0, opacity: 1, duration: 0.4, stagger: 0.06, ease: "power2.out" }, 3.7);
      // 4. Folds into a phone app.
      capOut(2, 4.9); capIn(3, 5.2);
      tl.to(q(".p2p-chrome"), { autoAlpha: 0, duration: 0.3 }, 4.8)
        .to(q(".p2p-site"), { autoAlpha: 0, duration: 0.4 }, 4.9)
        .to(frame, { clipPath: () => `inset(0% ${inset().toFixed(2)}% 0% ${inset().toFixed(2)}% round 34px)`, duration: 0.8, ease: "power2.inOut" }, 4.8)
        .to(q(".p2p-bezel"), { opacity: 1, duration: 0.3 }, 5.4)
        .to(q(".p2p-app"), { autoAlpha: 1, duration: 0.3 }, 5.3)
        .to(q(".p2p-ai"), { y: 0, opacity: 1, duration: 0.35, stagger: 0.06, ease: "power2.out" }, 5.35);
      // 5. Automations fire.
      capOut(3, 6.3); capIn(4, 6.5);
      tl.to(q(".p2p-device"), { opacity: 0.12, scale: 0.9, duration: 0.5 }, 6.2)
        .to(q(".p2p-flow"), { autoAlpha: 1, duration: 0.3 }, 6.3)
        .to(q(".p2p-node"), { opacity: 1, y: 0, x: 0, duration: 0.3, stagger: 0.22, ease: "power2.out" }, 6.35);
      q(".p2p-line-fill").forEach((f, i) => tl.to(f, { ...fillProp, duration: 0.22 }, 6.55 + i * 0.22));
      tl.to(q(".p2p-node-lit"), { opacity: 1, duration: 0.15, stagger: 0.22 }, 6.5);
      // 6. Payroll runs.
      capOut(4, 7.8); capIn(5, 8.0);
      tl.to(q(".p2p-flow"), { autoAlpha: 0, y: -30, duration: 0.4 }, 7.8)
        .to(q(".p2p-device"), { opacity: 0, duration: 0.3 }, 7.8)
        .to(q(".p2p-pay"), { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" }, 7.9)
        .to(q(".p2p-pay-bar i"), { scaleX: 1, duration: 0.9 }, 8.2)
        .to(q(".p2p-pay-ok"), { opacity: 1, scale: 1, duration: 0.12, stagger: 0.22 }, 8.3)
        .to(q(".p2p-pay-run"), { opacity: 0, duration: 0.15 }, 9.05)
        .to(q(".p2p-pay-done"), { opacity: 1, duration: 0.2 }, 9.1);
      // 7. Ship it.
      capOut(5, 9.6);
      tl.to(q(".p2p-pay"), { autoAlpha: 0, scale: 0.94, duration: 0.4 }, 9.6)
        .to(q(".p2p-ship"), { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: "power2.out" }, 9.8)
        .to({}, { duration: 0.6 }, 10.3);

      const st = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub,
        animation: tl,
        invalidateOnRefresh: true,
        onRefresh: setInset,
        // will-change only while the stage is actually being scrubbed.
        onToggle: (self) => el.classList.toggle("is-live", self.isActive),
      });
      return () => {
        st.kill();
        el.classList.remove("is-live");
      };
    });
    return () => {
      io.disconnect();
      mm.revert();
    };
  }, [lang]);

  const arrow = lang === "ar" ? "←" : "→";

  return (
    <section className="p2p" id="home" ref={root} aria-labelledby="p2p-title">
      <span id="p2p-run" className="p2p-anchor" aria-hidden="true" />
      <div className="p2p-stage">
        <div className="p2p-bg" aria-hidden="true">
          <div className="p2p-bg-b" />
        </div>

        <div className="p2p-hero">
          <p className="p2p-prompt" aria-hidden="true">
            <span className="p2p-prompt-sign">&gt;</span>
            <span className="p2p-prompt-text">{t.prompt}</span>
            <span className="p2p-caret" />
          </p>
          <h1 id="p2p-title" className="p2p-title">
            {t.h1a} <span className="p2p-serif">{t.h1b}</span>
          </h1>
          <p className="p2p-sub">{t.sub}</p>
          <div className="p2p-ctas">
            <button type="button" className="p2p-btn p2p-btn--primary" onClick={onContactClick}>
              {t.cta}
            </button>
            <a href="#p2p-run" className="p2p-btn p2p-btn--ghost" onClick={(e) => { e.preventDefault(); onWatch(); }}>
              {t.watch} <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>

        <div className="p2p-device" aria-hidden="true">
          <div className="p2p-glow" />
          <div className="p2p-frame">
            <div className="p2p-chrome">
              <i /><i /><i />
              <span className="p2p-url">karakhouse.bh</span>
            </div>
            <div className="p2p-layer p2p-code" dir="ltr">
              {CODE.map((line, i) => (
                <div className="p2p-ln" key={i}>
                  <span className="p2p-ln-n">{i + 1}</span>
                  {line.map(([k, s], j) => <span key={j} className={"tk-" + k}>{s}</span>)}
                </div>
              ))}
            </div>
            <div className="p2p-layer p2p-wire">
              <div className="p2p-wf p2p-wf-nav" />
              <div className="p2p-wf p2p-wf-h1" />
              <div className="p2p-wf p2p-wf-h2" />
              <div className="p2p-wf p2p-wf-btn" />
              <div className="p2p-wf p2p-wf-img" />
              <div className="p2p-wf p2p-wf-c p2p-wf-c1" />
              <div className="p2p-wf p2p-wf-c p2p-wf-c2" />
              <div className="p2p-wf p2p-wf-c p2p-wf-c3" />
            </div>
            <div className="p2p-layer p2p-site">
              <div className="p2p-si p2p-site-nav">
                <b>{t.site.brand}</b>
                <span>{t.site.nav.map((n) => <i key={n}>{n}</i>)}</span>
              </div>
              <div className="p2p-si p2p-site-copy">
                <strong>{t.site.h}</strong>
                <span>{t.site.p}</span>
                <em>{t.site.b}</em>
              </div>
              <div className="p2p-si p2p-site-img"><span /></div>
              {t.site.cards.map((c, i) => <div className={"p2p-si p2p-site-card p2p-wf-c" + (i + 1)} key={c}>{c}</div>)}
            </div>
            <div className="p2p-layer p2p-app">
              <div className="p2p-app-in">
                <div className="p2p-ai p2p-app-top"><span>9:41</span><i /></div>
                <div className="p2p-ai p2p-app-hi">{t.app.hi}</div>
                <div className="p2p-ai p2p-app-card">
                  <small>{t.app.usual}</small>
                  <b>{t.app.item}</b>
                  <em>{t.app.re}</em>
                </div>
                <div className="p2p-ai p2p-app-loyal">
                  <small>{t.app.loyal}</small>
                  <div>{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < 7 ? "on" : undefined} />)}</div>
                </div>
                <div className="p2p-ai p2p-app-tabs">{t.app.tabs.map((x) => <span key={x}>{x}</span>)}</div>
              </div>
            </div>
          </div>
          <div className="p2p-bezel" />
        </div>

        <div className="p2p-flow" aria-hidden="true">
          {t.flow.map(([title, kind], i) => (
            <div className="p2p-flow-step" key={kind}>
              {i > 0 && <span className="p2p-line"><span className="p2p-line-fill" /></span>}
              <div className="p2p-node">
                <span className="p2p-node-lit" />
                <span className="p2p-node-kind">{kind}</span>
                <span className="p2p-node-t">{title}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="p2p-pay" aria-hidden="true">
          <div className="p2p-pay-head">
            <b>{t.pay.title}</b>
            <span>{t.pay.month}</span>
          </div>
          {t.people.map((n, i) => (
            <div className="p2p-pay-row" key={n}>
              <span className="p2p-pay-av">{n.charAt(0)}</span>
              <span className="p2p-pay-n">{n}</span>
              <bdi className="p2p-pay-amt">BHD {AMOUNTS[i]}</bdi>
              <span className="p2p-pay-ok">✓</span>
            </div>
          ))}
          <div className="p2p-pay-bar"><i /></div>
          <div className="p2p-pay-foot">
            <span className="p2p-pay-status">
              <span className="p2p-pay-run">{t.pay.run}</span>
              <span className="p2p-pay-done"><span className="live-dot" /> {t.pay.done}</span>
            </span>
            <bdi className="p2p-pay-total">{t.pay.total} BHD 4,500.750</bdi>
          </div>
        </div>

        <ol className="p2p-caps">
          {t.caps.map(([k, line], i) => (
            <li className="p2p-cap" key={k}>
              <span className="p2p-cap-k">{k}</span>
              <span className="p2p-cap-l">{line}</span>
              {i === 5 && <a className="p2p-cap-a" href={localePath(lang, "/ral-hr/")}>{t.hrLink} <span aria-hidden="true">{arrow}</span></a>}
            </li>
          ))}
        </ol>

        <div className="p2p-ship">
          <h2 className="p2p-ship-h">{t.shipH}</h2>
          <p className="p2p-ship-p">{t.shipP}</p>
          <button type="button" className="p2p-ship-btn" onClick={onContactClick}>
            <span>{t.ship}</span>
            <span className="p2p-ship-arrow" aria-hidden="true">{arrow}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
