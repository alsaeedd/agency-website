import { useEffect, useRef, useState, type ReactNode } from 'react'
import { t } from './t'
import { calm, money } from './charts'
import { EMPLOYER_LADDER } from './data'
import { useIsoLayoutEffect } from '../../isoLayoutEffect'
import { addScene, absTop, clamp01, isStatic } from '../home/scrollStage'
import { getLenis } from '../../three/bus'

// "One month, three moments": a starter, payday with the WPS file, and a leaver, each with a small live UI.

function useOnView(cb: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) { cb(); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { cb(); io.disconnect() } }, { threshold: 0.45 })
    io.observe(el)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return ref
}

// Bahrain end of service: old rules up to March 2024, monthly SIO payments since.
function eosb(years: number, basic: number) {
  const newMonths = Math.min(31, Math.round(years * 12))
  const oldYears = Math.max(0, years - newMonths / 12)
  const oldDays = 15 * Math.min(oldYears, 3) + 30 * Math.max(oldYears - 3, 0)
  const oldAmt = (basic / 30) * oldDays
  let newAmt = 0
  for (let m = 0; m < newMonths; m++) newAmt += basic * (oldYears + m / 12 < 3 ? 0.042 : 0.084)
  return { oldAmt, newAmt, total: oldAmt + newAmt, oldDays }
}

function Onboard() {
  const [cpr, setCpr] = useState('')
  const [iban, setIban] = useState('BH67 BMAG 0000 1299 1234 56')
  const [bh, setBh] = useState(true)
  const cprOk = /^\d{9}$/.test(cpr.replace(/\s/g, ''))
  const ibOk = /^BH\d{2}[A-Z]{4}[A-Z0-9]{14}$/.test(iban.replace(/\s/g, '').toUpperCase())
  return (
    <div className="mu">
      <div className="mu-bar"><b>{t("New starter")}</b><span>{t("Step 2 of 3")}</span></div>
      <div className="mu-person"><span className="mu-av">HR</span><span><b>{t("New hire")}</b><small>{t("HR Officer · starts Thursday 1 October")}</small></span></div>
      <label className="mu-f"><span>{t("CPR number")}</span><input value={cpr} onChange={(e) => setCpr(e.target.value)} placeholder={t("9 digits")} inputMode="numeric" maxLength={11} spellCheck={false} /><i className={cprOk ? 'ok' : 'no'} aria-hidden="true">{cprOk ? '✓' : '!'}</i></label>
      <label className="mu-f"><span>{t("IBAN")}</span><input value={iban} onChange={(e) => setIban(e.target.value)} maxLength={34} spellCheck={false} /><i className={ibOk ? 'ok' : 'no'} aria-hidden="true">{ibOk ? '✓' : '!'}</i></label>
      <div className="mu-seg" role="group" aria-label={t("Nationality")}>
        <button type="button" aria-pressed={bh} onClick={() => setBh(true)}>{t("Bahraini")}</button>
        <button type="button" aria-pressed={!bh} onClick={() => setBh(false)}>{t("Expat")}</button>
      </div>
      <ul className="mu-checks" aria-live="polite">
        <li className={cprOk ? 'ok' : 'no'}>{cprOk ? t('CPR looks right') : t('A CPR number has 9 digits')}</li>
        <li className={ibOk ? 'ok' : 'no'}>{ibOk ? t('Bahrain IBAN, 22 characters') : t('Bahrain IBANs start with BH and have 22 characters')}</li>
        <li className="ok">{bh ? t('SIO set: 8% from her salary, 18% from you') : t('SIO set: 1% from her salary, 3% from you')}</li>
        <li className="ok">{t("30 days annual leave, from her contract")}</li>
      </ul>
    </div>
  )
}

const COLS = ['CPR', 'Name', 'Bank', 'IBAN', 'Month', 'Basic', 'Allowances', 'Deductions', 'Net pay', 'Days worked']
function Wps({ active }: { active?: boolean }) {
  const [n, setN] = useState(COLS.length)
  const [running, setRunning] = useState(false)
  const timer = useRef(0)
  const run = () => {
    clearTimeout(timer.current)
    if (calm()) { setN(COLS.length); return }
    setN(0); setRunning(true)
    let k = 0
    const tick = () => { k++; setN(k); if (k < COLS.length) timer.current = window.setTimeout(tick, 150); else setRunning(false) }
    timer.current = window.setTimeout(tick, 250)
  }
  // stacked flow: run once on view. Sticky story (desktop): run each time the chapter becomes the active one.
  const story = useRef(active)
  story.current = active
  const ref = useOnView(() => { if (story.current === undefined) run() })
  useEffect(() => { if (active) run() }, [active]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(timer.current), [])
  const done = n === COLS.length
  return (
    <div className="mu" ref={ref}>
      <div className="mu-bar"><b>{t("WPS salary file, October")}</b><span className="tnum">{t('{0}/10 checked', n)}</span></div>
      <ul className="mu-cols">{COLS.map((c, i) => <li key={c} className={i < n ? 'ok' : ''}><i aria-hidden="true">{i < n ? '✓' : ''}</i>{t(c)}</li>)}</ul>
      <div className={'mu-file' + (done ? ' on' : '')}>
        <span className="mu-file-i">{t("TXT")}</span>
        <span><b>WPS_OCT_2026.txt</b><small>{done ? t('Every row checked. Ready for your bank.') : t('Checking every row…')}</small></span>
      </div>
      <button type="button" className="mu-go" onClick={run} disabled={running}>{running ? t('Checking…') : t('Build it again')}</button>
    </div>
  )
}

