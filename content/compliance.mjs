// Bahrain HR compliance hub: /bahrain-hr-compliance/ + 4 topic pages, EN + AR.
// Registered in content/pages.mjs (EN) and content/pages-ar.mjs (AR via toAr).
// Rules: facts only from official sources (each page lists them under Sources),
// every page carries "Last reviewed: Nov 2026", no other company or HR product
// is named, no em dashes. Where a figure is not confirmed by an official source,
// the page says so and points to the authority instead of quoting a number.

const D = '2026-11-30'
const B = '/bahrain-hr-compliance/'
const WA = 'https://wa.me/97338218181'
const REV_EN = 'Last reviewed: Nov 2026'
const REV_AR = 'آخر مراجعة: نوفمبر 2026'

const S = {
  labour: ['Labour Law for the Private Sector, Law No. 36 of 2012 (Legislation and Legal Opinion Commission)', 'https://www.lloc.gov.bh/FullEn/K3612.docx'],
  sioLaw: ['Law No. 14 of 2022 amending the Social Insurance Law (Legislation and Legal Opinion Commission)', 'https://www.lloc.gov.bh/FullEn/K1422.docx'],
  sioEos: ['SIO: end of service benefits for non-Bahraini workers', 'https://www.sio.gov.bh/en/end-of-service-benefits'],
  sio: ['Social Insurance Organization (SIO)', 'https://www.sio.gov.bh/'],
  wps: ['LMRA: Wage Protection System', 'https://www.lmra.gov.bh/en/page/show/633'],
  wpsSteps: ['LMRA: how employers register and pay through WPS', 'https://www.lmra.gov.bh/en/page/show/638'],
  fees: ['LMRA: work permit fees', 'https://www.lmra.gov.bh/en/page/show/120'],
  fees2: ['LMRA: work permit renewal fees', 'https://www.lmra.gov.bh/en/page/show/106'],
  parallel: ['LMRA FAQ: parallel Bahrainisation', 'https://www.lmra.gov.bh/en/faq/question/57'],
  lmra: ['Labour Market Regulatory Authority (LMRA)', 'https://www.lmra.gov.bh/'],
}
const SA = {
  labour: ['قانون العمل في القطاع الأهلي، القانون رقم 36 لسنة 2012 (هيئة التشريع والرأي القانوني)', S.labour[1]],
  sioLaw: ['القانون رقم 14 لسنة 2022 بتعديل قانون التأمين الاجتماعي (هيئة التشريع والرأي القانوني)', S.sioLaw[1]],
  sioEos: ['الهيئة العامة للتأمين الاجتماعي: مكافأة نهاية الخدمة للعمال غير البحرينيين', S.sioEos[1]],
  sio: ['الهيئة العامة للتأمين الاجتماعي', S.sio[1]],
  wps: ['هيئة تنظيم سوق العمل: نظام حماية الأجور', S.wps[1]],
  wpsSteps: ['هيئة تنظيم سوق العمل: تسجيل أصحاب العمل والدفع عبر نظام حماية الأجور', S.wpsSteps[1]],
  fees: ['هيئة تنظيم سوق العمل: رسوم تصاريح العمل', S.fees[1]],
  fees2: ['هيئة تنظيم سوق العمل: رسوم تجديد تصاريح العمل', S.fees2[1]],
  parallel: ['هيئة تنظيم سوق العمل، الأسئلة الشائعة: البحرنة الموازية', S.parallel[1]],
  lmra: ['هيئة تنظيم سوق العمل', S.lmra[1]],
}

const ctaEn = (what) => `
<h2>How does RAL HR handle this?</h2>
<p>${what}</p>
<p><a href="/ral-hr/inquire/">Book a RAL HR demo</a> or <a href="${WA}" rel="noopener">message us on WhatsApp</a> and we will walk through it with your own numbers.</p>`
const ctaAr = (what) => `
<h2>كيف يتعامل RAL HR مع ذلك؟</h2>
<p>${what}</p>
<p><a href="/ar/ral-hr/inquire/">احجز عرضًا توضيحيًا لنظام RAL HR</a> أو <a href="${WA}" rel="noopener">راسلنا على WhatsApp</a> وسنشرح لك ذلك بأرقام شركتك.</p>`

const relEn = (links) => `
<h2>Related guides</h2>
<ul>
${links.map(([h, l]) => `  <li><a href="${h}">${l}</a></li>`).join('\n')}
</ul>`
const relAr = (links) => `
<h2>أدلة ذات صلة</h2>
<ul>
${links.map(([h, l]) => `  <li><a href="/ar${h}">${l}</a></li>`).join('\n')}
</ul>`

const article = { type: 'article', published: D, updated: D, tag: 'Compliance' }

