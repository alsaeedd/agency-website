# v2 Brand + Content Brief (raltech.dev overhaul)

Written 2026-11-30 for v2 of the redesign. Sources: `ral-workspace/Hlaude/.agents/product-marketing-context.md`, `ral-workspace/social-media/linkedin/PLAYBOOK.md`, `ral-workspace/social-media/video-playbooks/ral_videos/brief/WORKSPACE_BRIEF.md`, `Brand/RAL/ral.docx`, repo `.impeccable.md`, prod (`origin/main`) vs UAT (`redesign-2027`).
Screenshots: `docs/redesign/v2/shots/` (prod-ral-hr, uat-ral-hr, prod-clients, uat-clients).

## 1. Voice rules

| Rule | Detail |
|---|---|
| Who we sound like | A sharp friend who happens to build software. Direct, confident, warm, no BS (product-marketing-context). |
| Person | First person "we", talk to "you" as a peer. Never "our valued clients", never passive voice. |
| Two audiences | Every line must work for a founder with a 1k BHD budget AND a procurement lead. Warmth first, depth optional. |
| Lean warm | When torn between "elite/futuristic" and "founder-led", pick founder-led (.impeccable.md). |
| Specific beats impressive | Real names, real sites, real numbers only. No invented stats, no fake quotes, no fake companies on screen. |
| Short sentences | One idea per sentence. Max ~16 words in body copy, max ~8 in headlines. |
| Show, don't tell | Link to the live thing instead of describing how good it is. |
| Candid about limits | RAL HR voice: "We would rather name the gap than let you discover it in month three." |
| Name | "RAL Technologies" or "RAL". Never "Revenue Automation Lab" (rebranded). |
| Punctuation | No em dashes, ever. Max 1 emoji, never in a headline (site: none). |
| Nothing free | "RAL does nothing for free." No "free consultation", no "free website". |

### Words

| Use | Ban |
|---|---|
| build, ship, launch, live, real | revolutionize, disrupt, next-generation, game-changer, cutting-edge |
| automate, connected, fast, reliable | elite, world-class, seamless, synergy, leverage, empower |
| Bahrain, built for Bahrain, local | cheap, basic, simple, offshore, template, cookie-cutter, discount |
| WPS, SIO, LMRA, end of service (RAL HR, exact terms) | enterprise (as a selling word), "excited to announce" |
| WhatsApp, a call, in writing, a fixed price | "usually the same day", "within a day", "probably online right now", "while you sleep" |
| we stay after launch | "Now booking Q1 2027" (fake scarcity), "Ship it" (dev jargon) |

### CTA phrasing

| Use | Avoid |
|---|---|
| Start a project | Ship it |
| Tell us what you're building | Get started today! |
| Message us on WhatsApp | Book a free consultation |
| Explore RAL HR / Try the live demo | See the magic |
| Visit the live site | Learn more |

### Good vs bad lines

| Bad (where it lives now) | Why | Good |
|---|---|---|
| "We reply on WhatsApp, usually the same day." (v1) | Owner banned; a promise, not value | "Tell us what you're working on. We'll pick it up on WhatsApp." |
| "Payroll done before your coffee is." (v1) | Cute, says nothing | "Your WPS file, checked row by row before you download it." |
| "The busywork runs itself while you sleep." (v1) | Cliche, AI-slop | "Orders go from WhatsApp into your system without anyone retyping them." |
| "Fresh karak, every day, in Manama." (v1 fake Karak House) | Invented business | A screenshot of a real client site, with its URL. |
| "Trusted by teams across Bahrain." (v1) | Generic, could be anyone | "Teams that ship." (prod) |
| "Elite software & AI that scales your revenue." (old hero) | Elite + hype | "You have the idea. We build the rest." |
| "We build your solution as if we literally owned it." (old) | Keep: warm, ownership | (keep the spirit) |

## 2. Real assets inventory

### RAL logos

| Path | What | Size |
|---|---|---|
| `Desktop/RAL/Brand/RAL/Logo with no Background (2).png` | RAL wordmark, transparent | 1080x1080 |
| `Desktop/RAL/Brand/RAL/LOGO.png` | RAL logo (same bytes size as workspace `logo_secondary.png`) | 1000x1000 |
| `Desktop/RAL/Brand/RAL/LOGO Background.png` | Logo on background | 1000x1000 |
| `Desktop/RAL/Brand/RAL/Logo.jpeg` / `Logo 2.jpeg` / `Logo 3.jpg` | JPEG variants | 1338x1338 / ~750 / small |
| `ral-workspace/assets/branding/logo_main.png` | White flowing "RAL" wordmark, transparent (per WORKSPACE_BRIEF) | 1000x1000 |
| `ral-workspace/assets/branding/ral_logo_inkbbox.png` | Same wordmark cropped tight | 924x354 |
| `ral-workspace/assets/branding/logo.png` | OLD Revenue Automation Lab flask lockup. Do not use | small |
| `agency-website/public/assets/opt/logo-main-160.webp`, `Brand/RAL/Favicon2/*` | In-site logo + current favicons (512, 192, apple-touch) | 160w / 512 |

