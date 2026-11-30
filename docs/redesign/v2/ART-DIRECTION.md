# RAL v2 art direction (the bar every build round must clear)

Board: `art/BOARD.jpg` (refs on top, our key art below). Key art: `art/00..07-*.jpg` (journey) and `art/p1..p4-*.jpg` (pages). Refs: `art/ref/*.jpg` (1440x900). Prompts + seeds to regenerate: `art/prompts.json` (Workers AI `@cf/black-forest-labs/flux-2-dev`, `flux-2-klein-9b` for 03 and 05; FLUX.2 dev beat Leonardo Lucid Origin, Phoenix and klein on the same prompt: best palette fidelity and restraint).
Key art is a target for mood, composition and light. It is NOT shipped as UI, and it never stands in for client work or RAL HR screens (those stay real screenshots).

## 1. The bar (what makes each ref premium)
| Ref | Why it is expensive |
|---|---|
| `igloo-1`, `igloo-2` igloo.inc | One material world (snow and ice) under one soft sky light; baked AO everywhere; a wireframe lattice as a second depth layer; tiny diegetic mono text. Restraint: one hue. |
| `lusion-0` lusion.co | The 3D object is the only loud thing: glossy vs matte material contrast, soft physically right shadows, calm small type on a clean field. |
| `oryzo-1` oryzo.ai (Lusion) | One object at macro detail (cork pores), big type left, small body right: the product docks into flat UI. |
| `bruno-0` bruno-simon.com | Whole world as a baked diorama, one emissive accent ring, consistent palette, crafted not busy. |
| `immersiveg-0` immersive-g.com | Near-monochrome relief, extreme restraint: luxury is what is left out. |

**Honest gap:** our frames are cohesive but lean on glow. The refs win on material detail and one-light restraint. Builds must beat our key art there, not copy its bloom.

## 2. Global look (applies to every scene and page)
- **Color ratio by area:** 70% void `#0c0715` and near-black, 20% desaturated violet midtones (`#160e27`, `#2b1b3d`), 8% lavender `#a78bfa` highlights and purple `rgba(180,80,255)` glow, 2% mint `#4af5c0` (live pulses, carets, notification dots only). No blue, no purple-to-blue gradient, no cream or yellow screens.
- **Glow budget:** bloom/emissive pixels at most 12% of a frame; no blown white area over 2%. Light comes from edges and rims, not from whole surfaces.
- **RAL light rig (Blender, Cycles bake, then unlit in three.js):** World `#0c0715` strength 0.03. Key: one large area light (2 to 4 m, lavender, above and behind the subject, 300 to 600 W). Rim: one thin strip light (purple, opposite side, grazing bevels). Bounce: emissive purple plane under the subject baked into the floor as a soft glow pool. AO + contact shadow always baked. Combined bake 2K (T3) / 1K (T1), OIDN denoise, blue-noise dither on the void to kill banding.
- **Materials:** frosted glass = matcap + baked thickness/fresnel (Lusion trick), micro-scratch roughness map; devices = dark anodized aluminium with fine grain and bright bevel highlights; floor = glossy black with blurred baked reflection. Nothing plastic-smooth.
- **Depth:** every rest frame has 3 layers: out-of-focus foreground motes, sharp hero subject, hazy background. Faked DOF via pre-blurred baked backdrops.
- **Type overlay:** Inter (brand), headline 600 weight, tracking -0.03em, max 8 words; body max 16 words, `#d1c4e9`. One idea per screen, about 80 words max. Type lives in the frame's reserved negative space, never over the subject. At most one small label per screen, sentence case.
- **Motion feel:** camera always slightly moving (drift 0.5 to 1 deg), rest points auto-center (no half-blend stops), velocity adds subtle chromatic split, never shake.

