# RAL 2027 Redesign: Concepts

Stage 1 input. Replaces section 4 ("The RAL Core") of `RESEARCH.md`, which the owner rejected. Keeps RESEARCH.md's tech rules: OGL, native scroll + Lenis, HTML text, T0 to T3 device tiers, FPS sampler, perf budgets.

## 1. Best of the best (verified 2026-11-30)

Measured with Playwright (desktop Chrome, 1280x720, 6 s after load, then resized to 390 px). Rows marked "read" come from the Awwwards SOTM list + write-ups, not a visit.

| Site (award) | Signature "wow" move | How it is built | Mobile / slow devices |
|---|---|---|---|
| igloo.inc (SOTY + Dev SOTY 2024) | Camera flies through one icy world; each ice cube is a company | three r165, 15 MB KTX2/Draco, all text in WebGL | See RESEARCH.md. Zero HTML text, virtual scroll |
| Lando Norris, OFF+BRAND (SOTY 2025) | A real portrait + 3D helmet layer, bold type, Rive motion, a site with a personality | Webflow + three r174 + GSAP 3.13 + Lenis. 21 canvases (WebGL + Rive) | Measured: 3.3k chars of real HTML text, same canvases on 390 px, scroll p95 21 ms on a fast desktop. Third party reports mobile Lighthouse 39 |
| Messenger, Abeto (Dev SOTY 2025) | A tiny walkable 3D planet you deliver letters on | three r180, 5.7 MB (564 KB gz JS, 492 KB models) | Measured: 0 chars of HTML text, page is one 900 px screen. A game, not a site |
| Oryzo AI, Lusion (SOTM Apr 2026) | A cork coaster launched like a flagship phone; camera dives through Z depth on scroll | three r178 "modified by Lusion", no GSAP | Measured: 15 MB, 7.5 MB images, screen still black at 6 s, 56k px tall page, p95 28 ms. Pure flex, slow on 4G |
| Shopify Editions (Renaissance Edition, SOTM Feb 2026) | Particle-dispersing type, depth-layered panels, chaptered scroll | three r181, 1 WebGL canvas, 2 MB total | Measured: one canvas kept on mobile, 679 chars (313 on mobile) of HTML text. Lightest of the four |
| Cartier Watches & Wonders, Immersive Garden (SOTM Aug 2025) | Six 3D alcoves, one per watch, entered by scrolling; hidden gestures; Web Audio | Vanilla three + GLSL + GSAP + Lenis | Read only. Luxury pace: one object per screen, very little text |
| Bruno Simon portfolio (SOTM Jan 2026) | You drive a toy car around a 3D world to find the content | three + physics | Read only. Playful, but content is hidden behind play |
| Hubtown, Unseen Studio (read) | Glowing monolith over a mirror landscape; the cursor reveals detail | three + GSAP | Read only. Cursor reveal has no clear touch fallback |
| Apple product pages (pattern, not revisited) | One product turns and opens as you scroll | Canvas image-sequence scrub + video, HTML copy everywhere | Known: heavy on retina phones, but text is always readable |

FWA "of the year" could not be verified by search, so it is left out rather than guessed.

### What the winners share, and where RAL wins

| Pattern in winners | RAL's version |
|---|---|
| One physical metaphor the whole site lives inside (ice world, planet, Z-dive) | One metaphor only Bahrain owns (section 2) |
| One "breakthrough" moment people film and share | 2 or 3 designed screenshot moments per concept |
| Heavy: 2 to 15 MB, black screens on load, little HTML text | Under 600 KB, real HTML, poster first, works at 4x CPU throttle |
| Mobile is an afterthought (Lighthouse 39, black at 6 s) | Mobile-first tiers from RESEARCH.md; T0 still tells the full story |

## 2. Three concepts

### Concept A: "The Dive" (pearl-diving heritage)

**Pitch.** For 4,000 years Bahrain's wealth came from divers who went down on one breath and came up with pearls (the Pearling Path in Muharraq is UNESCO listed). The site is that dive. Scrolling down is literally going down: from a violet dusk surface, through light shafts and caustics, past skills at each depth, to the pearl bed where the work lives, then back up to the surface where you talk to us. Scroll direction = depth, so the story needs no explaining. The pearl, with its thin-film shimmer, is RAL's craft: patient, precious, made in Bahrain. Brand fit is natural: the water is the existing violet (`#0c0715` deep, lavender caustics), and mint `#4af5c0` becomes bioluminescence, still only for "live" things.