// ── English ──────────────────────────────────────────────────────────────
export const complianceEn = [
  {
    path: B,
    updated: D,
    title: 'Bahrain HR compliance guide 2026: WPS, SIO, end of service, LMRA',
    description:
      'Plain answers on the four HR obligations every Bahrain employer runs into: WPS salary files, SIO contributions, end of service pay and LMRA permits with Bahrainisation. Sourced from official Bahrain law and authorities.',
    eyebrow: 'Bahrain HR compliance',
    h1: 'Bahrain HR compliance, <span class="serif">in plain words.</span>',
    lead: 'Four things decide whether a Bahrain payroll month goes smoothly: the WPS salary file, SIO contributions, end of service, and LMRA permits with Bahrainisation. Each guide below answers the common questions first and cites the official source.',
    answer: '<p>A private employer in Bahrain has four recurring HR obligations: pay wages through the LMRA Wage Protection System (WPS), pay monthly social insurance contributions to the SIO for Bahraini and non-Bahraini staff, provide end of service benefits (now funded monthly through the SIO for non-Bahraini workers), and keep LMRA work permits and Bahrainisation in order. The guides below explain each one with official sources.</p>',
    body: `
<h2>Which guide do you need?</h2>
<ul class="cards">
  <li>
    <p class="tag">Payroll</p>
    <h2><a href="${B}wps/">WPS salary files in Bahrain</a></h2>
    <p>Who must pay through WPS, how the LMRA salary file flows from your system to the bank, and what happens when it is late or wrong.</p>
  </li>
  <li>
    <p class="tag">Social insurance</p>
    <h2><a href="${B}sio/">SIO contributions for Bahraini and non-Bahraini staff</a></h2>
    <p>The 2026 pension rates, work injury and unemployment shares, and the new monthly end of service contribution for non-Bahraini workers.</p>
  </li>
  <li>
    <p class="tag">Final settlement</p>
    <h2><a href="${B}end-of-service/">End of service calculation, with a worked example</a></h2>
    <p>The Labour Law formula, the March 2024 SIO change, and a step-by-step example you can copy.</p>
  </li>
  <li>
    <p class="tag">Permits</p>
    <h2><a href="${B}lmra-bahrainisation/">LMRA permits and Bahrainisation tracking</a></h2>
    <p>Official permit fees, parallel Bahrainisation, and how to keep your quota visible every month.</p>
  </li>
</ul>

<h2>What does a compliant payroll month look like?</h2>
<ol>
  <li>Confirm joiners, leavers and wage changes before the cut-off.</li>
  <li>Run payroll and calculate SIO shares on the registered wage for each employee.</li>
  <li>For non-Bahraini staff, include the monthly end of service contribution to the SIO.</li>
  <li>Generate the WPS salary file, upload it in the LMRA system and approve it at your bank.</li>
  <li>Check permits, CPRs and passports that expire in the next 60 to 90 days, and your Bahrainisation figure.</li>
</ol>
<p>For the wider month-end routine, see the <a href="/insights/payroll-month-end-checklist/">payroll month-end checklist</a>. If you are choosing software for this, read <a href="/insights/choosing-an-hr-system-bahrain/">how to choose an HR system in Bahrain (2026)</a>.</p>
${ctaEn('RAL HR is an HR and payroll system built in Bahrain around these four obligations. It produces the LMRA salary file, works out SIO shares and end of service from your records, tracks Bahrainisation, and warns you before permits and documents expire, in Arabic and English.')}`,
    faq: [
      { q: 'Who enforces HR compliance in Bahrain?', a: 'Mainly two bodies: the Labour Market Regulatory Authority (LMRA) for work permits, Bahrainisation and the Wage Protection System, and the Social Insurance Organization (SIO) for pension, insurance and, since March 2024, end of service for non-Bahraini workers. The Labour Law, Law No. 36 of 2012, sets the underlying employment rules.' },
      { q: 'Does this apply to small businesses?', a: 'Yes. SIO registration, Labour Law rules and LMRA permits apply to private employers of every size, and LMRA states that the upgraded WPS covers all private sector employers.' },
      { q: 'How often should I check these rules?', a: 'At least once a year and whenever the SIO or LMRA announces a change. Contribution rates in particular are rising each year until 2028 under Law No. 14 of 2022.' },
    ],
    sources: [S.lmra, S.sio, S.labour, S.sioLaw],
    reviewed: REV_EN,
  },
  {
    ...article,
    path: B + 'wps/',
    readMinutes: 5,
    title: 'WPS in Bahrain explained: salary files, banks and deadlines (2026)',
    description:
      'How the LMRA Wage Protection System works for Bahrain employers in 2026: who must use it, the four setup steps, how the salary file reaches the bank, and what happens if you do not comply.',
    eyebrow: 'Bahrain HR compliance · WPS',
    h1: 'WPS in Bahrain: <span class="serif">salary files, banks and deadlines.</span>',
    lead: 'The Wage Protection System lets the LMRA see that every worker is paid in full and on time. Here is how it works for an employer, step by step.',
    answer: '<p>The Wage Protection System (WPS) is run by the LMRA and requires private employers to pay wages through a CBB-licensed bank or payment provider registered with the LMRA. Each month you upload a payroll file in the LMRA system and approve the payment at your bank, so the LMRA can match what was paid to each worker. Not complying can block LMRA services for your business.</p>',
    body: `
<h2>Who has to pay salaries through WPS?</h2>
<p>The LMRA's upgraded WPS covers all private sector employers, not only large ones. Wages must go through a bank or payment service provider licensed by the Central Bank of Bahrain (CBB) and registered with the LMRA. Published guidance indicates the first mandatory filing under the upgraded system fell at the end of the first quarter of 2026; check the LMRA page for the deadlines that apply to you now.</p>

<h2>How do you set up WPS as an employer?</h2>
<p>The LMRA describes four steps:</p>
<ol>
  <li><strong>Appoint a Wage Responsible Person</strong> who will handle the payroll file for the company.</li>
  <li><strong>Register the company's salary account</strong> with a CBB-licensed bank or payment provider registered with the LMRA.</li>
  <li><strong>Upload the payroll file</strong> each month in the LMRA Expat Management System (EMS).</li>
  <li><strong>Approve the payment at the bank</strong>, which then pays each worker.</li>
</ol>

<h2>What goes into the WPS salary file?</h2>
<p>One row per worker, identified by CPR, with the amounts actually paid for the period and the worker's account details. The LMRA and your bank publish the current file format. Most rejections come from small data problems: a wrong CPR, a closed account, or totals that do not match what the bank is asked to pay. Our longer <a href="/insights/wps-payroll-bahrain-guide/">WPS guide for SMEs</a> lists the common causes and a monthly routine that passes first time.</p>

<h2>What happens if wages are not paid through WPS?</h2>
<p>The LMRA does not publish a single fine table for WPS on the pages we reviewed, so we do not quote amounts. What it does make clear is that an employer who does not comply can have LMRA services blocked, which in practice means new permits and renewals stop until the issue is fixed. Late or missing salaries are also a Labour Law matter.</p>
${ctaEn('RAL HR builds the LMRA salary file from your payroll run and checks every row (CPR, account, amount) before you download it. It never moves money: you upload the file and approve it at your bank as usual.')}
${relEn([[B + 'sio/', 'SIO contributions for Bahraini and non-Bahraini staff'], ['/insights/wps-payroll-bahrain-guide/', 'WPS payroll in Bahrain: a practical guide for SMEs'], ['/insights/payroll-month-end-checklist/', 'Payroll month-end checklist']])}`,
    faq: [
      { q: 'Does WPS apply to a company with only a few employees?', a: 'Yes. The LMRA states that the upgraded WPS covers all private sector employers.' },
      { q: 'Can I pay salaries in cash under WPS?', a: 'No. WPS works by paying wages through a CBB-licensed bank or payment provider registered with the LMRA, so the payment can be matched to each worker.' },
      { q: 'Who uploads the WPS file?', a: 'The Wage Responsible Person appointed by the company uploads the payroll file in the LMRA Expat Management System, then the payment is approved at the bank.' },
    ],
    sources: [S.wps, S.wpsSteps],
    reviewed: REV_EN,
  },
  {
    ...article,
    path: B + 'sio/',
    readMinutes: 6,
    title: 'SIO contributions in Bahrain 2026: Bahraini and non-Bahraini rates',
    description:
      'The 2026 SIO contribution rates for Bahraini and non-Bahraini employees in Bahrain: pension, work injury, unemployment and the monthly end of service contribution, from official sources.',
    eyebrow: 'Bahrain HR compliance · SIO',
    h1: 'SIO contributions in 2026: <span class="serif">Bahraini and non-Bahraini staff.</span>',
    lead: 'Social insurance is the largest cost on top of salary for most Bahrain employers, and the rates are moving every year until 2028. This page sets out what applies in 2026.',
    answer: '<p>For a Bahraini employee in 2026, the employer pays 15% of the wage for pension (rising 1 point a year to 17% in 2028) plus 3% for work injury, and the employee pays 7% for pension plus 1% unemployment insurance. For a non-Bahraini employee, the employer pays 3% for work injury and, since March 2024, a monthly end of service contribution of 4.2% (8.4% after three years of service), and the employee pays 1% unemployment insurance.</p>',
    body: `
<h2>What does the employer pay for a Bahraini employee in 2026?</h2>
<ul>
  <li><strong>Pension: 15%</strong> of the wage. Law No. 14 of 2022 raises the employer share by one percentage point a year, from 11% in 2022 to 17% in 2028, so it is 16% in 2027.</li>
  <li><strong>Work injury: 3%</strong>, paid by the employer.</li>
  <li><strong>Unemployment insurance:</strong> there may also be a small employer share; confirm the current rate with the SIO before you budget.</li>
</ul>

<h2>What does a Bahraini employee pay?</h2>
<p><strong>7%</strong> for pension and <strong>1%</strong> for unemployment insurance, deducted from salary each month and paid to the SIO by the employer together with the employer's share.</p>

<h2>What does the employer pay for a non-Bahraini employee?</h2>
<ul>
  <li><strong>Work injury: 3%</strong> of the wage.</li>
  <li><strong>End of service: 4.2%</strong> of the wage each month for the first three years of service, then <strong>8.4%</strong>. Workers who already had three or more years of service before 1 March 2024 go straight to 8.4%. This comes from SIO Decision No. 109 of 2023.</li>
</ul>
<p>The non-Bahraini employee pays <strong>1%</strong> for unemployment insurance.</p>

<h2>What wage are contributions calculated on?</h2>
<p>On the wage registered with the SIO for each employee, up to a monthly ceiling set under the Social Insurance Law. Which allowances count is defined in the law, so check your contract structure against it. The most common error is a registered wage that was never updated after a raise, which makes every month's contribution wrong until someone notices.</p>

<h2>Example: one Bahraini and one non-Bahraini employee in 2026</h2>
<p>Both earn a registered wage of BHD 800 a month. The non-Bahraini employee has two years of service.</p>
<ul>
  <li>Bahraini: employer pension 15% = BHD 120, work injury 3% = BHD 24. Employee pension 7% = BHD 56, unemployment 1% = BHD 8.</li>
  <li>Non-Bahraini: employer work injury 3% = BHD 24, end of service 4.2% = BHD 33.60. Employee unemployment 1% = BHD 8.</li>
</ul>
<p>Add any employer unemployment share the SIO confirms for your company.</p>
${ctaEn('RAL HR works out employee and employer SIO shares for Bahraini and non-Bahraini staff every month, including the end of service contribution, and keeps a monthly register you can reconcile against the SIO statement. When a rate changes, it is updated in one place and every payslip follows.')}
${relEn([[B + 'end-of-service/', 'End of service calculation, with a worked example'], ['/insights/sio-contributions-explained/', 'SIO contributions explained'], [B + 'wps/', 'WPS salary files in Bahrain']])}`,
    faq: [
      { q: 'What is the SIO employer pension rate in Bahrain in 2026?', a: '15% of the wage for Bahraini employees. Under Law No. 14 of 2022 it rises by one percentage point each year until it reaches 17% in 2028.' },
      { q: 'Do non-Bahraini employees pay pension contributions?', a: 'No. Non-Bahraini employees are covered for work injury (3%, paid by the employer) and unemployment insurance (1%, paid by the employee), plus the employer-funded end of service contribution since March 2024.' },
      { q: 'When did the SIO start collecting end of service for expats?', a: 'From 1 March 2024, under SIO Decision No. 109 of 2023. Employers pay 4.2% of the wage monthly for the first three years of service and 8.4% after that.' },
    ],
    sources: [S.sioLaw, S.sioEos, S.sio],
    reviewed: REV_EN,
  },
  {
    ...article,
    path: B + 'end-of-service/',
    readMinutes: 6,
    title: 'How to calculate end of service in Bahrain (2026), with a worked example',
    description:
      'How end of service is calculated in Bahrain in 2026: the Labour Law formula (half a month per year for 3 years, then one month), the March 2024 SIO scheme for non-Bahraini workers, and a full worked example.',
    eyebrow: 'Bahrain HR compliance · End of service',
    h1: 'How to calculate end of service in Bahrain, <span class="serif">with a worked example.</span>',
    lead: 'End of service is often the largest single payment a small employer makes. Since March 2024 it works differently for non-Bahraini workers, so the old rule of thumb is no longer the whole story.',
    answer: '<p>Under Article 116 of the Labour Law (Law No. 36 of 2012), end of service is half a month\'s wage for each of the first three years of service and one month\'s wage for each year after that, with part years counted pro rata and no minimum service. The wage is the last basic wage plus social allowance. For non-Bahraini workers, service from 1 March 2024 is funded by monthly employer contributions to the SIO, which pays the worker at exit; service before that date is still paid by the employer under the Labour Law.</p>',
    body: `
<h2>Who is entitled to end of service under the Labour Law?</h2>
<p>Article 116 covers workers who are not covered by the Social Insurance Law's pension scheme. In practice that means non-Bahraini workers; Bahraini workers build their long-term benefit through SIO pension contributions instead. There is no minimum period of service: a worker who leaves after eight months is entitled to a pro rata amount.</p>

<h2>What is the formula?</h2>
<ul>
  <li><strong>Years 1 to 3:</strong> half a month's wage for each year.</li>
  <li><strong>Year 4 onwards:</strong> one month's wage for each year.</li>
  <li><strong>Part years:</strong> counted pro rata.</li>
  <li><strong>Wage:</strong> the last basic wage plus social allowance (Article 47).</li>
</ul>

<h2>Worked example: how much is owed?</h2>
<p>A non-Bahraini accountant earns a basic wage of BHD 500 plus a social allowance of BHD 100, so the wage for end of service is <strong>BHD 600</strong>. She worked 5 years and 6 months.</p>
<ol>
  <li>First 3 years: 3 × 0.5 × BHD 600 = <strong>BHD 900</strong>.</li>
  <li>Remaining 2.5 years: 2.5 × 1 × BHD 600 = <strong>BHD 1,500</strong>.</li>
  <li>Total under the Labour Law formula: <strong>BHD 2,400</strong>.</li>
</ol>
<p>Now split it by date. If she joined on 1 September 2021 and leaves on 28 February 2027, her service before 1 March 2024 (2 years and 6 months) is paid by the employer under the Labour Law, and her service from 1 March 2024 is paid by the SIO from the contributions the employer made each month. Confirm the exact split for each worker with the SIO before you settle.</p>

<h2>How does the SIO scheme work for service since March 2024?</h2>
<p>Under SIO Decision No. 109 of 2023, from 1 March 2024 the employer pays the SIO <strong>4.2%</strong> of the worker's wage every month for the first three years of service and <strong>8.4%</strong> after that (8.4% straight away for workers who already had three or more years of service before March 2024). When the worker leaves, the SIO pays the benefit based on the last wage, capped at the contributions paid. For a BHD 600 wage that is BHD 25.20 a month at 4.2% and BHD 50.40 a month at 8.4%.</p>

<h2>What else goes into a final settlement?</h2>
<p>Unpaid salary up to the last day, untaken annual leave, and any other amounts in the contract. See the full <a href="/insights/end-of-service-gratuity-bahrain/">end of service guide</a> for more examples and the mistakes employers make most.</p>
${ctaEn('RAL HR keeps each worker\'s start date, wage history and SIO contributions in one record, so the end of service figure, the pre-March-2024 employer portion and the final settlement are worked out from real data, not from memory.')}
${relEn([['/insights/end-of-service-gratuity-bahrain/', 'End of service in Bahrain: how gratuity is calculated'], [B + 'sio/', 'SIO contributions in 2026'], ['/insights/bahrain-annual-leave-public-holidays/', 'Annual leave and public holidays in Bahrain']])}`,
    faq: [
      { q: 'How many days of end of service per year in Bahrain?', a: 'Half a month\'s wage (about 15 days) for each of the first three years, and one month\'s wage for each year after that, under Article 116 of Law No. 36 of 2012.' },
      { q: 'Is there a minimum service period for end of service?', a: 'No. Article 116 has no minimum service; part years are counted pro rata.' },
      { q: 'Do Bahraini employees get end of service from the employer?', a: 'Article 116 applies to workers not covered by the Social Insurance Law pension scheme. Bahraini workers are covered by SIO pension, which is funded by monthly contributions instead.' },
      { q: 'Who pays end of service for expats after March 2024?', a: 'For service from 1 March 2024 the SIO pays it, funded by the employer\'s monthly 4.2% or 8.4% contribution. Service before that date is still paid by the employer under the Labour Law.' },
    ],
    sources: [S.labour, S.sioEos],
    reviewed: REV_EN,
  },
  {
    ...article,
    path: B + 'lmra-bahrainisation/',
    readMinutes: 5,
    title: 'LMRA permits and Bahrainisation in 2026: fees and quota tracking',
    description:
      'Official LMRA work permit fees for 2026, how parallel Bahrainisation works, and a simple way for Bahrain employers to track their Bahrainisation figure every month.',
    eyebrow: 'Bahrain HR compliance · LMRA',
    h1: 'LMRA permits and Bahrainisation: <span class="serif">fees and quota tracking.</span>',
    lead: 'Every non-Bahraini worker needs an LMRA work permit, and how many you can hold depends on your Bahrainisation figure. Here is what the LMRA publishes and how to stay ahead of it.',
    answer: '<p>A new LMRA work permit costs BHD 195 for one year or BHD 390 for two years plus a BHD 5 administration fee, and a renewal costs BHD 105 a year plus BHD 90 for health care. Each sector has a Bahrainisation quota; an employer below it can still hire through parallel Bahrainisation by paying an extra BHD 250 for one year or BHD 500 for two years per permit. Track your quota monthly using the LMRA calculator for your sector.</p>',
    body: `
<h2>How much does an LMRA work permit cost in 2026?</h2>
<ul>
  <li><strong>New permit:</strong> BHD 195 for one year or BHD 390 for two years, plus a BHD 5 administration fee.</li>
  <li><strong>Renewal:</strong> BHD 105 a year plus BHD 90 for health care.</li>
  <li><strong>Monthly fee:</strong> published guidance describes a monthly fee from 1 January 2026 of around BHD 7.5 per worker for employers with 1 to 5 workers and BHD 12.5 for 6 or more. Confirm the current figure on the LMRA site before budgeting.</li>
</ul>

<h2>What is Bahrainisation?</h2>
<p>Bahrainisation is the share of Bahraini employees a company must keep, set by sector and company size. The LMRA uses it when deciding how many work permits a company can hold. Quota percentages vary by activity, so use the LMRA's own calculator for your sector rather than a general figure.</p>

<h2>What is parallel Bahrainisation?</h2>
<p>If your Bahrainisation figure is below the quota, you can still obtain a permit by paying an extra fee per permit: <strong>BHD 250</strong> for one year or <strong>BHD 500</strong> for two years, according to the LMRA.</p>

<h2>How should you track Bahrainisation and permits?</h2>
<ol>
  <li>Recalculate your Bahrainisation figure every month from the live headcount, not once a year.</li>
  <li>Before hiring a non-Bahraini worker, check the effect on the figure.</li>
  <li>Keep a 90 day view of permit, CPR and passport expiries so renewals are never rushed.</li>
</ol>
<p>The full permit journey, from application to cancellation, is in our <a href="/insights/lmra-work-permit-lifecycle/">LMRA work permit lifecycle guide</a>, and the document routine is in <a href="/insights/hr-document-expiry-tracking/">HR document expiry tracking</a>.</p>
${ctaEn('RAL HR calculates your Bahrainisation figure from the live employee list and produces a report ready for the LMRA. It reminds you before work permits, CPRs and passports expire, so renewals happen on time.')}
${relEn([['/insights/lmra-work-permit-lifecycle/', 'LMRA work permit lifecycle'], ['/insights/hr-document-expiry-tracking/', 'HR document expiry tracking'], [B + 'wps/', 'WPS salary files in Bahrain']])}`,
    faq: [
      { q: 'How much is a 2 year work permit in Bahrain?', a: 'BHD 390 for a new two-year permit, plus a BHD 5 administration fee, according to the LMRA fee schedule.' },
      { q: 'How much does it cost to renew a work permit?', a: 'BHD 105 a year plus BHD 90 for health care, according to the LMRA.' },
      { q: 'Can I hire if I am below the Bahrainisation quota?', a: 'Yes, through parallel Bahrainisation: an extra BHD 250 per permit for one year or BHD 500 for two years.' },
    ],
    sources: [S.fees, S.fees2, S.parallel, S.lmra],
    reviewed: REV_EN,
  },
]