### Live projects (curl 200 on 2026-11-30)

| Project | Live URL | On our site | Assets in repo (`public/assets/`) |
|---|---|---|---|
| Palm & Plate | https://www.palmandplate.com | prod logo, v1 Work card | `work/palmnplate` 1440x900 + 800 (avif/webp), `palmnplate.png` 5823x4500, `palmnplate-red.png` |
| Knights Gate Advisers | https://www.kgadvisers.com | prod logo, v1 Work card | `work/knightsgate` 1440x900, `knightsgate-mark.png` 467x534, `knightsgate.png` (1.2 MB) |
| Letterlock (our game) | https://letterlock.raltech.dev, case study https://raltech.dev/work/letterlock/ | v1 Work card | `work/letterlock` 1440x900, `src/assets/letterlock-mark.svg` |
| CustomPC Bahrain | https://www.custompcbh.com | prod + v1 logo | `custompc.png` 500x500 |
| Kaak Bsemsom | https://www.kaakbsemsom.com | prod + v1 logo | `kaakbsemsom.png` 532x469, `kaakbsemsom-green.jpeg` |
| Yellow Sports | https://www.yellowsportsbh.com | prod + v1 logo | `yellowsports.jpeg` 1290x1089 |
| Last 1 | https://lastoneco.com | prod + v1 logo | `lastone.png` 309x360 |
| EarningSync | https://earningsync.com | prod + v1 logo | `earningsync.png` 1301x1228 |
| Shfeek (teleconsultation) | https://shfeek.raltech.dev (page title "teleconsultation_app") | logo only | `shfeek.png` 548x265 |
| Do Feng Shui by Deenaa | https://doofengshuibydeenaa.com | not shown | none (repo `doofengshuibydeenaa`) |
| Al Jawhara (Aljohara) | https://jawhara.raltech.dev | not shown | none; on our subdomain, confirm it is public |
| MakeMine | https://makemine.raltech.dev | not shown | none; on our subdomain, confirm it is public |
| RAL HR (our product) | https://raltech.dev/ral-hr/, live app https://hr.raltech.dev | prod + v1 | `ral-hr/ralhr-tour-poster.webp` 720x1280 (+ `-ar.jpg`), `ralhr-tour.mp4` (5.8 MB), `og/ral-hr.png` 1200x630 |

Logo-only clients (no live site found, keep in the logo row only): Baby Details (`babydetails.png` 150x150, low-res), Jerar (`Screenshot_2024-...png` 660x377, needs a rename), Golden Touch (`goldentouch.png` 150x150, low-res). Excluded (no public URL found): etoile (only `etoile-demo`), golden-touch site, relaxing-spa, cervion, RAL-School.

Gap: only 3 projects have site screenshots. Capture 1440x900 shots (same pipeline as R4) for CustomPC, Kaak Bsemsom, Yellow Sports, EarningSync, Last 1 so v2 can show real work instead of mock UI.

### RAL HR real UI

| Item | Status |
|---|---|
| Real app screenshots | None exist in agency-website or `ral-hr-frontend` (only `src/assets/branding/brand-colours.png`). |
| What prod shows | A coded mock (`src/components/ralhr/Payday.tsx` + `data.ts`): demo company "Bahrain Horizon Facilities W.L.L., 98 people", fake CPRs/IBANs, captioned "A sample payday with demo company data." |
| Fastest real source | The real product, live at https://hr.raltech.dev (seeded demo tenant). Screenshot payroll run, WPS file check, payslip, leave, Ask RAL, EN + AR, 1440x900 at 2x, in the saved Playwright profile. |
| Local option | `ralhr` repo: `docker compose -f infra/compose.yml up -d db`, then `apps/api` with Temurin 21: `./gradlew bootRun` with `SEED=true`; run `apps/web` against it. |
| Rule | Show the real UI, never caption it "demo data". If seeded names read fake, ask the owner for a believable anonymised seed before shooting. |