| # | Section | Depth gauge (HTML) | Scene | DOM content |
|---|---|---|---|---|
| 1 | Hero | 0 m | Dusk sky above, calm violet water below a waterline at 60% height; a rope drops into the water | Headline above the line, e.g. "Bahrain has always dived for what is precious." Sub + WhatsApp CTA |
| 2 | Skills 1 Strategy | 4 m | Break through the waterline; light shafts swing | "We read the water first." 2 lines |
| 3 | Skills 2 Design | 8 m | Caustics play across a sand ripple floor far below | Real UI card (HTML) |
| 4 | Skills 3 Build | 12 m | Water darkens, marine snow drifts up | Stack strip |
| 5 | Skills 4 Automate | 16 m | First mint bioluminescent streams loop by on their own | "A lead lands, CRM updated, reply sent: 4 s" counter |
| 6 | Work | 18 m (the pearl bed) | Seabed; one oyster per project; the found pearl glows | Project cards (existing data); a card opens like a shell (clip-path + View Transition) |
| 7 | Services | rising, 14 m | Bubbles rise; the light comes back | Plain service list with BHD "from" prices |
| 8 | RAL HR | 8 m | Water warms toward mint | Product card + payday screenshot + CTA to RAL HR page |
| 9 | Process | 4 m to 1 m | Bright shafts, surface shimmer above | 4 steps with times |
| 10 | Contact | 0 m | Break the surface into sunrise; the pearl sits in the light | Founder note + WhatsApp form; gauge turns into the mint "online now" pulse |

| Signature moment | Why people screenshot it |
|---|---|
| Breaking the waterline (hero to skills) | The meniscus sweeps up the screen; for one beat the sky is above and the refracted world below |
| The pearl at the bed | A living iridescent pearl that turns with the cursor (gyro on phones, T3); its film colours shift violet to mint as you move |
| Resurfacing at contact | Light floods back, gauge counts up to 0 m and becomes "Online now". The page ends in warmth, not a footer |

| Tech part | Choice |
|---|---|
| Engine | OGL (as RESEARCH.md), one fixed canvas behind HTML, one `uDepth` uniform from ScrollTrigger scrub (no pin) |
| Water | One full-screen fragment shader: depth gradient + analytic light shafts + procedural caustics. Rendered at half resolution and CSS-upscaled (water is low frequency, so nobody sees it) |
| Pearl | OGL `Sphere` (32x32) + thin-film interference fragment shader (about 30 lines) + fake env from 2 gradients. Own small viewport via scissor, full DPR |
| Waterline | Same shader, a noisy horizontal line with refraction offset; T3 adds a tiny screen-space wobble |
| Marine snow / bubbles | One `gl.POINTS` draw, 800 to 3k points |
| Oyster | No 3D. SVG shell halves + CSS clip-path around the HTML card. Blender not needed |
| Assets | 0 models, 0 decoders. Optional 256 px tileable caustic texture (about 20 KB) if procedural caustics cost too much on T1 |
| Scene chunk | About 25 KB gz (OGL core + 2 programs) |

| Tier (RESEARCH.md) | What renders | Est. GPU cost |
|---|---|---|
| T0 Static | CSS gradient that darkens via `animation-timeline: scroll()`, 3 AVIF posters (surface, pearl, sunrise), HTML gauge still counts | 0 |
| T1 Lite | Water at 0.5x res, 30 fps, 1 caustic octave, static shafts, no snow; pearl as AVIF with CSS hue drift | Under 2 ms |
| T2 Standard | Water 0.5x res 60 fps, 2 octaves, moving shafts, 1.5k snow, shader pearl, cursor tilt | 3 to 4 ms |
| T3 High | T2 + waterline refraction, 3k snow, gyro pearl, faint chroma on the meniscus | 5 to 6 ms |

### Concept B: "Manama Time" (24 hours of a Bahrain business)

**Pitch.** The page opens at the visitor's real hour in Bahrain: dawn, noon or night. Scrolling moves the clock through one working day over a layered Manama skyline (Bahrain Bay, the WTC turbines). Every hour shows a RAL system doing a job: 7:00 a WhatsApp lead is answered, 11:00 a store takes an order, 13:00 payroll runs (RAL HR), 21:00 the dashboard closes the day. Very warm, founder-led and readable; it sells outcomes, not effects.