// ── Arabic (paths are English; content/pages-ar.mjs prefixes /ar) ─────────
export const complianceAr = [
  {
    path: B,
    updated: D,
    title: 'دليل الامتثال في الموارد البشرية بالبحرين 2026: حماية الأجور والتأمين الاجتماعي ونهاية الخدمة',
    description:
      'إجابات واضحة عن الالتزامات الأربعة التي يواجهها كل صاحب عمل في البحرين: ملفات رواتب نظام حماية الأجور، واشتراكات التأمين الاجتماعي، ومكافأة نهاية الخدمة، وتصاريح هيئة تنظيم سوق العمل والبحرنة، من مصادر رسمية.',
    eyebrow: 'الامتثال في الموارد البشرية بالبحرين',
    h1: 'الامتثال في الموارد البشرية بالبحرين، <span class="serif">بكلمات واضحة.</span>',
    lead: 'أربعة أمور تحدد ما إذا كان شهر الرواتب سيمر بسلاسة: ملف نظام حماية الأجور، واشتراكات التأمين الاجتماعي، ومكافأة نهاية الخدمة، وتصاريح العمل مع البحرنة. يجيب كل دليل أدناه عن الأسئلة الشائعة أولًا ويذكر المصدر الرسمي.',
    answer: '<p>على صاحب العمل في القطاع الخاص بالبحرين أربعة التزامات متكررة: دفع الأجور عبر نظام حماية الأجور التابع لهيئة تنظيم سوق العمل، ودفع اشتراكات التأمين الاجتماعي شهريًا للموظفين البحرينيين وغير البحرينيين، وتوفير مكافأة نهاية الخدمة (التي أصبحت تُموَّل شهريًا عبر الهيئة العامة للتأمين الاجتماعي للعمال غير البحرينيين)، والمحافظة على سلامة تصاريح العمل ونسبة البحرنة. تشرح الأدلة أدناه كل التزام مع مصادره الرسمية.</p>',
    body: `
<h2>أي دليل تحتاج؟</h2>
<ul class="cards">
  <li>
    <p class="tag">الرواتب</p>
    <h2><a href="/ar${B}wps/">ملفات رواتب نظام حماية الأجور في البحرين</a></h2>
    <p>من يجب عليه الدفع عبر النظام، وكيف ينتقل ملف الرواتب من نظامك إلى البنك، وماذا يحدث عند التأخير أو الخطأ.</p>
  </li>
  <li>
    <p class="tag">التأمين الاجتماعي</p>
    <h2><a href="/ar${B}sio/">اشتراكات التأمين الاجتماعي للبحرينيين وغير البحرينيين</a></h2>
    <p>نسب التقاعد لعام 2026، وحصص إصابات العمل والتعطل، واشتراك نهاية الخدمة الشهري الجديد للعمال غير البحرينيين.</p>
  </li>
  <li>
    <p class="tag">التسوية النهائية</p>
    <h2><a href="/ar${B}end-of-service/">حساب مكافأة نهاية الخدمة مع مثال محلول</a></h2>
    <p>معادلة قانون العمل، وتغيير مارس 2024، ومثال خطوة بخطوة يمكنك تطبيقه.</p>
  </li>
  <li>
    <p class="tag">التصاريح</p>
    <h2><a href="/ar${B}lmra-bahrainisation/">تصاريح هيئة تنظيم سوق العمل ومتابعة البحرنة</a></h2>
    <p>الرسوم الرسمية للتصاريح، والبحرنة الموازية، وطريقة إبقاء نسبتك واضحة كل شهر.</p>
  </li>
</ul>

<h2>كيف يبدو شهر رواتب ملتزم؟</h2>
<ol>
  <li>تأكد من المنضمين والمغادرين وتغييرات الأجور قبل موعد الإقفال.</li>
  <li>شغّل الرواتب واحسب حصص التأمين الاجتماعي على الأجر المسجل لكل موظف.</li>
  <li>للموظفين غير البحرينيين، أضف اشتراك نهاية الخدمة الشهري للهيئة العامة للتأمين الاجتماعي.</li>
  <li>أنشئ ملف حماية الأجور، وارفعه في نظام الهيئة، واعتمده في بنكك.</li>
  <li>راجع التصاريح والبطاقات السكانية وجوازات السفر التي تنتهي خلال 60 إلى 90 يومًا، ونسبة البحرنة.</li>
</ol>
<p>للروتين الشهري الكامل، راجع <a href="/ar/insights/payroll-month-end-checklist/">قائمة إقفال الرواتب الشهرية</a>. وإذا كنت تختار نظامًا لذلك، فاقرأ <a href="/ar/insights/choosing-an-hr-system-bahrain/">كيف تختار نظام موارد بشرية في البحرين (2026)</a>.</p>
${ctaAr('RAL HR نظام للموارد البشرية والرواتب بُني في البحرين حول هذه الالتزامات الأربعة. يُصدر ملف رواتب هيئة تنظيم سوق العمل، ويحسب حصص التأمين الاجتماعي ومكافأة نهاية الخدمة من سجلاتك، ويتابع البحرنة، وينبّهك قبل انتهاء التصاريح والمستندات، بالعربية والإنجليزية.')}`,
    faq: [
      { q: 'من الجهة المسؤولة عن الامتثال في الموارد البشرية بالبحرين؟', a: 'جهتان أساسًا: هيئة تنظيم سوق العمل لتصاريح العمل والبحرنة ونظام حماية الأجور، والهيئة العامة للتأمين الاجتماعي للتقاعد والتأمين، ولمكافأة نهاية الخدمة للعمال غير البحرينيين منذ مارس 2024. ويضع قانون العمل رقم 36 لسنة 2012 القواعد الأساسية للتوظيف.' },
      { q: 'هل ينطبق ذلك على الشركات الصغيرة؟', a: 'نعم. التسجيل في التأمين الاجتماعي وقواعد قانون العمل وتصاريح الهيئة تنطبق على أصحاب العمل من كل الأحجام، وتذكر الهيئة أن نظام حماية الأجور المطوّر يشمل جميع أصحاب العمل في القطاع الخاص.' },
      { q: 'كم مرة يجب أن أراجع هذه القواعد؟', a: 'مرة في السنة على الأقل، وكلما أعلنت الهيئة العامة للتأمين الاجتماعي أو هيئة تنظيم سوق العمل عن تغيير. فنسب الاشتراكات ترتفع سنويًا حتى 2028 وفق القانون رقم 14 لسنة 2022.' },
    ],
    sources: [SA.lmra, SA.sio, SA.labour, SA.sioLaw],
    reviewed: REV_AR,
  },
  {
    ...article,
    path: B + 'wps/',
    readMinutes: 5,
    tag: 'الامتثال',
    title: 'شرح نظام حماية الأجور في البحرين: ملفات الرواتب والبنوك والمواعيد (2026)',
    description:
      'كيف يعمل نظام حماية الأجور التابع لهيئة تنظيم سوق العمل لأصحاب العمل في البحرين عام 2026: من يجب عليه استخدامه، وخطوات التسجيل الأربع، وكيف يصل ملف الرواتب إلى البنك، وماذا يحدث عند عدم الالتزام.',
    eyebrow: 'الامتثال في الموارد البشرية · حماية الأجور',
    h1: 'نظام حماية الأجور في البحرين: <span class="serif">الملفات والبنوك والمواعيد.</span>',
    lead: 'يتيح نظام حماية الأجور لهيئة تنظيم سوق العمل التأكد من أن كل عامل يتقاضى أجره كاملًا وفي موعده. إليك كيف يعمل لصاحب العمل خطوة بخطوة.',
    answer: '<p>نظام حماية الأجور تديره هيئة تنظيم سوق العمل، ويُلزم أصحاب العمل في القطاع الخاص بدفع الأجور عبر بنك أو مزوّد خدمات دفع مرخّص من مصرف البحرين المركزي ومسجّل لدى الهيئة. كل شهر ترفع ملف الرواتب في نظام الهيئة وتعتمد الدفع في بنكك، فتطابق الهيئة ما دُفع لكل عامل. وقد يؤدي عدم الالتزام إلى إيقاف خدمات الهيئة لمنشأتك.</p>',
    body: `
<h2>من يجب عليه دفع الرواتب عبر نظام حماية الأجور؟</h2>
<p>يشمل نظام حماية الأجور المطوّر جميع أصحاب العمل في القطاع الخاص، لا الكبار منهم فقط. ويجب أن تمر الأجور عبر بنك أو مزوّد خدمات دفع مرخّص من مصرف البحرين المركزي ومسجّل لدى الهيئة. وتشير الإرشادات المنشورة إلى أن أول تقديم إلزامي في النظام المطوّر كان بنهاية الربع الأول من 2026، فراجع صفحة الهيئة لمعرفة المواعيد التي تنطبق عليك الآن.</p>

<h2>كيف تسجّل منشأتك في نظام حماية الأجور؟</h2>
<p>تصف الهيئة أربع خطوات:</p>
<ol>
  <li><strong>تعيين مسؤول عن الأجور</strong> يتولى ملف الرواتب نيابة عن المنشأة.</li>
  <li><strong>تسجيل حساب الرواتب</strong> لدى بنك أو مزوّد دفع مرخّص ومسجّل لدى الهيئة.</li>
  <li><strong>رفع ملف الرواتب</strong> كل شهر في نظام إدارة الوافدين (EMS) التابع للهيئة.</li>
  <li><strong>اعتماد الدفع في البنك</strong>، ليصرف البنك أجر كل عامل.</li>
</ol>

<h2>ماذا يحتوي ملف رواتب حماية الأجور؟</h2>
<p>سطر لكل عامل، يُعرَّف برقمه الشخصي (CPR)، مع المبالغ المدفوعة فعلًا عن الفترة وبيانات حسابه. وتنشر الهيئة وبنكك صيغة الملف الحالية. ومعظم حالات الرفض سببها أخطاء صغيرة في البيانات: رقم شخصي خاطئ، أو حساب مغلق، أو مجاميع لا تطابق ما يُطلب من البنك دفعه. ويعرض <a href="/ar/insights/wps-payroll-bahrain-guide/">دليلنا المفصّل لنظام حماية الأجور للمنشآت الصغيرة والمتوسطة</a> الأسباب الشائعة وروتينًا شهريًا يمر من أول مرة.</p>

<h2>ماذا يحدث إذا لم تُدفع الأجور عبر النظام؟</h2>
<p>لا تنشر الهيئة جدول غرامات موحدًا لنظام حماية الأجور في الصفحات التي راجعناها، لذلك لا نذكر مبالغ. لكنها توضح أن صاحب العمل غير الملتزم قد تُوقف عنه خدمات الهيئة، أي تتوقف التصاريح الجديدة والتجديدات حتى تُعالج المشكلة. كما أن تأخير الأجور أو عدم دفعها مسألة يحكمها قانون العمل.</p>
${ctaAr('يُنشئ RAL HR ملف رواتب هيئة تنظيم سوق العمل من دورة الرواتب ويدقق كل سطر (الرقم الشخصي والحساب والمبلغ) قبل التنزيل. ولا يحرّك الأموال بنفسه: ترفع الملف وتعتمده في بنكك كالمعتاد.')}
${relAr([[B + 'sio/', 'اشتراكات التأمين الاجتماعي للبحرينيين وغير البحرينيين'], ['/insights/wps-payroll-bahrain-guide/', 'دليل نظام حماية الأجور للمنشآت الصغيرة والمتوسطة'], ['/insights/payroll-month-end-checklist/', 'قائمة إقفال الرواتب الشهرية']])}`,
    faq: [
      { q: 'هل ينطبق نظام حماية الأجور على شركة لديها عدد قليل من الموظفين؟', a: 'نعم. تذكر هيئة تنظيم سوق العمل أن النظام المطوّر يشمل جميع أصحاب العمل في القطاع الخاص.' },
      { q: 'هل يمكن دفع الرواتب نقدًا في ظل النظام؟', a: 'لا. يقوم النظام على دفع الأجور عبر بنك أو مزوّد دفع مرخّص من مصرف البحرين المركزي ومسجّل لدى الهيئة، حتى يمكن مطابقة الدفع مع كل عامل.' },
      { q: 'من يرفع ملف حماية الأجور؟', a: 'يرفعه المسؤول عن الأجور الذي تعيّنه المنشأة في نظام إدارة الوافدين التابع للهيئة، ثم يُعتمد الدفع في البنك.' },
    ],
    sources: [SA.wps, SA.wpsSteps],
    reviewed: REV_AR,
  },
  {
    ...article,
    path: B + 'sio/',
    readMinutes: 6,
    tag: 'الامتثال',
    title: 'اشتراكات التأمين الاجتماعي في البحرين 2026: نسب البحرينيين وغير البحرينيين',
    description:
      'نسب اشتراكات الهيئة العامة للتأمين الاجتماعي لعام 2026 للموظفين البحرينيين وغير البحرينيين: التقاعد وإصابات العمل والتعطل واشتراك نهاية الخدمة الشهري، من مصادر رسمية.',
    eyebrow: 'الامتثال في الموارد البشرية · التأمين الاجتماعي',
    h1: 'اشتراكات التأمين الاجتماعي 2026: <span class="serif">البحرينيون وغير البحرينيين.</span>',
    lead: 'التأمين الاجتماعي هو أكبر تكلفة فوق الراتب لدى معظم أصحاب العمل في البحرين، والنسب تتغير كل عام حتى 2028. توضح هذه الصفحة ما ينطبق في 2026.',
    answer: '<p>للموظف البحريني في 2026، يدفع صاحب العمل 15% من الأجر للتقاعد (ترتفع نقطة واحدة سنويًا حتى 17% في 2028) و3% لإصابات العمل، ويدفع الموظف 7% للتقاعد و1% للتأمين ضد التعطل. وللموظف غير البحريني، يدفع صاحب العمل 3% لإصابات العمل، ومنذ مارس 2024 اشتراكًا شهريًا لنهاية الخدمة بنسبة 4.2% (8.4% بعد ثلاث سنوات خدمة)، ويدفع الموظف 1% للتأمين ضد التعطل.</p>',
    body: `
<h2>ماذا يدفع صاحب العمل عن الموظف البحريني في 2026؟</h2>
<ul>
  <li><strong>التقاعد: 15%</strong> من الأجر. يرفع القانون رقم 14 لسنة 2022 حصة صاحب العمل نقطة مئوية واحدة كل عام، من 11% في 2022 إلى 17% في 2028، فتصبح 16% في 2027.</li>
  <li><strong>إصابات العمل: 3%</strong> يدفعها صاحب العمل.</li>
  <li><strong>التأمين ضد التعطل:</strong> قد تكون هناك حصة صغيرة على صاحب العمل أيضًا، فتأكد من النسبة الحالية مع الهيئة قبل إعداد الميزانية.</li>
</ul>

<h2>ماذا يدفع الموظف البحريني؟</h2>
<p><strong>7%</strong> للتقاعد و<strong>1%</strong> للتأمين ضد التعطل، تُخصم من الراتب كل شهر ويسددها صاحب العمل للهيئة مع حصته.</p>

<h2>ماذا يدفع صاحب العمل عن الموظف غير البحريني؟</h2>
<ul>
  <li><strong>إصابات العمل: 3%</strong> من الأجر.</li>
  <li><strong>نهاية الخدمة: 4.2%</strong> من الأجر شهريًا في السنوات الثلاث الأولى من الخدمة، ثم <strong>8.4%</strong>. ومن كانت لديه ثلاث سنوات خدمة أو أكثر قبل 1 مارس 2024 يبدأ مباشرة بنسبة 8.4%. ويستند ذلك إلى قرار الهيئة رقم 109 لسنة 2023.</li>
</ul>
<p>ويدفع الموظف غير البحريني <strong>1%</strong> للتأمين ضد التعطل.</p>

<h2>على أي أجر تُحسب الاشتراكات؟</h2>
<p>على الأجر المسجل لدى الهيئة لكل موظف، وبحد أقصى شهري يحدده قانون التأمين الاجتماعي. ويحدد القانون البدلات التي تدخل في الحساب، فطابق هيكل عقودك معه. وأكثر الأخطاء شيوعًا أجر مسجل لم يُحدَّث بعد زيادة الراتب، فيصبح اشتراك كل شهر خاطئًا حتى يلاحظه أحد.</p>

<h2>مثال: موظف بحريني وآخر غير بحريني في 2026</h2>
<p>كلاهما أجره المسجل 800 دينار شهريًا، وللموظف غير البحريني سنتان من الخدمة.</p>
<ul>
  <li>البحريني: تقاعد صاحب العمل 15% = 120 دينارًا، وإصابات العمل 3% = 24 دينارًا. تقاعد الموظف 7% = 56 دينارًا، والتعطل 1% = 8 دنانير.</li>
  <li>غير البحريني: إصابات العمل على صاحب العمل 3% = 24 دينارًا، ونهاية الخدمة 4.2% = 33.600 دينارًا. التعطل على الموظف 1% = 8 دنانير.</li>
</ul>
<p>أضف أي حصة تعطل على صاحب العمل تؤكدها الهيئة لمنشأتك.</p>
${ctaAr('يحسب RAL HR حصص الموظف وصاحب العمل في التأمين الاجتماعي للبحرينيين وغير البحرينيين كل شهر، بما فيها اشتراك نهاية الخدمة، ويحتفظ بسجل شهري يمكنك مطابقته مع كشف الهيئة. وعند تغيّر أي نسبة تُحدَّث في مكان واحد وتتبعها كل قسائم الرواتب.')}
${relAr([[B + 'end-of-service/', 'حساب مكافأة نهاية الخدمة مع مثال محلول'], ['/insights/sio-contributions-explained/', 'شرح اشتراكات التأمين الاجتماعي'], [B + 'wps/', 'ملفات رواتب نظام حماية الأجور']])}`,
    faq: [
      { q: 'ما نسبة اشتراك صاحب العمل في التقاعد بالبحرين عام 2026؟', a: '15% من الأجر للموظفين البحرينيين، وترتفع نقطة مئوية واحدة كل عام حتى تبلغ 17% في 2028 وفق القانون رقم 14 لسنة 2022.' },
      { q: 'هل يدفع الموظفون غير البحرينيين اشتراكات تقاعد؟', a: 'لا. يُغطّى الموظف غير البحريني بتأمين إصابات العمل (3% على صاحب العمل) والتأمين ضد التعطل (1% على الموظف)، إضافة إلى اشتراك نهاية الخدمة الذي يموّله صاحب العمل منذ مارس 2024.' },
      { q: 'متى بدأت الهيئة تحصيل مكافأة نهاية الخدمة للوافدين؟', a: 'منذ 1 مارس 2024 بموجب قرار الهيئة رقم 109 لسنة 2023، إذ يدفع صاحب العمل 4.2% من الأجر شهريًا في السنوات الثلاث الأولى و8.4% بعدها.' },
    ],
    sources: [SA.sioLaw, SA.sioEos, SA.sio],
    reviewed: REV_AR,
  },
  {
    ...article,
    path: B + 'end-of-service/',
    readMinutes: 6,
    tag: 'الامتثال',
    title: 'كيف تحسب مكافأة نهاية الخدمة في البحرين (2026) مع مثال محلول',
    description:
      'طريقة حساب مكافأة نهاية الخدمة في البحرين عام 2026: معادلة قانون العمل (نصف شهر عن كل سنة من السنوات الثلاث الأولى ثم شهر كامل)، ونظام الهيئة العامة للتأمين الاجتماعي منذ مارس 2024 للعمال غير البحرينيين، ومثال محلول كامل.',
    eyebrow: 'الامتثال في الموارد البشرية · نهاية الخدمة',
    h1: 'كيف تحسب مكافأة نهاية الخدمة في البحرين، <span class="serif">مع مثال محلول.</span>',
    lead: 'مكافأة نهاية الخدمة غالبًا أكبر دفعة منفردة يدفعها صاحب العمل الصغير. ومنذ مارس 2024 تغيّرت طريقتها للعمال غير البحرينيين، فلم تعد القاعدة القديمة تكفي وحدها.',
    answer: '<p>وفق المادة 116 من قانون العمل (القانون رقم 36 لسنة 2012)، مكافأة نهاية الخدمة أجر نصف شهر عن كل سنة من السنوات الثلاث الأولى، وأجر شهر عن كل سنة بعدها، مع احتساب كسور السنة بالتناسب ودون حد أدنى للخدمة. والأجر هو آخر أجر أساسي مضافًا إليه العلاوة الاجتماعية. وللعمال غير البحرينيين، تُموَّل الخدمة منذ 1 مارس 2024 باشتراكات شهرية يدفعها صاحب العمل للهيئة العامة للتأمين الاجتماعي التي تصرف المكافأة عند انتهاء الخدمة، أما الخدمة قبل ذلك التاريخ فيدفعها صاحب العمل وفق قانون العمل.</p>',
    body: `
<h2>من يستحق مكافأة نهاية الخدمة وفق قانون العمل؟</h2>
<p>تشمل المادة 116 العمال غير المشمولين بنظام التقاعد في قانون التأمين الاجتماعي، أي عمليًا العمال غير البحرينيين، بينما يبني العامل البحريني منفعته طويلة الأجل عبر اشتراكات التقاعد. ولا توجد مدة خدمة دنيا: العامل الذي يغادر بعد ثمانية أشهر يستحق مبلغًا بالتناسب.</p>

<h2>ما المعادلة؟</h2>
<ul>
  <li><strong>السنوات من 1 إلى 3:</strong> أجر نصف شهر عن كل سنة.</li>
  <li><strong>من السنة الرابعة فصاعدًا:</strong> أجر شهر عن كل سنة.</li>
  <li><strong>كسور السنة:</strong> تُحسب بالتناسب.</li>
  <li><strong>الأجر:</strong> آخر أجر أساسي مضافًا إليه العلاوة الاجتماعية (المادة 47).</li>
</ul>

<h2>مثال محلول: كم المبلغ المستحق؟</h2>
<p>محاسبة غير بحرينية أجرها الأساسي 500 دينار وعلاوتها الاجتماعية 100 دينار، فيكون أجر نهاية الخدمة <strong>600 دينار</strong>. عملت 5 سنوات و6 أشهر.</p>
<ol>
  <li>السنوات الثلاث الأولى: 3 × 0.5 × 600 = <strong>900 دينار</strong>.</li>
  <li>السنتان والنصف المتبقية: 2.5 × 1 × 600 = <strong>1,500 دينار</strong>.</li>
  <li>المجموع وفق معادلة قانون العمل: <strong>2,400 دينار</strong>.</li>
</ol>
<p>ثم قسّم المبلغ حسب التاريخ. إذا التحقت في 1 سبتمبر 2021 وغادرت في 28 فبراير 2027، فإن خدمتها قبل 1 مارس 2024 (سنتان و6 أشهر) يدفعها صاحب العمل وفق قانون العمل، وخدمتها منذ 1 مارس 2024 تدفعها الهيئة من الاشتراكات الشهرية التي سددها صاحب العمل. تأكد من التقسيم الدقيق لكل عامل مع الهيئة قبل التسوية.</p>

<h2>كيف يعمل نظام الهيئة للخدمة منذ مارس 2024؟</h2>
<p>بموجب قرار الهيئة رقم 109 لسنة 2023، ومنذ 1 مارس 2024، يدفع صاحب العمل للهيئة <strong>4.2%</strong> من أجر العامل شهريًا في السنوات الثلاث الأولى من الخدمة و<strong>8.4%</strong> بعدها (8.4% مباشرة لمن لديه ثلاث سنوات خدمة أو أكثر قبل مارس 2024). وعند مغادرة العامل تصرف الهيئة المكافأة على أساس آخر أجر، وبحد أقصى يساوي الاشتراكات المدفوعة. ولأجر 600 دينار يكون ذلك 25.200 دينارًا شهريًا بنسبة 4.2% و50.400 دينارًا بنسبة 8.4%.</p>

<h2>ما الذي يدخل أيضًا في التسوية النهائية؟</h2>
<p>الراتب غير المدفوع حتى آخر يوم، ورصيد الإجازة السنوية غير المستخدم، وأي مبالغ أخرى في العقد. راجع <a href="/ar/insights/end-of-service-gratuity-bahrain/">دليل مكافأة نهاية الخدمة الكامل</a> لمزيد من الأمثلة والأخطاء الأكثر شيوعًا.</p>
${ctaAr('يحتفظ RAL HR بتاريخ التحاق كل عامل وسجل أجوره واشتراكاته في التأمين الاجتماعي في ملف واحد، فتُحسب مكافأة نهاية الخدمة وحصة صاحب العمل عن الفترة السابقة لمارس 2024 والتسوية النهائية من بيانات حقيقية لا من الذاكرة.')}
${relAr([['/insights/end-of-service-gratuity-bahrain/', 'مكافأة نهاية الخدمة في البحرين: طريقة الحساب'], [B + 'sio/', 'اشتراكات التأمين الاجتماعي 2026'], ['/insights/bahrain-annual-leave-public-holidays/', 'الإجازة السنوية والعطلات الرسمية في البحرين']])}`,
    faq: [
      { q: 'كم يومًا عن كل سنة في مكافأة نهاية الخدمة بالبحرين؟', a: 'أجر نصف شهر (نحو 15 يومًا) عن كل سنة من السنوات الثلاث الأولى، وأجر شهر عن كل سنة بعدها، وفق المادة 116 من القانون رقم 36 لسنة 2012.' },
      { q: 'هل توجد مدة خدمة دنيا لاستحقاق المكافأة؟', a: 'لا. لا تشترط المادة 116 حدًا أدنى للخدمة، وتُحسب كسور السنة بالتناسب.' },
      { q: 'هل يحصل الموظف البحريني على مكافأة نهاية الخدمة من صاحب العمل؟', a: 'تنطبق المادة 116 على العمال غير المشمولين بنظام التقاعد في قانون التأمين الاجتماعي. أما العامل البحريني فمشمول بالتقاعد الذي يُموَّل باشتراكات شهرية.' },
      { q: 'من يدفع مكافأة نهاية الخدمة للوافدين بعد مارس 2024؟', a: 'عن الخدمة منذ 1 مارس 2024 تدفعها الهيئة العامة للتأمين الاجتماعي من اشتراك صاحب العمل الشهري بنسبة 4.2% أو 8.4%. أما الخدمة قبل ذلك فيدفعها صاحب العمل وفق قانون العمل.' },
    ],
    sources: [SA.labour, SA.sioEos],
    reviewed: REV_AR,
  },
  {
    ...article,
    path: B + 'lmra-bahrainisation/',
    readMinutes: 5,
    tag: 'الامتثال',
    title: 'تصاريح هيئة تنظيم سوق العمل والبحرنة 2026: الرسوم ومتابعة النسبة',
    description:
      'الرسوم الرسمية لتصاريح العمل في 2026، وكيف تعمل البحرنة الموازية، وطريقة بسيطة لأصحاب العمل في البحرين لمتابعة نسبة البحرنة كل شهر.',
    eyebrow: 'الامتثال في الموارد البشرية · هيئة تنظيم سوق العمل',
    h1: 'تصاريح العمل والبحرنة: <span class="serif">الرسوم ومتابعة النسبة.</span>',
    lead: 'يحتاج كل عامل غير بحريني إلى تصريح عمل من هيئة تنظيم سوق العمل، ويعتمد عدد التصاريح المتاحة لك على نسبة البحرنة. إليك ما تنشره الهيئة وكيف تبقى متقدمًا عليه.',
    answer: '<p>يكلّف تصريح العمل الجديد 195 دينارًا لسنة واحدة أو 390 دينارًا لسنتين مع رسوم إدارية قدرها 5 دنانير، ويكلّف التجديد 105 دنانير سنويًا مع 90 دينارًا للرعاية الصحية. ولكل قطاع نسبة بحرنة مطلوبة، ويمكن لصاحب العمل الذي لم يبلغها التوظيف عبر البحرنة الموازية بدفع 250 دينارًا إضافية لسنة أو 500 دينار لسنتين عن كل تصريح. تابع نسبتك شهريًا عبر حاسبة الهيئة لقطاعك.</p>',
    body: `
<h2>كم تكلفة تصريح العمل في 2026؟</h2>
<ul>
  <li><strong>تصريح جديد:</strong> 195 دينارًا لسنة واحدة أو 390 دينارًا لسنتين، مع رسوم إدارية قدرها 5 دنانير.</li>
  <li><strong>التجديد:</strong> 105 دنانير سنويًا مع 90 دينارًا للرعاية الصحية.</li>
  <li><strong>الرسوم الشهرية:</strong> تذكر الإرشادات المنشورة رسومًا شهرية منذ 1 يناير 2026 بنحو 7.5 دنانير عن كل عامل للمنشآت التي لديها من 1 إلى 5 عمال، و12.5 دينارًا لمن لديها 6 عمال أو أكثر. تأكد من الرقم الحالي في موقع الهيئة قبل إعداد الميزانية.</li>
</ul>

<h2>ما البحرنة؟</h2>
<p>البحرنة هي نسبة الموظفين البحرينيين التي يجب على المنشأة الحفاظ عليها، وتُحدَّد حسب القطاع وحجم المنشأة. وتستخدمها الهيئة عند تحديد عدد تصاريح العمل المسموح بها. وتختلف النسب حسب النشاط، فاستخدم حاسبة الهيئة الخاصة بقطاعك بدل رقم عام.</p>

<h2>ما البحرنة الموازية؟</h2>
<p>إذا كانت نسبة البحرنة لديك أقل من المطلوب، يمكنك الحصول على تصريح بدفع رسوم إضافية عن كل تصريح: <strong>250 دينارًا</strong> لسنة واحدة أو <strong>500 دينار</strong> لسنتين، بحسب الهيئة.</p>

<h2>كيف تتابع البحرنة والتصاريح؟</h2>
<ol>
  <li>أعد حساب نسبة البحرنة كل شهر من قائمة الموظفين الفعلية، لا مرة في السنة.</li>
  <li>قبل توظيف عامل غير بحريني، تحقق من أثره على النسبة.</li>
  <li>احتفظ بنظرة على 90 يومًا مقبلة لانتهاء التصاريح والبطاقات السكانية وجوازات السفر حتى لا تُستعجل التجديدات.</li>
</ol>
<p>رحلة التصريح كاملة من الطلب حتى الإلغاء في <a href="/ar/insights/lmra-work-permit-lifecycle/">دليل دورة حياة تصريح العمل</a>، وروتين المستندات في <a href="/ar/insights/hr-document-expiry-tracking/">متابعة انتهاء مستندات الموظفين</a>.</p>
${ctaAr('يحسب RAL HR نسبة البحرنة من قائمة الموظفين الفعلية ويُصدر تقريرًا جاهزًا لهيئة تنظيم سوق العمل، ويذكّرك قبل انتهاء تصاريح العمل والبطاقات السكانية وجوازات السفر حتى تتم التجديدات في وقتها.')}
${relAr([['/insights/lmra-work-permit-lifecycle/', 'دورة حياة تصريح العمل'], ['/insights/hr-document-expiry-tracking/', 'متابعة انتهاء مستندات الموظفين'], [B + 'wps/', 'ملفات رواتب نظام حماية الأجور']])}`,
    faq: [
      { q: 'كم تكلفة تصريح العمل لمدة سنتين في البحرين؟', a: '390 دينارًا للتصريح الجديد لمدة سنتين، مع رسوم إدارية قدرها 5 دنانير، بحسب جدول رسوم الهيئة.' },
      { q: 'كم تكلفة تجديد تصريح العمل؟', a: '105 دنانير سنويًا مع 90 دينارًا للرعاية الصحية، بحسب الهيئة.' },
      { q: 'هل يمكنني التوظيف إذا كانت نسبة البحرنة أقل من المطلوب؟', a: 'نعم، عبر البحرنة الموازية: 250 دينارًا إضافية عن كل تصريح لسنة واحدة أو 500 دينار لسنتين.' },
    ],
    sources: [SA.fees, SA.fees2, SA.parallel, SA.lmra],
    reviewed: REV_AR,
  },
]

const card = (p, pre) => `  <li>
    <p class="tag">${pre ? 'الامتثال' : 'Compliance'} · ${p.updated}</p>
    <h2><a href="${pre}${p.path}">${p.title}</a></h2>
    <p>${p.description}</p>
  </li>`
export const complianceCardEn = card(complianceEn[0], '')
export const complianceCardAr = card(complianceAr[0], '/ar')