## 3. Journey scenes
### 0 The Prompt | `00-prompt.jpg` | match `ref/igloo-2` + `ref/lusion-0`
- Composition: macro close-up, glass slab enters from the right and fills 55% of width, caret near the optical center; left third empty. Camera: 35 mm, low, 10 deg tilt, slow push-in, mouse parallax 1 deg.
- Light: key above-behind, strip rim along the top bevel, glow pool under slab baked into floor. Materials: frosted glass with bevel highlights, glossy black floor.
- Color: 75 / 15 / 8 / 2 (mint only the caret). Atmosphere: 300 to 600 dust motes, near ones blurred.
- Type: H1 + sub + 2 CTAs left third, H1 baseline at 58% height (prerendered HTML, LCP).
### 1 Thinking | `01-thinking.jpg` | match `ref/igloo-1` (lattice over form)
- Composition: centered vanishing point, rings fill the frame edge to edge. Camera: 24 mm fly-through, speed streaks only at frame edges, scaled by scroll velocity.
- Light: unlit shader; lavender pulses travel rings (emissive), nothing baked. Materials: hairline rings + node instances.
- Color: 65 / 20 / 13 / 2 (rare mint sparks). Atmosphere: depth fog so far rings fade to void.
- Type: one line bottom-left, never over the vanishing point.
### 2 Blueprint to Build | `02-blueprint.jpg` | match `ref/igloo-1` (wireframe vs solid)
- Composition: laptop three-quarter, wireframe half left, solid half right, scan line as the hero highlight. Camera: 90 deg orbit, 50 mm.
- Light: baked key + rim on the solid half; wireframe is unlit lavender lines; faint grid on floor. Materials: anodized aluminium, line texture.
- Color: 70 / 18 / 10 / 2. Atmosphere: soft haze behind, a few blurred motes front-left.
- Type: right column top, opposite the wireframe mass.
### 3 Websites | `03-websites.jpg` | match `ref/oryzo-1` (object docks into UI)
- Composition: row of 3 monitors + laptop receding on a long desk, nearest device sharp, far ones bokeh. Camera: 35 mm dolly at desk height, rest on each device.
- Light: rims on every device edge, purple bounce on the desk, screens are the brightest thing but never white: real client screenshots, dimmed 10%.
- Color: 70 / 20 / 8 / 2. Atmosphere: haze swallows the studio walls.
- Type: client name + one real outcome under the resting device, left aligned.
### 4 Apps | `04-apps.jpg` (REGEN) | match `ref/lusion-0` (cluster, glossy vs matte)
- Composition: phones spiral into a line toward camera, nearest phone large and sharp right. Camera: low, looking up, spiral orbit.
- Light: strong rims on titanium edges, purple glow behind; screens show real app screens. Mint dot per phone.
- Color: 72 / 18 / 8 / 2. Atmosphere: black reflective ground, sparse motes. Type: left third.
### 5 Automations | `05-automations.jpg` | match `ref/lusion-0` (tubes, depth)
- Composition: camera rides one tube, nearest node huge and blurred, network recedes. Camera: 24 mm on a spline.
- Light: AO bake on one node reused; tubes unlit with UV-scroll mint pulses (the one scene where mint reaches 5%). Materials: glossy dark capsules, clear glass tubes.
- Color: 65 / 20 / 10 / 5. Type: top-left, short.
### 6 RAL HR | `06-ralhr.jpg` (REGEN) | match `ref/oryzo-1` (object + copy split)
- Composition: monitor three-quarter left, portrait payslip cards arc out and stack mid-air right. Camera: slow orbit, faked DOF.
- Light: lavender edge light on each card; screens show the real RAL HR demo UI (never white, never AI). Color: 72 / 18 / 8 / 2.
- Type: "Payroll, done." + CTA right column; cards never cover the copy.
### 7 The System | `07-system.jpg` (REGEN) | match `ref/bruno-0` (world diorama) + `ref/igloo-1`
- Composition: top-down reveal of the real islands (slab, tunnel, laptop, studio, phones, graph, HR desk) joined by the flown path; RAL mark lights at the center. Not a CPU chip (the current frame is that cliche).
- Camera: rising crane to top-down, 50 mm, tilt-shift blur at edges. Light: baked from top camera, path emissive.
- Color: 75 / 15 / 8 / 2. Type: "Your idea next." + contact CTA centered low, then fade to `#0c0715`.

## 4. Page looks
- **How we work** `p1-how-we-work.jpg` | match `ref/immersiveg-0`: one lavender path S-curves across a dark matte surface, nodes light as scroll reaches them (lit = done, dim = next). Headline left half; steps follow the path. Path is SVG on the DOM; backdrop is the baked still.
- **RAL HR page** `p2-ralhr-page.jpg` | match `ref/oryzo-1`: one device + payslip stack still life, top third empty for the headline; the device screen shows the real demo UI. Sections below alternate image right / image left, never two image-led sections in a row.
- **Insights article** `p3-insights.jpg` | match `ref/immersiveg-0`: cover still life right third, title left; body column 68ch max on `#0c0715`, 18px Inter, 1.7 line height, no glow inside the reading column.
- **Footer** `p4-footer.jpg` | match `ref/igloo-1`: circuit-city horizon along the bottom, top 70% empty sky holding a giant RAL wordmark; link columns sit on the horizon glow. A full redesign, not a restyle.

## 5. Rejection rubric (10 checks, all must PASS for a round to count)
| # | Check | Pass when |
|---|---|---|
| 1 | No blank screens | First paint shows the T0 still or canvas within 1 s; screenshots at every 10% of the journey show no empty or black frame. |
| 2 | Depth layers >= 3 | Every rest frame has foreground blur, sharp subject and hazy background. |
| 3 | No flat lighting | Each subject shows key, rim and baked contact shadow/AO; subject highlights at least 4x the background midtone. |
| 4 | Glow budget | Bloom/emissive <= 12% of frame, blown white <= 2%, no white device screens. |
| 5 | Palette discipline | Area ratio within 10 points of 70/20/8/2; mint only on live elements; no blue, cream or purple-to-blue gradient. |
| 6 | Type hierarchy | One headline per screen, <= 8 words, body <= 16 words, contrast >= 4.5:1, never over the subject, sits in reserved space. |
| 7 | Real content visible | Every screen texture is a real client screenshot or real RAL HR demo UI; zero invented brands, numbers or quotes. |
| 8 | Zero placeholder look | No grey boxes, default three.js grey materials, untextured meshes, lorem, stock icons or "coming soon". |
| 9 | Material credibility | At a 100% crop surfaces show bevels, grain and roughness variation; nothing reads as smooth plastic CG. |
| 10 | Side by side with igloo | Our rest frame next to `ref/igloo-*` at equal size does not embarrass us: a cold reviewer does not call ours "template" or "stock". |

Fail any one = the round is not done. Record pass/fail per check with the screenshot path in the round report.

## 6. Open items
- 04, 06 and 07 are below the bar (static mockup fan; blown white screen and generic square cards; CPU-chip cliche). Regenerate with the `*_v2` prompts in `art/prompts.json` after the Workers AI free daily quota (10k neurons, used up this round) resets at 00:00 UTC (03:00 Bahrain), or on Workers Paid if the owner approves.