| # | Section | Hour | Scene | DOM |
|---|---|---|---|---|
| 1 | Hero | Your real hour | Sky shader at that hour, skyline silhouettes | "It is 9:40 in Manama. Here is what we automate before lunch." |
| 2 to 5 | Skills | 7:00, 9:00, 11:00, 15:00 | Sun moves, windows light up one by one as each automation fires | One job per hour, live-feeling counter |
| 6 | Work | 17:00 golden hour | Long shadows, projects as lit windows | Project cards |
| 7 | Services | 19:00 | Dusk | List |
| 8 | RAL HR | 20:00, salaries land | Whole skyline lights at once | Product card |
| 9 | Process | 21:00 | Night, stars | 4 steps |
| 10 | Contact | 23:59 to 0:00 | Clock rolls into tomorrow | "We start tomorrow morning." |

| Signature moments | Tech | Cost by tier |
|---|---|---|
| Opens at your real Bahrain hour; the turbines spin; "payday" lights the whole city | Sky = 1 full-screen gradient shader (sun, stars). Skyline = 3 SVG/AVIF parallax layers. Windows = 1 POINTS draw (2k) | T0: CSS sky + SVG. T1: under 1 ms. T2/T3: 1 to 2 ms |

Honest view: cheapest and most readable, but it is an illustration, not a jaw-drop. Screenshots look like a nice explainer.

### Concept C: "Mashrabiya" (light through the lattice)

**Pitch.** Your cursor is the sun. Behind the page stands a carved mashrabiya screen; light through it throws Bahraini geometric shadows across the page. As you scroll, the lattice pieces slide and rebuild into what we make: a website grid, a phone screen, an automation flowchart, a payroll table. Heritage craft becomes digital craft.

| # | Section | Scene | DOM |
|---|---|---|---|
| 1 | Hero | Full lattice, light follows cursor | Headline in clear space |
| 2 to 5 | Skills | Lattice reorganises into grid, app, flow, table | One idea per screen |
| 6 to 10 | Work to Contact | Lattice dims to an ambient side panel; shadows only on backgrounds | Normal sections |

| Signature moments | Tech | Cost by tier |
|---|---|---|
| Moving the sun across the page; lattice snapping into a phone UI | Lattice = instanced quads (3k) with an SDF pattern texture; light = one projected-shadow pass | T0: static SVG pattern. T1: no shadow pass. T2: 3 to 4 ms. T3: 6 ms with soft shadows |

Honest view: beautiful, but "pieces rebuild into each skill" is the same morph structure the owner just rejected. Shadows crossing text fight readability, and mashrabiya motifs are already common in Gulf real estate and hotel sites, so it is less ownable than it looks.

### Readability safeguards (all three)

| Rule | How |
|---|---|
| Real HTML text | Every word in the DOM, prerendered for SEO/GEO. Canvas is decoration |
| One idea per screen | Eyebrow + headline + max 2 lines + 1 proof element |
| Text never on the effect | A: text sits in calm water, caustics peak away from copy, `uDim` drops 30% under text. B: copy in the sky's flat band. C: shadows masked out of text boxes |
| Contrast gets better as you go | A: deeper water is darker, so contrast rises with depth |
| Gauge / clock is HTML | Depth meter (A) and clock (B) are real text, so the story survives T0 and screen readers |
| No scroll hijack, no pin | Native scroll + Lenis; each stage is a normal section |

## 3. Scorecard and winner

| Criterion (1 to 5) | A The Dive | B Manama Time | C Mashrabiya |
|---|---|---|---|
| Wow / screenshot value | 5 | 3 | 4 |
| Only RAL can own it | 5 (Bahrain pearling, UNESCO) | 4 | 3 |
| Different from the rejected concept | 5 | 5 | 2 |
| Readability | 5 (scroll = depth, no explaining) | 5 | 3 |
| Weak-device cost | 4 | 5 | 3 |
| Brand fit (violet, warm) | 5 | 4 | 4 |
| **Total** | **29** | **26** | **19** |

**Winner: A, "The Dive".**
1. Scroll down = dive down is a metaphor nobody has to learn, and only Bahrain can tell it with authority.
2. It gives three real "film this" moments (waterline, pearl, resurfacing) for about 25 KB of scene code and zero models.
3. It stays violet and warm, keeps text in calm water, and degrades to a CSS gradient that still tells the full story.

Steal from B: the hero line can carry the visitor's real Bahrain time ("19:40 in Manama, the water is calm").

## 4. RAL HR page simplification

Files: `src/ralhr/main.tsx` (route, also serves `/ral-hr/inquire/`), `src/components/ralhr/` (19 files, about 5.1k lines; biggest: `RalHrPage.tsx` 443 + css 621, `screens.tsx` 615, `Demo.tsx` 387 + css 482, `Inquire.tsx` 352, `Month.tsx` 263, `Payday.tsx` 215).

