import { useRef, useState } from "react";
import { useIsoLayoutEffect } from "./isoLayoutEffect";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "./App.css";
import Navbar from "./components/Navbar";
import PromptToProduct from "./components/p2p/PromptToProduct";
import Services from "./components/Services";
import About from "./components/About";
import Clients from "./components/Clients";
import Portfolio from "./components/Portfolio";
import RalHrHome from "./components/RalHrHome";
import CTA from "./components/CTA";
import Footer from "./components/Footer";
import CursorFollower from "./components/CursorFollower";
import Contact from "./components/Contact";
import Preloader from "./components/Preloader";
import NavLoader from "./components/NavLoader";
import { getDeviceProfile } from "./lib/deviceProfile";

// 2027 home (R1): Prompt to Product replaces the old Hero + Interludes and
// the always-animating background blobs. Sections below the sequence are
// still the old ones until R2 rebuilds them.

function App() {
  const lenisRef = useRef<Lenis | null>(null);
  const [isContactOpen, setIsContactOpen] = useState(false);
  // Non-critical chrome (custom cursor) mounts after first paint, T3 only.
  const [chromeReady, setChromeReady] = useState(false);
  const profile = getDeviceProfile();

  const openContact = () => setIsContactOpen(true);

  const scrollToSection = (selector: string) => {
    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) return;
    const nav = (document.querySelector(".navbar") as HTMLElement | null)?.offsetHeight ?? 60;
    window.dispatchEvent(new CustomEvent("ral:nav-scroll", { detail: { selector } }));
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -nav, immediate: false });
    } else {
      const top = el.getBoundingClientRect().top + window.scrollY - nav;
      window.scrollTo({ top, behavior: "smooth" });
    }
  };

  useIsoLayoutEffect(() => {
    ScrollTrigger.config({ limitCallbacks: true, ignoreMobileResize: true });
    ScrollTrigger.defaults({ fastScrollEnd: true, preventOverlaps: true });

    // Lenis only for T2+ desktop pointers without reduced motion. Touch
    // keeps native momentum; T0/T1 keep native scroll (cheaper).
    let lenis: Lenis | null = null;
    const tick = (time: number) => lenis?.raf(time * 1000);
    const stopLenis = () => {
      if (!lenis) return;
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenis = null;
      lenisRef.current = null;
    };
    if (!profile.reducedMotion && !profile.coarse && profile.ptier >= 2) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false });
      lenisRef.current = lenis;
      // Only tick GSAP for Lenis when Lenis exists (AUDIT A2 #8).
      gsap.ticker.add(tick);
    }
    // The FPS sampler may downgrade at runtime: drop Lenis below T2.
    const onTier = (e: Event) => {
      if ((e as CustomEvent<{ tier: number }>).detail.tier <= 1) stopLenis();
    };
    window.addEventListener("ral:tier", onTier);

    const refreshTimer = window.setTimeout(() => requestAnimationFrame(() => ScrollTrigger.refresh()), 120);
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const idleId = ric ? ric(() => setChromeReady(true), { timeout: 2000 }) : window.setTimeout(() => setChromeReady(true), 1500);

    return () => {
      window.clearTimeout(refreshTimer);
      const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      if (cic) cic(idleId);
      else window.clearTimeout(idleId);
      window.removeEventListener("ral:tier", onTier);
      stopLenis();
    };
  }, [profile]);

  return (
    <>
      <Preloader />
      {chromeReady && !profile.coarse && profile.ptier === 3 && <CursorFollower />}
      <Navbar onContactClick={openContact} scrollToSection={scrollToSection} />
      <main>
        <PromptToProduct onContactClick={openContact} onWatch={() => scrollToSection("#p2p-run")} />
        <Services />
        <About />
        <Clients />
        <Portfolio />
        <RalHrHome />
        <CTA onContactClick={openContact} />
      </main>
      <Footer onContactClick={openContact} />
      <Contact isOpen={isContactOpen} onClose={() => setIsContactOpen(false)} />
      <NavLoader />
    </>
  );
}

export default App;