function Eos() {
  const [y, setY] = useState(6)
  const [basic, setBasic] = useState(600)
  const r = eosb(y, basic)
  const oldPct = r.total ? (r.oldAmt / r.total) * 100 : 0
  return (
    <div className="mu">
      <div className="mu-bar"><b>{t("Final settlement")}</b><span>{t("Expat staff")}</span></div>
      <label className="mu-range"><span>{t("Years of service")} <b className="tnum">{y}</b></span>
        <input type="range" min={1} max={20} step={0.5} value={y} onChange={(e) => setY(+e.target.value)} style={{ backgroundSize: ((y - 1) / 19) * 100 + '% 100%' }} />
      </label>
      <div className="mu-seg" role="group" aria-label={t("Basic salary")}>
        {[400, 600, 900].map((b) => <button key={b} type="button" aria-pressed={basic === b} onClick={() => setBasic(b)}>{t('BD {0} basic', b)}</button>)}
      </div>
      <p className="mu-total"><small>{t("End of service due")}</small><b className="tnum">{t('BD {0}', money(r.total, 3))}</b></p>
      <div className="mu-split" aria-hidden="true"><i style={{ width: oldPct + '%' }} /><i /></div>
      <dl className="mu-dl">
        <div><dt><i className="a" />{t('Before March 2024, {0} days', Math.round(r.oldDays))}</dt><dd className="tnum">{t('BD {0}', money(r.oldAmt, 3))}</dd></div>
        <div><dt><i className="b" />{t("Since March 2024, paid monthly to SIO")}</dt><dd className="tnum">{t('BD {0}', money(r.newAmt, 3))}</dd></div>
      </dl>
    </div>
  )
}

function Ch({ n, day, title, children, ui }: { n: string; day: string; title: string; children: ReactNode; ui: ReactNode }) {
  return (
    <article className="hp-ch hp-rv" id={'oct-' + n}>
      <div className="hp-ch-copy">
        <span className="hp-ch-n" aria-hidden="true">{n}</span>
        <p className="hp-ch-day hp-in">{day}</p>
        <h3 className="hp-in">{title}</h3>
        <p className="hp-in">{children}</p>
      </div>
      <div className="hp-ch-ui hp-in">{ui}</div>
    </article>
  )
}

/**
 * Desktop sticky story (>= 900px, not static): the three chapters share one sticky 100vh stage inside a
 * 330vh track and crossfade on one damped progress (never two at once), the day number rolls a little
 * further than the copy, a rail fills. Phones, reduced motion and static tiers keep the stacked flow.
 */
