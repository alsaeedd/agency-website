import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ralHrLang as lg } from './t'
import { clamp01 } from '../home/scrollStage'
import { useStickyStory, type Put } from './story'
import './RealScreens.css'

// Real RAL HR screens (demo tenant on hr.raltech.dev, captured at 2x, see public/shots/manifest.json).
// Nothing on this page is a mock: every image is the shipped app.
type Crop = [number, number, number, number] // x, y, w, h as fractions of the 2048x1280 shot
type Pair = [string, string]
const T = (p: Pair) => (lg() === 'ar' ? p[1] : p[0])

function Shot({ id, phone, alt, eager, sizes }: { id: string; phone?: boolean; alt: string; eager?: boolean; sizes: string }) {
  const s = phone ? 390 : 1024, b = phone ? 780 : 2048
  return (
    <picture>
      <source type="image/avif" srcSet={`/shots/${id}-${s}.avif ${s}w, /shots/${id}-${b}.avif ${b}w`} sizes={sizes} />
      <img src={`/shots/${id}-${s}.webp`} srcSet={`/shots/${id}-${s}.webp ${s}w, /shots/${id}-${b}.webp ${b}w`} sizes={sizes}
        width={b} height={phone ? 1688 : 1280} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
    </picture>
  )
}

// A zoomed window onto one real detail of a screen (same image, cropped and enlarged).
function Loupe({ id, crop, label, className = '' }: { id: string; crop: Crop; label: string; className?: string }) {
  const [x, y, w, h] = crop
  const win: CSSProperties = { aspectRatio: `${(w * 1.6).toFixed(3)} / ${h}` }
  const img: CSSProperties = { width: `${(100 / w).toFixed(3)}%`, transform: `translate(${(-x * 100).toFixed(2)}%, ${(-y * 100).toFixed(2)}%)` }
  return (
    <figure className={'rs-loupe ' + className}>
      <div className="rs-loupe-win" style={win}>
        <picture>
          <source type="image/avif" srcSet={`/shots/${id}-2048.avif`} />
          <img src={`/shots/${id}-2048.webp`} alt="" width={2048} height={1280} loading="lazy" decoding="async" style={img} />
        </picture>
      </div>
      <figcaption><i aria-hidden="true" />{label}</figcaption>
    </figure>
  )
}

function Browser({ children, url = 'hr.raltech.dev' }: { children: React.ReactNode; url?: string }) {
  return (
    <div className="rs-browser">
      <div className="rs-bar" aria-hidden="true"><span /><span /><span /><b dir="ltr">{url}</b></div>
      <div className="rs-screen">{children}</div>
    </div>
  )
}

function Phone({ id, alt, sizes }: { id: string; alt: string; sizes: string }) {
  return <div className="rs-phone"><div className="rs-phone-in"><Shot id={id} phone alt={alt} sizes={sizes} /></div></div>
}

// Adds .is-in once the element is on screen (fire-once reveal, no scroll listeners).
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.classList.add('rs-js')
    if (!('IntersectionObserver' in window)) { el.classList.add('is-in'); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect() } }, { rootMargin: '0px 0px -18% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return ref
}

export function HeroStage() {
  const ar = lg() === 'ar'
  return (
    <div className="rs-stage" aria-label={T(['RAL HR, the real app', 'RAL HR، التطبيق الفعلي'])} role="group">
      <div className="rs-pool" aria-hidden="true" />
      <div className="rs-stage-main">
        <Browser>
          <Shot id={ar ? 'hr-ar-dashboard' : 'hr-dashboard'} eager alt={T(['RAL HR dashboard: requests waiting for you, who is off today and the next pay day', 'لوحة RAL HR: الطلبات بانتظارك، ومن في إجازة اليوم، وموعد الراتب القادم'])}
            sizes="(min-width: 1200px) 900px, 88vw" />
        </Browser>
      </div>
      <Loupe id="hr-payroll-run" crop={[0.2, 0.355, 0.8, 0.11]} className="rs-stage-loupe" label={T(['November payroll: gross, deductions, net pay', 'رواتب نوفمبر: الإجمالي والاستقطاعات وصافي الأجر'])} />
      <div className="rs-stage-phone"><Phone id="hr-mobile-home" alt={T(['RAL HR staff app home on a phone', 'الشاشة الرئيسية لتطبيق الموظفين على الهاتف'])} sizes="(min-width: 1024px) 210px, 30vw" /></div>
    </div>
  )
}