## 3. Regressions: prod vs UAT (v1)

| # | Area | UAT v1 (file:line) | How prod did it (origin/main) |
|---|---|---|---|
| R1 | Clients look | `src/components/home/home.css:342-353`: logos boxed in 148x92 bordered tiles on lavender/surface plates, reads like a template logo wall | `src/components/Clients.css:133-161`: 150px square free-floating full-colour logos, no plates, 0.82 opacity rising to 1 on hover |
| R2 | Clients motion | `home.css:360-373`: one row, marquee only on perf tier 2/3, otherwise a static wrapped grid | `Clients.tsx:28-36` + `Clients.css:100-104`: two rows moving in opposite directions (38s / 42s) |
| R3 | Clients sources | `copy.ts:108-120`: `/assets/opt/*.webp` capped at 320px (Golden Touch, Baby Details 150px) | `Clients.tsx:14-26`: original PNGs (Palm & Plate 5823x4500, EarningSync 1301x1228) |
| R4 | Clients copy | `copy.ts:152-153`: "Clients / Trusted by teams across Bahrain.", no intro; section 768px to 505px tall | `Clients.tsx:96-108`: "Trusted by / Teams that *ship.*" + "From bootstrapped founders to banks, the same care, every brief, every brand." |
| R5 | Clients links | `Sections.tsx:265-273`: links exist but no visible cue | `Clients.tsx:38-50`: arrow cue + "Visit X" label on linked logos |
| R6 | RAL HR visual | `Sections.tsx:163,193`: portrait phone poster `ralhr-tour-poster.webp` showing a "Still chasing HR?" problem collage, not the product | `RalHrHome.tsx:115-128`: full-width desktop app window (payroll table, net-pay card, WPS row check, Draft to WPS file pipeline, click for payslip, EN/AR toggle) |
| R7 | RAL HR fake badge | `Sections.tsx:195-198`: "Paid. WPS file ready." badge floated on the poster | none |
| R8 | RAL HR hierarchy | `Sections.tsx:176-178`: no "RAL HR" wordmark, half-width copy; section 1598px to 805px | `RalHrHome.tsx:92-97`: giant "RAL HR" wordmark over "HR and payroll, *built for Bahrain.*" |
| R9 | RAL HR proof | `copy.ts:146`: 3 plain bullets | `RalHrHome.tsx:14-19,103-113`: 4 figure-led facts (10/10 WPS columns, 2 SIO shares, 2024 end of service, AR/EN) |
| R10 | RAL HR offer | `copy.ts:147-148`, `Sections.tsx:184-188`: small price line, one CTA | `RalHrHome.tsx:130-145`: big "From BD 1 per employee a month" + "Explore RAL HR" + "Try the live demo" |
| R11 | Contact promise | `PromptToProduct.tsx:40,65`: "We reply on WhatsApp, usually the same day." | no reply-time promise in CTA |
| R12 | Hero CTA | `PromptToProduct.tsx:41`: "Ship it" | `CTA.tsx:16`: "Tell us about it" |

Inherited from prod (fix in v2, not a regression): "Now booking" + auto-rolling quarter (`copy.ts:122-129,154`, prod `CTA.tsx:16`), "probably online right now" (`copy.ts:157,186`, prod `CTA.tsx:16`), "We reply within a day" (`Contact.tsx:16`), "to banks" in the clients intro (confirm a bank client exists, else drop).

### Fake / demo data in v1 (all to go)

| File:line | Fake thing |
|---|---|
| `src/components/p2p/PromptToProduct.tsx:19,44` | Prompt "build me a business" |
| `PromptToProduct.tsx:34,53` | Invented brand "Karak House / بيت الكرك", "Chai worth the drive.", "Fresh karak, every day, in Manama." |
| `PromptToProduct.tsx:35,54` | Mock app "Morning, Sara", "Karak, less sugar", "7 of 10 cups" |
| `PromptToProduct.tsx:36,55` | Mock flow "New lead on WhatsApp / AI qualifies it / Booked in your CRM / Invoice sent" |
| `PromptToProduct.tsx:37-38,56-57` | Mock payroll "November", people "Fatima A., Yusuf K., Maryam S., Ali H." |
| `PromptToProduct.tsx:70,299,309` | Invented amounts "BHD 1,250.000 ... Total BHD 4,500.750" |
| `PromptToProduct.tsx:28-29` | Captions "Payroll done before your coffee is.", "runs itself while you sleep" |
| `src/components/home/Sections.tsx:195-198` | "Paid. WPS file ready." badge on a poster |
| `src/components/home/copy.ts:36` | "a business members across Bahrain use every week" (unverified usage claim) |
| `copy.ts:71` | "40,000+ questions" (verify against Letterlock before reuse) |
| `copy.ts:122-129` | "Now booking Q1 2027" auto-generated availability |
| `src/components/ralhr/data.ts:1-12` (prod + v1, home and /ral-hr/) | Demo company "Bahrain Horizon Facilities W.L.L., 98 people", fake CPRs/IBANs, BD 111,295 |

