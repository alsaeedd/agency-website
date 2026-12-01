// RAL HR page content: SIO employer ladder, pricing and FAQ (real product facts).

// Bahraini employer SIO ladder, 2024 to 2028.
export const EMPLOYER_LADDER = [
  { y: '2024', r: 16 },
  { y: '2025', r: 17 },
  { y: '2026', r: 18 },
  { y: '2027', r: 19 },
  { y: '2028', r: 20 },
]

export const PRICING = [
  {
    name: 'Starter',
    price: 1,
    blurb: 'The operational must-haves.',
    items: ['Ask RAL', 'Payroll + WPS file', 'SIO + end of service', 'Leave + attendance', 'Org chart + documents hub', 'Records + expiry alerts', 'Audit log', 'Enforced SSO'],
  },
  {
    name: 'Professional',
    price: 2,
    blurb: 'Starter, plus the HR department.',
    items: ['Hiring + onboarding', 'Reviews', 'E-signature', 'Benefits, rosters, travel'],
  },
  {
    name: 'Premium',
    price: 3,
    blurb: 'Professional, plus control at scale.',
    items: ['Analytics export', 'Compensation + pay equity', 'Contractors + HSE', 'Legal hold'],
  },
]

export const FAQ = [
  { q: 'Is the WPS file in the exact LMRA format?', a: 'Yes. RAL HR builds the 10-column LMRA salary file and checks every row before you download it. It never moves money itself: you upload the file to your bank as usual.' },
  { q: 'Does it handle SIO for Bahraini and expat staff?', a: 'Yes. Employee and employer shares for Bahraini and expat staff are worked out each month, with a monthly register. A rate that does not match the rules is refused.' },
  { q: 'Is it really in Arabic?', a: 'Every screen, payslip and report works in Arabic and English, with full right-to-left layout. Ask RAL understands Gulf Arabic, Egyptian Arabic, Arabizi and English.' },
  { q: 'Who can see our data?', a: 'Each company is kept separate, access follows roles, and every change lands in a full log. Backups run nightly. You choose RAL hosting or your own server.' },
  { q: 'We run everything in Excel today. How do we move?', a: 'Import your sheets with a dry run first, so you see exactly what will change. Imports can be undone.' },
  { q: 'Can staff check in from their phones?', a: 'Yes. Web and phone check-in are built in, with GPS and a site radius. The iOS & Android app also covers leave, payslips and approvals.' },
]