### Today: 8 sections + a sticky section index

| # | id | Component | Approx lines | What it is |
|---|---|---|---|---|
| 1 | `payday` | Hero + `Payday` + proof strip | 20 + 215 | Interactive payday run, 4 proof stats |
| 2 | `month` | `Month` | 230 | 6 chapters: onboard, leave, Ask RAL, WPS file, end of service, calendar |
| 3 | `demo` | `DemoSlot` / `Demo` (lazy) | 15 + 387 | Full in-browser app, web/tablet/phone |
| 4 | `rules` | `Rules` | 25 | Bahrain payroll numbers |
| 5 | `app` | `VideoTour` + 3 notes | 60 | iOS and Android app |
| 6 | `pricing` | `Pricing` + `ModulePicker` + `Odometer` | 107 + 95 | Plans, modules, team slider, live price |
| 7 | `questions` | `Faq` | 20 | FAQ |
| 8 | `talk` | `Closing` | 80 | WhatsApp message composer |

### Every CTA that must survive

| CTA | Where now | Target |
|---|---|---|
| Book a demo | Hero | `#talk` |
| See pricing | Hero | `#pricing` |
| Book on WhatsApp (plan, team, modules prefilled) | Pricing | `wa.me/97338218181` |
| Guided two minute form | Pricing note + Closing | `/ral-hr/inquire/` (with module query) |
| Book a demo, composed message + topic chips (`pingInterest('book')`) | Closing | WhatsApp |
| Change plan | Closing summary | `#pricing` |
| Email | Closing | `mailto:info@raltech.dev` (prefilled) |
| Try the full demo (acts as the free trial, nothing to install) | Demo section | in-page app |
| Inquire page WhatsApp + email | `/ral-hr/inquire/` | unchanged |

Note: there is no separate "free trial" signup anywhere in the code; the in-browser demo is the trial. If a real trial exists, it gets one CTA in sections 1 and 6 below.

### Proposed: 6 sections

| # | Section | Merges | Keeps CTAs | Premium touch (shared with The Dive) |
|---|---|---|---|---|
| 1 | Payday, sorted before lunch | Hero + Payday + proof strip | Book a demo, See pricing | Calm "surface" light: caustic glow under the Payday card (T2+), CSS gradient on T0 |
| 2 | One month, three moments | Month (6 chapters to 3: starts, payday + WPS file, leaves + end of service) + Rules as inline chips (SIO 8/1/3%, 10/10 WPS columns) | none | One chapter per screen, GSAP `once` reveals, no scrub |
| 3 | Try the whole app | Demo + App (phone tab of the demo replaces VideoTour; 3 app notes become captions) | Try the full demo | Device switcher as the hero of the section |
| 4 | One price per person | Pricing; module picker behind "Customise" | Book on WhatsApp, guided form | Odometer stays; mint only on the live total |
| 5 | Questions | FAQ trimmed to the top 6 | none | Plain, fast accordion |
| 6 | See your own payday | Closing composer | Book a demo (WhatsApp), Change, Email, Two minute form | Same sunrise "resurface" glow as the home contact section |

Section index shrinks from 8 to 6 dots. Lines removed: about 300 (Month chapters, Rules, VideoTour). Arabic (`i18n-ar.ts`) strings for removed parts are dropped, none added except "Customise".

## 5. Sources

| Source | Used for |
|---|---|
| [Awwwards Sites of the Month](https://www.awwwards.com/websites/sites_of_the_month/) | SOTM list Jan 2025 to Oct 2026 |
| [Awwwards annual winners](https://www.awwwards.com/annual-awards/winners) | SOTY 2025 Lando Norris, Dev SOTY Messenger |
| [Awwwards on X, Dev SOTY](https://x.com/awwwards/status/2030313181676011715) | Messenger by Abeto |
| [OFF+BRAND Lando Norris case](https://www.itsoffbrand.com/our-work/lando-norris) | Webflow + WebGL build |
| [dappasol 3D website examples](https://dappasol.com/guides/3d-website-examples/) | Lando mobile Lighthouse 39 (third party, unverified) |
| [Utsubo: best three.js sites 2026](https://www.utsubo.com/blog/best-threejs-websites-2026) | Oryzo, Shopify Editions, Hubtown, Cartier techniques |
| Playwright visits (scratchpad `sota-0..3.jpg`) | landonorris.com, oryzo.ai, messenger.abeto.co, shopify.com/editions |