## 4. v2 copy deck (EN + AR)

### Hero

| Slot | EN | AR |
|---|---|---|
| H1 | You have the idea. We build the rest. | الفكرة عندك، والباقي علينا. |
| Sub | Websites, apps, AI automation and our own payroll system, RAL HR. One team in Bahrain that scopes it, builds it and stays after launch. | مواقع وتطبيقات وأتمتة بالذكاء الاصطناعي، ونظام الرواتب الخاص بنا RAL HR. فريق واحد في البحرين يحدد النطاق ويبني ويبقى معك بعد الإطلاق. |
| CTA 1 / 2 | Start a project / See our work | ابدأ مشروعك / شاهد أعمالنا |

### Scroll journey overlays (idea, websites, apps, AI + automation, RAL HR, launch)

| # | Stage | EN | AR |
|---|---|---|---|
| 1 | Idea | Every project starts as one message. | كل مشروع يبدأ برسالة واحدة. |
| 2 | Scope | We ask the hard questions, then send a plan, a price and a date. In writing. | نطرح الأسئلة الصعبة، ثم نرسل خطة وسعرًا وموعدًا. مكتوبة. |
| 3 | Websites | A website that loads fast, speaks Arabic and English, and brings in enquiries. | موقع سريع، بالعربية والإنجليزية، يجلب لك الاستفسارات. |
| 4 | Apps | An app your customers actually keep on their phone. | تطبيق يبقى فعلًا على هواتف عملائك. |
| 5 | AI + automation | Orders, invoices and follow-ups move on their own. Nobody retypes anything. | الطلبات والفواتير والمتابعات تتحرك وحدها. لا أحد يعيد إدخال شيء. |
| 6 | RAL HR | Payroll that checks your WPS file before the bank does. | رواتب تدقق ملف WPS قبل أن يصل إلى البنك. |
| 7 | Launch | Launch day. Then we stay for the fixes, the changes and the next idea. | يوم الإطلاق. ثم نبقى معك للإصلاحات والتعديلات والفكرة التالية. |
| 8 | Hand-off | So, what are we building? | إذن، ماذا سنبني؟ |

Visual rule for the journey: every stage shows a real artifact (a real client site screenshot, a real RAL HR screen), never an invented brand.

### Sections

| Section | Eyebrow | Header | Body (1-2 lines) |
|---|---|---|---|
| Work EN | Our work | Live sites, real clients. | Everything here is running right now. Click through and use it. |
| Work AR | أعمالنا | مواقع تعمل، وعملاء حقيقيون. | كل ما تراه هنا يعمل الآن. ادخل وجرّبه بنفسك. |
| Services EN | What we build | Four things, one team. | Websites, apps, AI automation and custom software. The people you talk to are the people who build it. |
| Services AR | ما نبنيه | أربعة أشياء، وفريق واحد. | مواقع وتطبيقات وأتمتة بالذكاء الاصطناعي وبرمجيات مخصصة. من تتحدث معهم هم من يبنون مشروعك. |
| RAL HR EN | Our own product | RAL HR. HR and payroll, *built for Bahrain.* | We build software for clients. RAL HR is our own: payroll for Bahrain companies still working in Excel and fixing rejected WPS files by hand. |
| RAL HR AR | منتجنا الخاص | RAL HR. الموارد البشرية والرواتب، *مصممة للبحرين.* | نبني البرمجيات لعملائنا، أما RAL HR فهو منتجنا نحن: رواتب للشركات البحرينية التي ما زالت تعمل على إكسل وتصلح ملفات WPS المرفوضة يدويًا. |
| How we work EN | How we work | Four steps, in writing. | A call, a written plan with a fixed price, weekly progress on a real link, then launch. We stay after it. |
| How we work AR | طريقة عملنا | أربع خطوات، مكتوبة. | مكالمة، ثم خطة مكتوبة بسعر ثابت، وتقدم أسبوعي على رابط حقيقي، ثم الإطلاق. ونبقى معك بعده. |
| Clients EN | Trusted by | Teams that *ship.* | From first-time founders to established firms, the same care on every brief. |
| Clients AR | وثقوا بنا | فرقٌ *تُنجز.* | من المؤسسين في مشروعهم الأول إلى الشركات الراسخة، العناية نفسها في كل مشروع. |
| Contact EN | Start a project | So, what are we building? | Tell us what you're working on. A few lines is enough, and we'll pick it up on WhatsApp. |
| Contact AR | ابدأ مشروعك | إذن، ماذا سنبني؟ | أخبرنا بما تعمل عليه. بضعة أسطر تكفي، ونكمل الحديث على واتساب. |