function useMonthStory(sec: React.RefObject<HTMLElement | null>, onActive: (i: number | null) => void) {
  useIsoLayoutEffect(() => {
    const root = sec.current
    const story = root?.querySelector<HTMLElement>('.mo-story')
    if (!root || !story || isStatic() || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const chs = Array.from(story.querySelectorAll<HTMLElement>('.hp-ch'))
    const nums = chs.map((c) => c.querySelector<HTMLElement>('.hp-ch-n'))
    const fill = story.querySelector<HTMLElement>('.mo-rail i')
    const mq = matchMedia('(min-width: 900px)')
    const memo = new WeakMap<HTMLElement, Record<string, string>>()
    const set = (el: HTMLElement | null | undefined, k: string, v: string) => {
      if (!el) return
      const m = memo.get(el) ?? {}
      if (m[k] === v) return
      m[k] = v; memo.set(el, m); el.style.setProperty(k, v)
    }
    const clear = () => {
      for (const el of [...chs, ...nums, fill]) if (el) { memo.delete(el); el.removeAttribute('style') }
    }
    let on = false, act = -2
    const stop = addScene({
      warm: story,
      measure: () => {
        const want = mq.matches
        if (want !== on) {
          on = want
          root.classList.toggle('mo-on', on)
          if (!on) { clear(); act = -2; onActive(null) }
        }
        const top = absTop(story)
        return on ? [top, top + story.offsetHeight - window.innerHeight] : [top, top + 1]
      },
      update: (p) => {
        if (!on) return
        const n = chs.length
        let best = 0, bd = 9
        for (let i = 0; i < n; i++) {
          let x = p * n - (i + 0.5)
          if ((i === 0 && x < 0) || (i === n - 1 && x > 0)) x = 0
          const ax = Math.abs(x)
          if (ax < bd) { bd = ax; best = i }
          // fully on within 0.42 of its centre, gone by 0.5: never two texts at once, and a short fade (round 9: the
          // 0.15 band left a dim half-faded chapter on screen for a long stretch of scroll)
          const o = clamp01(1 - (ax - 0.42) / 0.08)
          set(chs[i], 'opacity', o.toFixed(3))
          set(chs[i], 'transform', `translate3d(0,${(-x * 9).toFixed(2)}vh,0)`)
          set(chs[i], 'visibility', o > 0 ? 'visible' : 'hidden')
          set(nums[i], 'transform', `translate3d(0,${(-x * 16).toFixed(2)}vh,0)`)
        }
        set(fill, 'transform', `scaleX(${p.toFixed(4)})`)
        if (best !== act) {
          act = best
          chs.forEach((c, i) => c.classList.toggle('mo-act', i === best))
          onActive(best)
        }
      },
    })
    // #oct-N links (round 10): the chapters stack in one sticky stage, so a native anchor jump lands on the stage
    // top (chapter 1); go to the point of the track where that chapter is fully on instead
    let hr = 0, ht = 0
    const goHash = () => {
      const i = chs.findIndex((c) => '#' + c.id === location.hash)
      if (i < 0 || !mq.matches) return
      if (!on) { on = true; root.classList.add('mo-on') }
      const y = absTop(story) + ((i + 0.5) / chs.length) * (story.offsetHeight - window.innerHeight)
      const lenis = getLenis()
      if (lenis) lenis.scrollTo(y, { immediate: true })
      else window.scrollTo(0, y)
    }
    const onHash = () => { cancelAnimationFrame(hr); hr = requestAnimationFrame(goHash) }
    const kick = () => { onHash(); window.clearTimeout(ht); ht = window.setTimeout(() => { onHash(); ht = window.setTimeout(onHash, 600) }, 400) }
    if (location.hash.startsWith('#oct-')) {
      if (document.readyState === 'complete') kick()
      else window.addEventListener('load', kick, { once: true })
    }
    window.addEventListener('hashchange', onHash)
    return () => {
      stop(); cancelAnimationFrame(hr); window.clearTimeout(ht)
      window.removeEventListener('load', kick); window.removeEventListener('hashchange', onHash)
      root.classList.remove('mo-on'); clear()
    }
  }, [])
}

export function Month() {
  const now = EMPLOYER_LADDER.find((l) => l.y === '2026')
  const secRef = useRef<HTMLElement>(null)
  const [act, setAct] = useState<number | null>(null)
  useMonthStory(secRef, setAct)
  return (
    <section ref={secRef} id="month" className="hp-sec hp-month">
      <div className="hp-head hp-rv">
        <p className="hp-eyebrow hp-in">{t("A month with RAL HR")}</p>
        <h2 className="hp-in">{t("One month, three moments.")} <span className="serif">{t("Every chore, handled.")}</span></h2>
        <p className="hp-in">{t("One month of HR, from a first day to a last one. Try each step yourself: type, tap, slide.")}</p>
      </div>
      <ul className="hp-rulechips hp-rv" aria-label={t("The rules, built in")}>
        <li className="hp-in"><b className="tnum">8%</b><span>{t("SIO, Bahraini staff")}</span></li>
        <li className="hp-in"><b className="tnum">1% + 3%</b><span>{t("SIO, expat staff and you")}</span></li>
        <li className="hp-in"><b className="tnum">{now ? now.r : 18}%</b><span>{t("Your SIO share for Bahraini staff, 2026")}</span></li>
        <li className="hp-in"><b className="tnum">10/10</b><span>{t("WPS columns checked")}</span></li>
      </ul>
      <div className="mo-story">
      <div className="mo-stage">
      <div className="hp-chs">
        <Ch n="01" day={t("Thursday 1 October")} title={t("A new hire starts today.")} ui={<Onboard />}>
          {t("Add a new starter with her CPR and IBAN. RAL HR checks both as you type, sets up her leave, SIO and WPS details, and her app invite is on her phone before lunch.")}
        </Ch>
        <Ch n="25" day={t("Sunday 25 October")} title={t("Payday, and a WPS file your bank accepts.")} ui={<Wps active={act === null ? undefined : act === 1} />}>
          {t("Payroll runs with SIO worked out for every Bahraini and expat. Then RAL HR builds the LMRA salary file and checks all 10 columns on every row. You upload it to your bank as usual. We never touch the money.")}
        </Ch>
        <Ch n="31" day={t("Saturday 31 October")} title={t("Someone leaves. Their gratuity is ready.")} ui={<Eos />}>
          {t("End of service is worked out for you, split between the old rules and the monthly SIO payments that started in March 2024. Slide the years and watch it update.")}
        </Ch>
      </div>
      <div className="mo-rail" aria-hidden="true"><i />{["01", "25", "31"].map((d, i) => <span key={d} className={act === i ? "on" : undefined}>{d}</span>)}</div>
      </div>
      </div>
    </section>
  )
}