const TOUR: { id: string; k: Pair; h: Pair; p: Pair; crop: Crop; z: Pair }[] = [
  { id: 'hr-payroll-run', k: ['Payroll run', 'مسيرة الرواتب'], crop: [0.2, 0.215, 0.52, 0.1],
    h: ['Every payday, checked before you approve.', 'كل يوم رواتب، مُدقق قبل أن تعتمده.'],
    p: ['Draft, computed, approved, WPS sent, paid. Run checks flag anything unusual and you decide row by row.', 'مسودة، محسوبة، معتمدة، أُرسل ملف WPS، مدفوعة. فحوصات المسيرة تنبّهك لأي أمر غير معتاد وتقرر أنت صفًا بصف.'],
    z: ['Five steps on one screen', 'خمس خطوات في شاشة واحدة'] },
  { id: 'hr-wps', k: ['WPS file', 'ملف WPS'], crop: [0.2, 0.785, 0.62, 0.14],
    h: ['The WPS file, validated before your bank sees it.', 'ملف WPS، مُدقق قبل أن يراه بنكك.'],
    p: ['Every row is checked against the LMRA format. When it passes, download the file or the CSV.', 'كل صف يُفحص وفق صيغة هيئة تنظيم سوق العمل. وعندما ينجح الفحص، نزّل الملف أو نسخة CSV.'],
    z: ['Every row passes LMRA validation', 'كل الصفوف تجتاز تدقيق الهيئة'] },
  { id: 'hr-payslip', k: ['Payslip', 'قسيمة الراتب'], crop: [0.2, 0.6, 0.62, 0.32],
    h: ['A payslip your team can actually read.', 'قسيمة راتب يفهمها فريقك فعلًا.'],
    p: ['Earnings, deductions and net pay on one page, with SIO shown the way it is worked out. Print or PDF in a tap.', 'المستحقات والاستقطاعات وصافي الراتب في صفحة واحدة، مع التأمين الاجتماعي كما يُحسب. اطبع أو نزّل PDF بلمسة.'],
    z: ['Earnings, deductions, net pay', 'المستحقات والاستقطاعات والصافي'] },
  { id: 'hr-sio', k: ['SIO', 'التأمين الاجتماعي'], crop: [0.2, 0.27, 0.78, 0.115],
    h: ['SIO, worked out for every person.', 'التأمين الاجتماعي، محسوب لكل موظف.'],
    p: ['Employee share, employer share and end of service contributions, per person and per entity, ready to export.', 'حصة الموظف وحصة صاحب العمل واشتراكات نهاية الخدمة، لكل موظف ولكل كيان، جاهزة للتصدير.'],
    z: ['Employee and employer shares, totalled', 'حصة الموظف وصاحب العمل، بالمجموع'] },
  { id: 'hr-eosb', k: ['End of service', 'نهاية الخدمة'], crop: [0.2, 0.27, 0.74, 0.105],
    h: ['End of service, split the way the law splits it.', 'نهاية الخدمة، مقسمة كما يقسمها القانون.'],
    p: ['What you owe for service up to February 2024, and what SIO funds from March 2024, per person and in total.', 'ما تدين به عن الخدمة حتى فبراير 2024، وما يموله التأمين الاجتماعي من مارس 2024، لكل موظف وبالمجموع.'],
    z: ['Employer owed vs SIO funded', 'على صاحب العمل مقابل ما يموله التأمين'] },
  { id: 'hr-bahrainisation', k: ['Bahrainisation', 'البحرنة'], crop: [0.2, 0.37, 0.77, 0.12],
    h: ['Your Bahraini share, against the target.', 'نسبة البحرنة لديك، مقابل الهدف.'],
    p: ['Who is counted, month by month, with an export ready for LMRA.', 'من يُحتسب، شهرًا بشهر، مع ملف تصدير جاهز لهيئة تنظيم سوق العمل.'],
    z: ['Share, sector target, parallel fee', 'النسبة وهدف القطاع ورسوم البحرنة الموازية'] },
  { id: 'hr-people', k: ['People', 'الموظفون'], crop: [0.2, 0.565, 0.8, 0.13],
    h: ['Everyone, and what is about to expire.', 'الجميع، وما يوشك على الانتهاء.'],
    p: ['One directory with nationality, department and status. Expiring documents show up before they become a problem.', 'دليل واحد بالجنسية والقسم والحالة. الوثائق التي توشك على الانتهاء تظهر قبل أن تصبح مشكلة.'],
    z: ['Expiring documents, flagged', 'وثائق توشك على الانتهاء، مُعلّمة'] },
  { id: 'hr-leave', k: ['Leave', 'الإجازات'], crop: [0.2, 0.3, 0.8, 0.15],
    h: ['Who is off, and who is due back.', 'من في إجازة، ومن موعد عودته.'],
    p: ['One row per person. Confirm a return in a tap, or waive a late one.', 'صف لكل موظف. أكّد العودة بلمسة، أو تجاوز عن تأخير.'],
    z: ['Late returns, one tap to confirm', 'العودة المتأخرة، تأكيد بلمسة'] },
  { id: 'hr-org', k: ['Org chart', 'الهيكل التنظيمي'], crop: [0.2, 0.42, 0.56, 0.16],
    h: ['The whole company, one chart.', 'الشركة كلها، في مخطط واحد.'],
    p: ['Search a person, open a team, see direct reports. It updates as people join, move and leave.', 'ابحث عن شخص، افتح فريقًا، واطّلع على المرؤوسين المباشرين. يتحدث مع كل تعيين أو نقل أو مغادرة.'],
    z: ['Direct reports at a glance', 'المرؤوسون المباشرون بنظرة'] },
  { id: 'hr-ar-dashboard', k: ['Arabic', 'العربية'], crop: [0.62, 0.15, 0.38, 0.22],
    h: ['Every screen in Arabic, right to left.', 'كل شاشة بالعربية، من اليمين إلى اليسار.'],
    p: ['Each person picks their language. The menus, the numbers and the payslips follow.', 'كل شخص يختار لغته، والقوائم والأرقام وقسائم الرواتب تتبعه.'],
    z: ['Fully right to left', 'من اليمين إلى اليسار بالكامل'] },
]