### Section detail lines

| Item | EN | AR |
|---|---|---|
| Svc: Websites | Bilingual sites that load fast and turn visitors into enquiries. | مواقع بلغتين، سريعة، تحوّل الزوار إلى استفسارات. |
| Svc: Apps | iOS and Android apps for booking, ordering and loyalty. | تطبيقات iOS وأندرويد للحجز والطلبات وبرامج الولاء. |
| Svc: AI + automation | WhatsApp, your CRM and your invoices, connected so nobody copies data by hand. | واتساب ونظام العملاء والفواتير، مترابطة حتى لا ينسخ أحد البيانات يدويًا. |
| Svc: Custom software | Portals, dashboards and internal tools that replace the spreadsheet. | بوابات ولوحات تحكم وأدوات داخلية تحل محل جداول إكسل. |
| HR fact 1 | 10/10 WPS columns checked. Every row of your LMRA salary file, before you download it. | 10/10 أعمدة WPS مدققة. كل صف في ملف رواتب LMRA، قبل أن تنزّله. |
| HR fact 2 | 2 SIO shares per person. Employee and employer, Bahraini and expat, every month. | حصتا SIO لكل موظف. حصة الموظف وصاحب العمل، للبحرينيين والوافدين، كل شهر. |
| HR fact 3 | End of service, worked out. Old labour law and the 2024 SIO scheme. | مكافأة نهاية الخدمة، محسوبة. قانون العمل القديم ونظام SIO لعام 2024. |
| HR fact 4 | Arabic and English on every screen. Web, iOS and Android. | العربية والإنجليزية على كل شاشة. الويب وiOS وأندرويد. |
| HR price | From BD 1 per employee a month. | ابتداءً من 1 د.ب لكل موظف شهريًا. |
| HR CTAs | Explore RAL HR / Try the live demo | اكتشف RAL HR / جرّب العرض المباشر |
| HR candid line | Tell us how you run payroll today. If RAL HR isn't the right fit yet, we'll say so. | أخبرنا كيف تدير الرواتب اليوم. وإن لم يكن RAL HR مناسبًا لك بعد، سنقولها بصراحة. |
| Process 1 | We talk. A call or a WhatsApp chat. We tell you straight if we're the right fit. | نتحدث. مكالمة أو محادثة واتساب، ونخبرك بصراحة إن كنا الخيار المناسب. |
| Process 2 | We scope it. A plan, a fixed price and a date, in writing before any work starts. | نحدد النطاق. خطة وسعر ثابت وموعد، مكتوبة قبل أن يبدأ أي عمل. |
| Process 3 | We build it. You see progress every week on a real link, not a slide deck. | نبني. ترى التقدم كل أسبوع على رابط حقيقي، لا في عرض تقديمي. |
| Process 4 | We launch and stay. Fixes, changes and the next idea. | نطلق ونبقى معك. للإصلاحات والتعديلات والفكرة التالية. |
| Work card CTA | Visit the live site / Read the case study | زيارة الموقع / اقرأ دراسة الحالة |
| Contact CTAs | Message us on WhatsApp / Email info@raltech.dev | راسلنا على واتساب / راسلنا على info@raltech.dev |
| Contact form done | Your message is ready in WhatsApp. Press send and we'll take it from there. | رسالتك جاهزة في واتساب. اضغط إرسال ونكمل من هناك. |

## 5. Open questions for the owner

| # | Question |
|---|---|
| 1 | Can Do Feng Shui, Al Jawhara, MakeMine and Shfeek be shown as public work? |
| 2 | Is there a bank among past clients (prod says "to banks")? If not, keep the v2 line above. |
| 3 | RAL HR screenshots: shoot hr.raltech.dev as is, or reseed a more believable company first? |
| 4 | Letterlock "40,000+ questions" and Palm & Plate "members use every week": confirm before reuse. |
