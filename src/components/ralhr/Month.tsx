import { useEffect, useRef, useState, type ReactNode } from 'react'
import { t } from './t'
import { calm, money } from './charts'
import { EMPLOYER_LADDER } from './data'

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
  const [cpr, setCpr] = useState('910412275')
  const [iban, setIban] = useState('BH67 BMAG 0000 1299 1234 56')
  const [bh, setBh] = useState(true)
  const cprOk = /^\d{9}$/.test(cpr.replace(/\s/g, ''))
  const ibOk = /^BH\d{2}[A-Z]{4}[A-Z0-9]{14}$/.test(iban.replace(/\s/g, '').toUpperCase())
  return (
    <div className="mu">
      <div className="mu-bar"><b>{t("New starter")}</b><span>{t("Step 2 of 3")}</span></div>
      <div className="mu-person"><span className="mu-av">FJ</span><span><b>{t("Fatima Janahi")}</b><small>{t("HR Officer · starts Thursday 1 October")}</small></span></div>
      <label className="mu-f"><span>{t("CPR number")}</span><input value={cpr} onChange={(e) => setCpr(e.target.value)} inputMode="numeric" maxLength={11} spellCheck={false} /><i className={cprOk ? 'ok' : 'no'} aria-hidden="true">{cprOk ? '✓' : '!'}</i></label>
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
function Wps() {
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
  const ref = useOnView(run)
  useEffect(() => () => clearTimeout(timer.current), [])
  const done = n === COLS.length
  return (
    <div className="mu" ref={ref}>
      <div className="mu-bar"><b>{t("WPS salary file, October")}</b><span className="tnum">{t('{0}/10 checked', n)}</span></div>
      <ul className="mu-cols">{COLS.map((c, i) => <li key={c} className={i < n ? 'ok' : ''}><i aria-hidden="true">{i < n ? '✓' : ''}</i>{t(c)}</li>)}</ul>
      <div className={'mu-file' + (done ? ' on' : '')}>
        <span className="mu-file-i">{t("TXT")}</span>
        <span><b>WPS_OCT_2026.txt</b><small>{done ? t('98 rows, every one checked. Ready for your bank.') : t('Checking every row…')}</small></span>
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
      <div className="mu-bar"><b>{t("Final settlement")}</b><span>{t("Mahmoud Fathy, expat")}</span></div>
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

export function Month() {
  const now = EMPLOYER_LADDER.find((l) => l.y === '2026')
  return (
    <section id="month" className="hp-sec hp-month">
      <div className="hp-head hp-rv">
        <p className="hp-eyebrow hp-in">{t("A month with RAL HR")}</p>
        <h2 className="hp-in">{t("One month, three moments.")} <span className="serif">{t("Every chore, handled.")}</span></h2>
        <p className="hp-in">{t("Follow one month at our demo company: 98 people across Seef, Sitra and Juffair. Everything below is live. Type in it, tap it, slide it.")}</p>
      </div>
      <ul className="hp-rulechips hp-rv" aria-label={t("The rules, built in")}>
        <li className="hp-in"><b className="tnum">8%</b><span>{t("SIO, Bahraini staff")}</span></li>
        <li className="hp-in"><b className="tnum">1% + 3%</b><span>{t("SIO, expat staff and you")}</span></li>
        <li className="hp-in"><b className="tnum">{now ? now.r : 18}%</b><span>{t("Your SIO share for Bahraini staff, 2026")}</span></li>
        <li className="hp-in"><b className="tnum">10/10</b><span>{t("WPS columns checked")}</span></li>
      </ul>
      <div className="hp-chs">
        <Ch n="01" day={t("Thursday 1 October")} title={t("Fatima starts today.")} ui={<Onboard />}>
          {t("Add a new starter with her CPR and IBAN. RAL HR checks both as you type, sets up her leave, SIO and WPS details, and her app invite is on her phone before lunch.")}
        </Ch>
        <Ch n="25" day={t("Sunday 25 October")} title={t("Payday, and a WPS file your bank accepts.")} ui={<Wps />}>
          {t("Payroll runs with SIO worked out for every Bahraini and expat. Then RAL HR builds the LMRA salary file and checks all 10 columns on every row. You upload it to your bank as usual. We never touch the money.")}
        </Ch>
        <Ch n="31" day={t("Saturday 31 October")} title={t("Mahmoud leaves. His gratuity is ready.")} ui={<Eos />}>
          {t("End of service is worked out for you, split between the old rules and the monthly SIO payments that started in March 2024. Slide the years and watch it update.")}
        </Ch>
      </div>
    </section>
  )
}