const sm = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const TOUR_SIZES = '(min-width: 1200px) 820px, 92vw'

const LEAD = 0.6 // arrival slot before screen 01, in screens of scroll
const XW = 0.26 // crossfade band between two screens, in screens of scroll
export function ScreenTour() {
  const [on, setOn] = useState(0)
  const [live, setLive] = useState(false)
  const ref = useReveal<HTMLDivElement>()
  const tabs = useRef<HTMLDivElement>(null)
  const story = useRef(false)
  const act = useRef(0)
  const lastX = useRef(-LEAD)
  const putRef = useRef<Put | null>(null)
  const n = TOUR.length
  const s = TOUR[on]
  // Desktop (>= 960px): one sticky stage, scrolling walks the ten real screens in order.
  // Arrival: the stage comes in the way the journey's glass screens sit in 3D (set back, turned, tilted) and the
  // scroll settles it flat and full size, one camera move from the 3D story onto the real app. Then each screen
  // sits on its own layer and the next one crossfades in over it (opacity only), each eases toward the detail its
  // loupe shows (the zoom keeps running through the crossfade), the loupe drifts against it, a rail fills.
  const paint = (x: number, put: Put) => {
    const el = ref.current
    if (!el) return
    const a = sm(0, 1, clamp01((x + LEAD) / LEAD)), b = 1 - a, d = lg() === 'ar' ? -1 : 1
    put(el.querySelector('.rs-view'), 'transform', b < 0.001 ? 'none'
      : `perspective(1600px) translate3d(${(-7 * b * d).toFixed(2)}%,${(9 * b).toFixed(2)}%,0) rotateY(${(-18 * b * d).toFixed(2)}deg) rotateX(${(7 * b).toFixed(2)}deg) scale(${(0.8 + 0.2 * a).toFixed(4)})`)
    const f = clamp01((x + LEAD * 0.4) / (LEAD * 0.4)).toFixed(3)
    put(el.querySelector('.rs-copy'), 'opacity', f)
    put(el.querySelector('.rs-view-loupe'), 'opacity', f)
    el.querySelectorAll<HTMLElement>('.rs-layer').forEach((L) => {
      const j = Number(L.dataset.i), [cx, cy, cw, ch] = TOUR[j].crop
      put(L, 'opacity', j === 0 ? '1' : sm(0, 1, clamp01((x - j + XW / 2) / XW)).toFixed(3))
      const img = L.querySelector('.rs-screen img')
      put(img, 'transform-origin', `${((cx + cw / 2) * 100).toFixed(1)}% ${((cy + ch / 2) * 100).toFixed(1)}%`)
      put(img, 'transform', `scale(${(1 + 0.09 * clamp01((x - j + XW / 2) / (1 + XW))).toFixed(4)})`)
    })
    put(el.querySelector('.rs-view-loupe .rs-loupe-win'), 'transform', `translate3d(0,${((0.5 - clamp01(x - Math.max(0, Math.floor(x)))) * 5).toFixed(2)}vh,0)`)
    put(el.querySelector('.rs-rail i'), 'transform', `scaleX(${clamp01(x / n).toFixed(4)})`)
  }
  useStickyStory(ref, 'ts-on', (p, put) => {
    const x = p * (n + LEAD) - LEAD, i = Math.max(0, Math.min(n - 1, Math.floor(x)))
    lastX.current = x
    putRef.current = put
    if (i !== act.current) { act.current = i; setOn(i) }
    paint(x, put)
  }, (v) => { story.current = v; setLive(v) }, 960)
  // story mode: a tab scrolls to its screen's place on the track
  const centre = (i: number) => {
    const el = ref.current
    return el ? el.getBoundingClientRect().top + window.scrollY + ((i + 0.5 + LEAD) / (n + LEAD)) * (el.offsetHeight - window.innerHeight) : 0
  }
  // centre a tab inside its strip only (scrollIntoView also scrolled the window down to #demo on desktop load)
  const strip = (b?: HTMLElement) => {
    const s = tabs.current
    if (!b || !s || s.scrollWidth <= s.clientWidth + 1) return
    const r = b.getBoundingClientRect(), q = s.getBoundingClientRect()
    s.scrollBy({ left: r.left + r.width / 2 - (q.left + q.width / 2), behavior: 'smooth' })
  }
  const pick = (i: number) => {
    if (story.current) { window.scrollTo({ top: centre(i), behavior: 'smooth' }); return }
    setOn(i)
    const b = tabs.current?.children[i] as HTMLElement | undefined
    strip(b)
  }
  useEffect(() => {
    if (!story.current) return
    // layers and copy that just mounted get their styles now, not on the next scroll frame
    if (putRef.current) paint(lastX.current, putRef.current)
    const b = tabs.current?.children[on] as HTMLElement | undefined
    strip(b)
    // warm ahead: the screen after next (the next one is already a layer) and both neighbours' loupe crops
    for (const j of [on + 1, on - 1, on + 2, on - 2]) {
      const w = TOUR[j]
      if (!w) continue
      const im = new Image()
      im.decoding = 'async'
      if (Math.abs(j - on) === 2) { im.sizes = TOUR_SIZES; im.srcset = `/shots/${w.id}-1024.avif 1024w, /shots/${w.id}-2048.avif 2048w` }
      else im.src = `/shots/${w.id}-2048.avif`
    }
  }, [on, live]) // eslint-disable-line react-hooks/exhaustive-deps
  const onKey = (e: React.KeyboardEvent) => {
    const d = (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0) * (lg() === 'ar' ? -1 : 1)
    if (!d) return
    e.preventDefault()
    const k = (on + d + n) % n
    pick(k);
    (tabs.current?.children[k] as HTMLElement | undefined)?.focus({ preventScroll: true })
  }
  const layers = live ? [on - 1, on, on + 1].filter((j) => j >= 0 && j < n) : []
  return (
    <div className="rs-tour rs-rv" ref={ref} style={{ '--n': n } as CSSProperties}>
      <div className="rs-sticky">
        <div className="rs-tabs" role="tablist" aria-label={T(['Screens in RAL HR', 'شاشات RAL HR'])} ref={tabs} onKeyDown={onKey}>
          {TOUR.map((x, i) => (
            <button key={x.id} type="button" role="tab" id={'rs-t-' + i} aria-selected={i === on} aria-controls="rs-panel" tabIndex={i === on ? 0 : -1} onClick={() => pick(i)}>
              <span className="tnum" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>{T(x.k)}
            </button>
          ))}
        </div>
        <div className="rs-panel" id="rs-panel" role="tabpanel" aria-labelledby={'rs-t-' + on}>
          <div className="rs-copy" key={'c' + on}>
            <p className="rs-k tnum">{String(on + 1).padStart(2, '0')} / {n}</p>
            <h3>{T(s.h)}</h3>
            <p>{T(s.p)}</p>
          </div>
          <div className="rs-view">
            {live ? (
              <div className="rs-view-shot rs-layers">
                {layers.map((j) => (
                  <div className="rs-layer" data-i={j} key={TOUR[j].id} aria-hidden={j !== on || undefined}>
                    <Browser><Shot id={TOUR[j].id} alt={T(TOUR[j].k) + ': ' + T(TOUR[j].h)} sizes={TOUR_SIZES} eager /></Browser>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rs-view-shot" key={'v' + on}>
                <Browser><Shot id={s.id} alt={T(s.k) + ': ' + T(s.h)} sizes={TOUR_SIZES} /></Browser>
              </div>
            )}
            <Loupe key={'l' + on} id={s.id} crop={s.crop} label={T(s.z)} className="rs-view-loupe" />
          </div>
        </div>
        <div className="rs-rail" aria-hidden="true"><i /></div>
      </div>
    </div>
  )
}

export function Pocket() {
  const ref = useReveal<HTMLDivElement>()
  return (
    <div className="rs-pocket rs-rv" ref={ref}>
      <Phone id="hr-mobile-home" alt={T(['Staff app home: leave left, next pay day, take home pay', 'الشاشة الرئيسية للموظف: رصيد الإجازات وموعد الراتب وصافي الأجر'])} sizes="(min-width: 900px) 260px, 42vw" />
      <Phone id="hr-mobile-pay" alt={T(['My pay on a phone: latest net pay, payslip and next pay day', 'راتبي على الهاتف: آخر صافي راتب والقسيمة وموعد الراتب القادم'])} sizes="(min-width: 900px) 260px, 42vw" />
    </div>
  )
}

/**
 * #app on desktop (>= 900px): the caption and the three notes sit beside the two real phone screens on one
 * sticky stage. Scroll brings the pay screen forward over the home screen while the notes light in turn.
 */
export function AppStory({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const front = useRef(false)
  const lit = useRef(-1)
  useStickyStory(ref, 'ap-on', (p, put) => {
    const el = ref.current
    if (!el) return
    const ph = el.querySelectorAll<HTMLElement>('.rs-pocket .rs-phone')
    const li = el.querySelectorAll<HTMLElement>('.hp-app-notes li')
    const dx = lg() === 'ar' ? -1 : 1
    const s = sm(0.3, 0.7, p), up = 1 - sm(0, 0.18, p)
    put(ph[0], 'transform', `translate3d(${(-s * 34 * dx).toFixed(2)}%,${(up * 5 + s * 3).toFixed(2)}%,0) scale(${(1.04 - 0.16 * s).toFixed(4)})`)
    put(ph[0], 'opacity', (1 - 0.5 * s).toFixed(3))
    put(ph[1], 'transform', `translate3d(${((1 - s) * 34 * dx).toFixed(2)}%,${((1 - s) * 3 + up * 9).toFixed(2)}%,0) scale(${(0.88 + 0.16 * s).toFixed(4)})`)
    put(ph[1], 'opacity', (0.5 + 0.5 * s).toFixed(3))
    if ((s > 0.5) !== front.current) { front.current = s > 0.5; el.classList.toggle('ap-b', front.current) }
    const m = li.length
    let best = 0, bd = 9
    li.forEach((l, i) => {
      let d = p * m - (i + 0.5)
      if ((i === 0 && d < 0) || (i === m - 1 && d > 0)) d = 0
      const ad = Math.abs(d)
      if (ad < bd) { bd = ad; best = i }
      put(l, 'opacity', (0.38 + 0.62 * clamp01(1 - (ad - 0.25) / 0.35)).toFixed(3))
    })
    if (best !== lit.current) { lit.current = best; li.forEach((l, i) => l.classList.toggle('on', i === best)) }
  }, (v) => {
    if (v) return
    front.current = false; lit.current = -1
    ref.current?.classList.remove('ap-b')
    ref.current?.querySelectorAll('.hp-app-notes li').forEach((l) => l.classList.remove('on'))
  })
  return <div className="ap-story" ref={ref}><div className="ap-stage">{children}</div></div>
}
