import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { gsap } from 'gsap'
import { getDeviceProfile } from '../../lib/deviceProfile'
import { DAMP, clamp01, getLenis, smooth } from '../../three/bus'
import { HR_LINES, HR_OVERLAYS, HR_RESTS, HR_SHOT, HR_STARTS, type HrLine } from '../../three/busHr'
import type { Engine } from '../../three/engine'
import { ralHrLang as lg, t } from './t'
import '../Journey/Journey.css'
import './HrJourney.css'

/**
 * RAL HR page hero: the same scroll-driven 3D journey as home (docs/redesign/v2/RALHR-3D.md),
 * with its own world module (src/three/worldHr.ts) on the shared engine.
 * - Hero copy (h1, sub, CTAs, proof) is real HTML from RalHrPage, painted before JS (SSR).
 * - One gsap.ticker callback: native scroll number, two damping stages, overlay writes
 *   (transform/opacity only), then the 3D frame. Sticky stage, no pinning.
 * - T0/T1 or no WebGL2: stills mode, each chapter's real screenshot in a glass frame, no three.js.
 * - Live drop on a touch device (T2 -> T1/T0): those stills fade in over the running canvas, then the engine goes.
 * - Reduced motion: chapters stacked with their screenshots.
 */

type Line = { tag: string; line: string; note?: string; stat?: [string, string] }
const copy = (): { scenes: string[]; lines: Record<HrLine, Line>; scroll: string } => {
  const ar = lg() === 'ar'
  return {
    scroll: ar ? 'مرّر' : 'Scroll',
    scenes: ar
      ? ['يوم الرواتب', 'تشغيل الرواتب', 'قسائم الرواتب', 'ملف WPS', 'التأمين الاجتماعي', 'نهاية الخدمة', 'تطبيق الموظفين', 'كل التقارير']
      : ['Payday', 'Payroll run', 'Payslips', 'WPS file', 'SIO', 'End of service', 'Staff app', 'Every report'],
    lines: {
      run: { tag: ar ? 'تشغيل الرواتب' : 'Payroll run', line: ar ? 'تشغيل واحد لرواتب الفريق كله، صحيح ومُدقَّق لك.' : 'One payroll run for the whole team, done right and checked for you.' },
      slips: { tag: ar ? 'قسائم الرواتب' : 'Payslips', line: t('Click anyone to open their payslip.'), note: t('Each person picks their language. Payslips follow.') },
      wps: { tag: ar ? 'ملف WPS' : 'WPS file', line: t('Your LMRA salary file, every row checked before you download it.'), stat: ['10/10', t('WPS columns checked')], note: ar ? 'ترفعه إلى بنكك كالمعتاد. نحن لا نلمس الأموال أبدًا.' : 'You upload it to your bank as usual. We never touch the money.' },
      sio: { tag: ar ? 'التأمين الاجتماعي' : 'SIO', line: ar ? 'التأمين الاجتماعي محسوب لكل بحريني ووافد.' : 'SIO worked out for every Bahraini and expat.', stat: ['8% · 1% · 3%', t('SIO, worked out')] },
      eos: { tag: ar ? 'نهاية الخدمة' : 'End of service', line: ar ? 'التزامات نهاية الخدمة للفريق كله، في شاشة واحدة.' : 'End of service liability for the whole team, on one screen.' },
      app: { tag: ar ? 'تطبيق الموظفين' : 'Staff app', line: t('Staff check in, ask for leave and open payslips in Arabic or English. Managers approve from the same app. No training day needed.'), note: `${t('Check-in that counts')}. ${t('Only inside your site radius, with the time on record.')}` },
      end: { tag: ar ? 'كل التقارير' : 'Every report', line: t('Arabic and English on every screen, payslip and report, with right to left done properly.') },
    },
  }
}

const shot = (id: string) => {
  const m = id.includes('mobile')
  const [s, b] = m ? [390, 780] : [1024, 2048]
  return { src: `/shots/${id}-${s}.webp`, srcSet: `/shots/${id}-${s}.webp ${s}w, /shots/${id}-${b}.webp ${b}w`, w: m ? 390 : 1024, h: m ? 844 : 640, m }
}
const heroShot = () => (lg() === 'ar' ? 'hr-ar-dashboard' : HR_SHOT.hero)

export default function HrJourney({ hero, label }: { hero: ReactNode; label: string }) {
  const lang = lg()
  const C = useMemo(copy, [lang]) // round 8: a fresh scenes array each render re-ran the engine effect (engine built twice, shots manifest fetched twice)
  const rootRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current, stage = stageRef.current, host = canvasRef.current
    if (!root || !stage || !host) return
    const profile = getDeviceProfile()
    const load = (im: HTMLImageElement) => {
      if (!im.dataset.src) return
      if (im.dataset.srcset) im.srcset = im.dataset.srcset
      im.src = im.dataset.src
      delete im.dataset.src
    }
    if (profile.reducedMotion) {
      root.classList.add('jr--static')
      // first three frames load now (a stacked page is read top down), the rest stay lazy at low priority
      root.querySelectorAll<HTMLImageElement>('.jr-still[data-src]').forEach((im, i) => {
        if (i < 3) im.loading = 'eager'
        else im.setAttribute('fetchpriority', 'low')
        load(im)
      })
      return
    }
    const shots = Array.from(root.querySelectorAll<HTMLElement>('.hj-shot'))
    let stills = false
    const goStills = () => {
      if (stills) return
      stills = true
      root.classList.add('jr--stills', 'hj--stills')
      lastS = -1
    }
    const hasGL2 = () => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } }
    const use3D = profile.ptier >= 2 && hasGL2()

    let start = 0, len = 1
    let engine: Engine | null = null
    const measure = () => {
      start = root.getBoundingClientRect().top + window.scrollY
      len = Math.max(1, root.offsetHeight - stage.offsetHeight)
      engine?.resize()
    }
    let rz = 0
    const onResize = () => { window.clearTimeout(rz); rz = window.setTimeout(measure, 120) }
    const ro = new ResizeObserver(onResize)
    ro.observe(root)
    window.addEventListener('resize', onResize, { passive: true })

    let nativeY = window.scrollY, touching = false, px = 0, py = 0
    const onScroll = () => { nativeY = window.scrollY }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      px = (e.clientX / window.innerWidth) * 2 - 1
      py = (e.clientY / window.innerHeight) * 2 - 1
    }
    const onTouch = (e: TouchEvent) => { touching = e.type === 'touchstart' || e.type === 'touchmove' }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('touchstart', onTouch, { passive: true })
    window.addEventListener('touchend', onTouch, { passive: true })
    window.addEventListener('touchcancel', onTouch, { passive: true })
    let inView = true
    const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting }, { rootMargin: '50px' })
    io.observe(root)

    const ovEls = HR_OVERLAYS.map((o) => root.querySelector<HTMLElement>(`[data-ov="${o.key}"]`))
    const hudN = root.querySelector<HTMLElement>('.jr-hud-n')
    const hudL = root.querySelector<HTMLElement>('.jr-hud-l')
    const hudBar = root.querySelector<HTMLElement>('.jr-hud-bar i')
    const lastO = new Float32Array(HR_OVERLAYS.length).fill(-1)
    const lastSh = new Float32Array(HR_OVERLAYS.length).fill(-1)
    let lastScene = -1, lastBar = -1, lastS = -1

    // copy windows: a fade-out never overlaps the next fade-in (same rule as home)
    const OV_FADE = 0.016, OV_GAP = 0.01
    const ovWin = HR_OVERLAYS.map((w, i) => { const f = i === 0 ? 0.035 : 0.022; return [w.in - f, w.in, w.out, w.out + f] })
    for (let i = 0; i + 1 < ovWin.length; i++) {
      const a = ovWin[i], b = ovWin[i + 1]
      if (b[0] - a[3] >= OV_GAP - 1e-6) continue
      const m = (HR_OVERLAYS[i].out + HR_OVERLAYS[i + 1].in) / 2
      a[3] = m - OV_GAP / 2; a[2] = a[3] - OV_FADE
      b[0] = m + OV_GAP / 2; b[1] = b[0] + OV_FADE
    }

    const overlay = (p: number) => {
      let s = 0
      for (let i = 0; i < HR_STARTS.length; i++) if (p >= HR_STARTS[i] - 1e-4) s = i
      for (let i = 0; i < HR_OVERLAYS.length; i++) {
        const w = HR_OVERLAYS[i], el = ovEls[i], v = ovWin[i]
        const o = (w.in < 0 ? 1 : smooth(v[0], v[1], p)) * (1 - smooth(v[2], v[3], p))
        if (el && Math.abs(o - lastO[i]) >= 0.002) {
          lastO[i] = o
          el.style.opacity = o.toFixed(3)
          el.style.transform = `translate3d(0,${((1 - o) * 26 * (p < w.rest ? 1 : -1)).toFixed(2)}px,0)`
          const vis = o < 0.004 ? 'hidden' : 'visible', pe = o > 0.6 ? 'auto' : 'none'
          if (el.style.visibility !== vis) el.style.visibility = vis
          if (el.style.pointerEvents !== pe) el.style.pointerEvents = pe
        }
        // stills: the chapter's real screenshot, a slow push-in while it is on
        const sh = shots[i]
        if (stills && sh) {
          const so = i === 0 ? 1 - smooth(0.02, 0.07, p) : smooth(v[0] - 0.02, v[1], p) * (1 - smooth(v[2], v[3] + 0.02, p))
          const k = clamp01((p - (w.in < 0 ? 0 : w.in)) / Math.max(0.05, Math.min(1, w.out) - Math.max(0, w.in)))
          const key = so + k * 0.001
          if (Math.abs(key - lastSh[i]) < 0.0015) continue
          lastSh[i] = key
          sh.style.opacity = so.toFixed(3)
          sh.style.transform = `translate3d(0,${((0.5 - k) * 24).toFixed(1)}px,0) scale(${(1.02 + k * 0.05).toFixed(4)})`
          if (sh.style.visibility !== (so < 0.004 ? 'hidden' : 'visible')) sh.style.visibility = so < 0.004 ? 'hidden' : 'visible'
        }
      }
      if (stills && s !== lastS) {
        lastS = s
        for (let j = s; j <= Math.min(s + 1, shots.length - 1); j++) { const im = shots[j]?.querySelector('img'); if (im) load(im) }
      }
      if (s !== lastScene && hudN && hudL) {
        lastScene = s
        hudN.textContent = String(s + 1).padStart(2, '0')
        hudL.textContent = C.scenes[s]
      }
      if (hudBar && Math.abs(p - lastBar) > 0.0005) { lastBar = p; hudBar.style.transform = `scaleY(${p.toFixed(4)})` }
    }

    let p1 = 0, p = 0, vel = 0, rawPrev = -1, idleT = 0, snapped = false
    let force: number | null = null
    measure()
    if (!use3D) goStills()

    const tick = (time: number, deltaMs: number) => {
      const dt = Math.min(Math.max(deltaMs, 0.1) / 1000, 1 / 20)
      const lenis = getLenis()
      const y = lenis ? lenis.targetScroll : nativeY
      const raw = force ?? clamp01((y - start) / len)
      if (force !== null) { p1 = p = raw; vel = 0 }
      else {
        const step = (raw - p1) * (1 - Math.exp(-DAMP.k1 * dt)), max = DAMP.maxRate * dt
        p1 += step > max ? max : step < -max ? -max : step
        const prev = p
        p += (p1 - p) * (1 - Math.exp(-DAMP.k2 * dt))
        if (Math.abs(raw - p) < 2e-5 && Math.abs(raw - p1) < 2e-5) p1 = p = raw
        vel = Math.max(Math.abs(p - prev) / dt, vel * Math.pow(DAMP.velFriction, dt * 60))
      }
      if (Math.abs(raw - rawPrev) > 1e-6) { idleT = 0; snapped = false } else idleT += dt
      rawPrev = raw
      if (!snapped && !touching && force === null && idleT > DAMP.snapIdle && raw > 0.12 && raw < 0.985) {
        snapped = true
        let best = HR_RESTS[0]
        for (const r of HR_RESTS) if (Math.abs(r - raw) < Math.abs(best - raw)) best = r
        const d = Math.abs(best - raw)
        if (d > 0.006 && d < 0.05) {
          const top = start + best * len
          if (lenis) lenis.scrollTo(top, { duration: 0.9, easing: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2) })
          else window.scrollTo({ top, behavior: 'smooth' })
        }
      }
      if (!inView) return
      overlay(p)
      engine?.frame(p, vel, dt, time, px, py)
    }
    gsap.ticker.add(tick)

    if (new URLSearchParams(location.search).has('jdebug')) {
      (window as unknown as { __journey: unknown }).__journey = {
        goto: (v: number | null) => { force = v },
        still: (w: number, h: number) => engine?.still(w, h) ?? null,
        ready: () => !!engine,
        mode: () => (stills ? 'stills' : engine ? '3d' : 'boot'),
        stats: () => engine?.stats() ?? null,
      }
    }

    let disposed = false, gone3D = false, handoff = 0
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    const boot = () => {
      Promise.all([import('../../three/engine'), import('../../three/worldHr')])
        .then(([m, w]) => m.createEngine({ host, lang, tier: getDeviceProfile().ptier, coarse: profile.coarse, mod: w.hrMod(lang) }))
        .then((e) => {
          if (disposed || gone3D) { e.dispose(); return }
          engine = e
          engine.resize()
          host.classList.add('is-on')
        })
        .catch((err) => { console.warn('[hr-journey] 3D unavailable, stills fallback', err); goStills() })
    }
    const bootId = !use3D ? 0 : ric ? ric(boot, { timeout: 1200 }) : window.setTimeout(boot, 300)

    // ---- live drop on a touch device (T2 -> T1/T0): the designed stills take over, never a frozen canvas ----
    // Same hand-off as home (Journey.tsx): the chapter's real screenshot decodes first (5 s cap), the stills layer
    // fades in over the still-running canvas while the canvas fades out, then the engine goes. Copy and scroll
    // length are the same in both modes, so nothing moves under the reader.
    const onTier = (ev: Event) => {
      const t = (ev as CustomEvent<{ tier: number }>).detail?.tier
      if (!(profile.coarse || profile.phone) || !use3D || gone3D || typeof t !== 'number' || t >= 2) return
      gone3D = true
      if (!engine) { goStills(); return }
      stills = true
      lastS = -1
      lastSh.fill(-1)
      root.classList.add('hj--handoff')
      overlay(p)
      const imgs = shots
        .filter((el) => parseFloat(el.style.opacity || '0') > 0.01)
        .map((el) => el.querySelector('img'))
        .filter((im): im is HTMLImageElement => !!im)
      const t0 = performance.now()
      const wait = () => {
        if (disposed) return
        if (imgs.some((im) => !(im.complete && im.naturalWidth > 0)) && performance.now() - t0 < 5000) { handoff = window.setTimeout(wait, 100); return }
        root.classList.add('hj--handoff-in')
        handoff = window.setTimeout(() => {
          root.classList.add('jr--stills', 'hj--stills')
          root.classList.remove('hj--handoff', 'hj--handoff-in')
          const old = engine
          engine = null
          old?.dispose()
        }, 650)
      }
      wait()
    }
    window.addEventListener('ral:tier', onTier)

    return () => {
      disposed = true
      const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback
      if (cic && 'requestIdleCallback' in window) cic(bootId); else window.clearTimeout(bootId)
      gsap.ticker.remove(tick)
      ro.disconnect(); io.disconnect(); window.clearTimeout(rz)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('touchstart', onTouch)
      window.removeEventListener('touchend', onTouch)
      window.removeEventListener('touchcancel', onTouch)
      window.removeEventListener('ral:tier', onTier)
      window.clearTimeout(handoff)
      engine?.dispose(); engine = null
      root.classList.remove('jr--stills', 'hj--stills', 'hj--handoff', 'hj--handoff-in')
    }
  }, [lang, C])

  const keys = ['hero', ...HR_LINES] as const
  return (
    <section ref={rootRef} className="jr hj" id="payday" aria-label={label}>
      <div ref={stageRef} className="jr-stage">
        <div ref={canvasRef} className="jr-canvas" aria-hidden="true" />
        <div className="hj-stills" aria-hidden="true">
          {keys.map((k) => {
            const s = shot(k === 'hero' ? heroShot() : HR_SHOT[k])
            return (
              <div key={k} className={`hj-shot hj-shot--${k}${s.m ? ' hj-shot--m' : ''}`}>
                <img data-src={s.src} data-srcset={s.srcSet} sizes={s.m ? '(max-width: 760px) 46vw, 300px' : '(max-width: 760px) 92vw, 58vw'} alt="" width={s.w} height={s.h} decoding="async" />
              </div>
            )
          })}
        </div>
        <div className="jr-vignette" aria-hidden="true" />

        <div className="jr-ov hj-hero" data-ov="hero">
          {hero}
          <span className="jr-scroll" aria-hidden="true">{C.scroll}<i /></span>
        </div>

        {HR_LINES.map((k, i) => {
          const L = C.lines[k], s = shot(HR_SHOT[k])
          return (
            <div key={k} className={`jr-ov jr-line jr-line--${k === 'end' ? 'end' : k} hj-line`} data-ov={k}>
              <img className="jr-still" data-src={s.src} data-srcset={s.srcSet} sizes="(max-width: 760px) 92vw, 720px" alt="" loading="lazy" decoding="async" width={s.w} height={s.h} />
              <div className="jr-copy">
                <p className="jr-tag"><span>{String(i + 1).padStart(2, '0')}</span>{L.tag}</p>
                <p className="jr-text">{L.line}</p>
                {L.stat && <p className="hj-stat"><b className="tnum" dir="ltr">{L.stat[0]}</b>{L.stat[1]}</p>}
                {L.note && <p className="jr-note">{L.note}</p>}
                {k === 'end' && (
                  <div className="jr-ctas">
                    <a className="jr-btn jr-btn--primary" href="#talk">{t('Book a demo')}</a>
                    <a className="jr-btn jr-btn--ghost" href="#pricing">{t('See pricing')}</a>
                  </div>
                )}
              </div>
            </div>
          )
        })}

        <div className="jr-hud" aria-hidden="true">
          <span className="jr-hud-n">01</span>
          <span className="jr-hud-bar"><i /></span>
          <span className="jr-hud-l">{C.scenes[0]}</span>
        </div>
      </div>
    </section>
  )
}
