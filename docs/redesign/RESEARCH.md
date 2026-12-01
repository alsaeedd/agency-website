# RAL 2027 Redesign: Research

Stage 0 output. Inputs: a live teardown of igloo.inc (Playwright, 2026-11-30), web research, `.impeccable.md`.
Goal: an igloo-style scroll experience that flexes RAL's skills and never lags on weak phones or laptops.

## 1. TL;DR

| Question | Answer |
|---|---|
| What is igloo really? | three.js r165 + GSAP 3.12 inside Abeto's own engine. 15 MB of compressed 3D assets, all text drawn in WebGL, fake (virtual) scroll. |
| Copy it as is? | No. It is 15 MB, has zero HTML text (bad for SEO, founders on 4G, screen readers) and hijacks scroll. |
| What do we take? | Its tricks: DPR cap, adaptive DPR, shader-driven motion, one scene that changes with scroll progress. |
| Our scene | "The RAL Core": one violet particle crystal (GPU points) that morphs through 5 shapes: Strategy, Design, Build, Automate, Launch. |
| Engine | OGL (about 20 KB gz) + custom GLSL, lazy-loaded after first paint. No three.js, no Draco, no KTX2, no Blender. |
| Scroll | Native scroll + Lenis. A fixed canvas behind normal HTML sections. GSAP ScrollTrigger `scrub` feeds one `uProgress` uniform. No pinning. |
| Weak devices | 4 tiers (Static, Lite, Standard, High) picked at boot, then corrected by a live FPS sampler. Static tier is a poster image, zero WebGL. |
| Budget headline | Critical JS 90 KB gz, scene chunk 35 KB gz, LCP 1.8 s (mobile 4G), INP 100 ms, p95 frame 20 ms, zero long tasks while scrolling at 4x CPU throttle. |

## 2. igloo.inc teardown (measured)

Rig: desktop Chrome, RTX 5060, 12 threads, DPR 1. Screenshots: scratchpad `igloo-1-hero.jpg`, `igloo-3-late.jpg` (not in repo).

| Area | Finding |
|---|---|
| Engine | `window.__THREE__ = "165"`, `gsapVersions = ["3.12.5"]`. Built with Vite. A custom engine class wraps three.js (renderer, composer, UBO uniforms, device detect via UAParser). |
| Studio | Abeto (dev) + Bureaux (creative, audio). Awwwards Site of the Year + Developer Site of the Year 2024. |
| DOM | 27 elements total. `#app > #webgl > div`, canvas hidden inside a closed shadow root. `document.body.innerText` is empty. |
| Text/UI | All UI text is MSDF text rendered in WebGL (`IBMPlexMono-Medium-datatexture.ktx2`). No HTML copy at all. |
| Scroll | Virtual scroll. Page height = viewport (861 px). Wheel and 2-finger touch events drive a progress value; the camera flies a path through the scene (igloo, then exploding ice cubes, each cube = a portfolio company). |
| JS | 8 files, 557 KB gz (1.79 MB raw). Main chunk `App3D.js` 413 KB gz / 1.45 MB raw. Audio decoding runs in a Web Worker. |
| WASM | Basis transcoder 225 KB gz + Draco decoder 83 KB gz. |
| Textures | 45 `.ktx2` files, 10.7 MB. Biggest: scroll data texture 1.26 MB, cube normal maps 1.1 MB each. |
| Geometry | 20 Draco `.drc` files, 543 KB. |
| Volumes | `Data3DTexture` 64^3 volumes (e.g. `peachesbody_64.ktx2`) rendered as glittering voxel/point bodies. |
| Audio | 18 `.ogg` files, 2.9 MB (music 1.5 MB, wind, room). "Sound: On" toggle, starts on first click. |
| Total payload | About 15 MB in the first 8 s. First paint 540 ms, but it is an empty shell until assets land. |
| Post-processing | pmndrs `postprocessing` EffectComposer, SMAA (high), custom multi-tap chromatic aberration, heavy procedural noise (109 refs), volumetric fog. Glass via `MeshPhysicalMaterial` transmission. |
| Geometry tricks | `InstancedMesh` (17 refs), `Points` (96), `ShaderMaterial` (18), shader warm-up via `compileAsync`. |
| DPR cap | `dpr <= 2 ? min(dpr, 1.15) : min(dpr, 1.5)`. So a retina laptop renders at 1.15x, not 2x. |
| Adaptive quality | `adaptiveDPR: true` by default: a class that lowers DPR when frames get slow. Plus an `oldIphone` flag (iOS phone with DPR below 3). No `deviceMemory`, no `hardwareConcurrency`, no detect-gpu. |
| Reduced motion | Not handled (0 refs to `prefers-reduced-motion`). |
| Perf (normal) | Main thread rAF 144 fps, p95 frame 7.1 ms, 0 long tasks while scrolling. |
| Perf (4x CPU throttle) | 135 fps, p95 13.8 ms, 0 long tasks. The main thread barely works; the cost is GPU fill rate + 15 MB download + GPU memory. |

### What to copy vs avoid

| Copy | Avoid |
|---|---|
| Hard DPR cap (1.15 to 1.5) | 15 MB payload and wasm decoders |
| Adaptive DPR from live frame times | All text inside WebGL (no SEO, no find-in-page, no translate) |
| One scene, many states, driven by one progress value | Virtual scroll (breaks native scroll, keyboard, anchors) |
| All motion in shaders, near-zero CPU per frame | Audio as a core part of the experience |
| Shader warm-up before reveal (no first-scroll hitch) | Heavy post chain (SMAA + CA + fog) on phones |
| Workers for decode work | Ignoring reduced motion |

## 3. 2026 techniques (what is fast, what is ready)

| Technique | Status (late 2026) | Use for RAL? |
|---|---|---|
| CSS scroll-driven animations (`animation-timeline: view()/scroll()`) | Baseline newly available: Chrome 115+, Safari 26+, Firefox 159+. Runs off the main thread. | Yes: all DOM reveals, progress bars, parallax on text/cards. GSAP fallback via `@supports not (animation-timeline: view())`. |
| CSS scroll-triggered animations | Chrome 145+ only. | No (not cross-browser yet). |
| View Transitions (same-document) | Chrome, Safari 18+, Firefox 144+. | Yes: project overlay open/close, language switch. Not for scroll. |
| HTML-in-canvas | Chrome 157+ only. | No. |
| OffscreenCanvas + WebGL in a worker | Chrome/Firefox solid. Safari 17+ (older macOS flaky). | Later, optional for High tier. Our per-frame CPU is about 1 ms, so the gain is small. Feature-detect inside the worker. |
| Render on demand | Standard practice. | Yes: stop the loop when canvas is off-screen (IntersectionObserver), tab hidden, or morph settled + no input. |
| DPR caps | igloo: 1.15 / 1.5. Common tiering: Low 1.0, Mid 1.5, High 2.0. | Yes, see tiers. Biggest single fill-rate lever. |
| detect-gpu (`getGPUTier`) | Maintained (pmndrs v6), but fetches benchmark JSON from a CDN at boot. | No. We use a local renderer-string check + live FPS sampling instead (0 extra requests). |
| `navigator.deviceMemory` / `hardwareConcurrency` | deviceMemory is Chromium only (capped at 8). hardwareConcurrency everywhere (iOS reports real cores). | Yes, as hints only, never as the only signal. |
| KTX2 / Draco / meshopt | Great for big textured scenes. Each decoder costs 80 to 225 KB gz. | No. Our scene is procedural, so it ships no meshes or textures. |
| Image sequence scrub (canvas frames) | Reliable, CDN-cached; 60 to 150 frames at about 1920 px; memory heavy on retina phones. | Only for the Static tier, as 5 posters (not 150 frames). |
| `<video>` scrub | Seeks lag 50 to 150 ms behind scroll; keyframe-dependent. | No. |
| OGL vs three.js | OGL about 20 KB gz total (core 6, math 7, extras 8). three.js about 150 to 170 KB gz and tree-shakes poorly. | OGL. We only need a renderer, a program, geometry and a camera. |

### Readability on graphical agency sites (what the good ones do)

| Rule | How |
|---|---|
| Text is real HTML | Every heading and paragraph in the DOM. Canvas is decoration behind it. |
| One idea per screen | One eyebrow, one headline, max 2 lines of body per stage. |
| Scene yields to text | Desktop: copy on the left, scene on the right. Mobile: scene behind copy with a dark scrim (bg at 55 to 70% opacity) under text. |
| Dim on read | A `uDim` uniform drops scene brightness about 30% while a text block is centered. |
| Proxy elements | Each stage has a DOM anchor; ScrollTrigger reads its progress and drives the scene. Layout stays native. |
| Content works without WebGL | Static tier shows the same copy + posters. Nothing is lost. |

## 4. Recommendation: "The RAL Core"

### Concept

One glowing violet crystal made of particles sits in the background. As you scroll, it physically reshapes into what we do. The same particles, five shapes, smooth morphs. It reads "we design and engineer things" without saying it.

| Stage | Shape the particles form | Skill it flexes | Colour mood |
|---|---|---|---|
| 0 Hero | Dense faceted crystal (icosahedron shell + inner glow), slow breathing, follows the cursor slightly | Craft, polish | Deep violet `rgba(180,80,255)` core |
| 1 Strategy | Crystal bursts into a calm constellation: nodes + faint connecting lines | Thinking, mapping a business | Lavender `#d1c4e9` |
| 2 Design | Constellation snaps into a clean wireframe grid / UI card layout floating in 3D | Interface design | `#a78bfa` |
| 3 Build | Grid stacks into solid layered blocks (like code compiling into a product) | Engineering | Violet, denser |
| 4 Automate | Blocks become a looping flow: particles stream around a torus (a workflow running by itself) | AI + automation | Violet with mint `#4af5c0` sparks on the stream |
| 5 Launch | Flow collapses into the core, then fires a vertical beam / ring burst | Shipping | Bright core, mint pulse once |

Warmth check (`.impeccable.md`): the scene is atmosphere, the copy stays first-person and founder-led ("Here is how we think about your business"). No crypto/web3 look: no neon grids, no coins, no glitch.

### Exact tech

| Part | Choice | Why |
|---|---|---|
| Renderer | OGL (`Renderer`, `Program`, `Geometry`, `Camera`, `Transform`), WebGL2 with WebGL1 fallback | About 20 KB gz vs about 160 KB for three.js |
| Particles | One `gl.POINTS` draw. Each vertex carries 6 target positions (hero + 5 stages) as attributes, generated in JS at boot (pure math: sphere, Fibonacci points, grid, boxes, torus, beam) | No assets to download. All morphing on the GPU. |
| Morph | Vertex shader mixes target A to B by `uProgress` with per-particle delay (`smoothstep` on a random seed) + curl-noise drift | Organic, zero CPU per particle |
| Glow | Soft round sprite in the fragment shader + additive blending + a CSS radial gradient behind the canvas | Bloom look without a post pass |
| Lines (Strategy) | Second tiny draw: about 200 line segments, only alive in stage 1 | Cheap |
| Post-processing | None on Lite/Standard. High: one optional pass (light chromatic edge + grain) at half resolution | Post is the first thing that kills weak GPUs |
| Grain | Static CSS SVG noise overlay (already fits the brand) | Free |
| Scroll link | Lenis (already installed) + GSAP ScrollTrigger `scrub: 0.6` on each stage's DOM proxy, writing one number. No `pin`. | Native scroll stays native |
| DOM reveals | CSS `animation-timeline: view()` first; GSAP `once: true` fallback (current house style, `expo.out`, stagger 0.1 to 0.15 s) | Off main thread where supported |
| Loading | HTML + CSS + poster paint first. After LCP + `requestIdleCallback`, `import('./scene')`, warm the shader, cross-fade canvas over poster in 600 ms | Canvas never blocks LCP |
| Loop | Render on demand: run only while visible, while progress or pointer changed, or for 1.5 s after; tab hidden = stop | Battery and heat |
| Blender | Not needed. Not worth installing. | Shapes are procedural. |
| Posters (Static tier) | Captured from our own shader via Playwright at 2x, saved as AVIF, 5 files at 45 KB or less each | Same look, zero WebGL |
| Audio | None (maybe a later opt-in) | Not our brand, costs MB |

### Device tiers

Boot check runs in under 5 ms, before the scene chunk loads. Then a live FPS sampler corrects it.

| Tier | Who lands here (any one rule) | What renders | Particles | DPR | FPS cap |
|---|---|---|---|---|---|
| T0 Static | `prefers-reduced-motion`, `saveData`, `effectiveType` 2g/3g, no WebGL, renderer is SwiftShader/llvmpipe, `deviceMemory <= 2`, `hardwareConcurrency <= 2`, or 2 FPS downgrades | 5 AVIF posters cross-faded by CSS scroll timeline. All DOM reveals still run. No canvas. | 0 | n/a | n/a |
| T1 Lite | `hardwareConcurrency <= 4`, `deviceMemory <= 4`, weak GPU string (Mali-4xx/T-series, Adreno 3xx to 5xx, PowerVR, Intel HD 4xxx to 5xxx), iPhone with DPR 2 (igloo's "old iPhone" rule) | Morph only, no lines, no cursor reaction, no post | 12k | 1.0 | 30 |
| T2 Standard | Default for everything else, incl. modern phones (Apple GPU at DPR 3, Adreno 6xx+, Mali-G7x+) | Full morph + Strategy lines + cursor ripple | 40k | `min(dpr, 1.25)` | 60 |
| T3 High | Desktop-class only: viewport width >= 1024, `hardwareConcurrency >= 8`, `deviceMemory` unknown or >= 8, discrete or Apple M-series GPU | T2 + curl-noise drift + one half-res post pass (chroma edge + grain) | 90k | `min(dpr, 1.5)` | 60 |

| Runtime rule (FPS sampler, every rAF) | Action |
|---|---|
| First 60 frames: median frame > 22 ms | Drop one tier right away (silent, no flash) |
| Any 2 s window: p90 frame > 20 ms, 3 windows in a row | Drop DPR by 0.25 first, then drop one tier |
| Already at T1 and still slow | Fade to T0 posters and stop the loop |
| Upgrades | Never automatic (avoids flapping) |
| Debug | `?tier=0..3` and `?stats` query params for testing |

### Perf budgets (CI-checked in Stage 2)

| Metric | Budget | Notes |
|---|---|---|
| Critical JS (before LCP) | 90 KB gz | React 18 + app shell. Scene not included. |
| Scene chunk | 35 KB gz | OGL + shapes + shaders. Lazy. |
| Total JS on home | 170 KB gz | igloo: 557 KB gz + 308 KB wasm |
| Home page bytes (T2) | 600 KB total | igloo: about 15 MB |
| Static tier posters | 5 x 45 KB AVIF | Only loaded on T0 |
| LCP | 1.8 s mobile (Lighthouse, 4G, Moto G class) | LCP = hero headline (HTML) |
| INP | 100 ms | |
| CLS | 0.02 | Canvas is `position: fixed`, sized by CSS |
| TBT | 150 ms mobile | |
| Frame time | p95 20 ms on T2/T3 (60 fps target), steady 33 ms on T1 | |
| Main thread per frame | 4 ms or less | Measured with `?stats` |
| 4x CPU throttle | Zero long tasks (> 50 ms) while scrolling, on a mid laptop | igloo passes this; we must too |
| GPU | 3 draw calls or less, no full-screen pass below T3 | |

## 5. Home page storyboard

Canvas = fixed, full viewport, behind everything, visible from Hero to Skills end, then fades to 15% as an ambient glow for the rest of the page.

| # | Section | Canvas state | DOM content | Scroll animation |
|---|---|---|---|---|
| 1 | Hero | Stage 0 crystal, breathing, slight cursor follow (T2+) | Eyebrow "RAL Technologies, Bahrain", display headline, one-line founder sub, 2 CTAs (WhatsApp, See work) | Load: GSAP split-line reveal (`expo.out`, 0.12 s stagger). Scroll: headline fades/lifts via CSS `scroll()` timeline as crystal starts to open. |
| 2 | Skills: Strategy | Morph 0 to 1 (constellation + lines) | Number "01", title, 2 lines of copy, 3 tiny proof chips | ScrollTrigger scrub on the section proxy drives `uProgress`. Text: CSS `view()` fade + 24 px rise. |
| 3 | Skills: Design | Morph 1 to 2 (wireframe UI grid) | "02" + a real UI snippet card (HTML) that lines up with the grid | Same scrub. Card: `view()` clip-path reveal. |
| 4 | Skills: Build | Morph 2 to 3 (stacked blocks) | "03" + a short stack strip (React, Node, Flutter, Cloudflare) | Same scrub. Strip: `view()` horizontal drift (transform only). |
| 5 | Skills: Automate | Morph 3 to 4 (torus flow, mint sparks) | "04" + one live-feeling line: "A WhatsApp lead lands, CRM updated, reply sent: 4 s" with a ticking counter | Same scrub. Counter: GSAP `once: true` number tween. Mint `.label-pulse` stays the only "live" accent. |
| 6 | Skills: Launch | Morph 4 to 5 (collapse + beam), then canvas dims to ambient | "05" + "Then we ship it, and stay." | Same scrub ends; `uDim` ramps to ambient over the last 20% of the section. |
| 7 | Work | Ambient glow only | Project cards (existing Portfolio data) + client logo strip | CSS `view()` staggered card rise; hover tilt (CSS, T2+ only). Project overlay opens with a View Transition. |
| 8 | Services | Ambient | Plain, scannable service list with BHD "from" prices for the founder audience | `view()` fade per row. No scrub. |
| 9 | RAL HR product | Ambient glow shifts slightly toward mint | Product card: screenshot (AVIF), 3 outcomes, CTA to RAL HR page | One GSAP `once: true` reveal of the screenshot (scale 0.96 to 1, `power3.out`). |
| 10 | Process | Ambient | 4 steps of an engagement (call, plan, build, care) with a time per step | A thin progress line drawn by CSS `view()` timeline (`scaleX`), steps fade in order. |
| 11 | Contact / CTA | Small replay of the Stage 0 crystal in a 240 px canvas (T2+), poster on T0/T1 | Founder note + WhatsApp form (existing flow) + gutra-guy circle | GSAP `once: true` fade. Mini canvas only renders while visible. |

Skills block length: 5 stages x about 90 vh each. No pinning: each stage is its own normal section, and the canvas stays fixed behind them.

## 6. Risks and answers

| Risk | Answer |
|---|---|
| Scrub feels laggy on Safari iOS | Lenis on desktop only; native touch scroll on mobile with ScrollTrigger `scrub: true` reading native scroll. Test on a real iPhone. |
| Big particle count overheats phones | T2 cap 40k, render on demand, DPR 1.25, loop stops when idle. |
| GPU string hidden (Firefox, iOS) | Fall back to cores + memory + DPR rules, then the FPS sampler decides. |
| First-scroll hitch from shader compile | Compile + draw one frame hidden behind the poster before the cross-fade. |
| Scene draws attention from copy | `uDim` while text centered, scrim on mobile, copy always HTML at full contrast. |
| Regresses current fast site | Stage 2 adds Lighthouse CI + bundle-size checks before any scene work ships. |

## 7. Sources

| Topic | Link |
|---|---|
| igloo tech notes | https://webgpu.com/showcase/igloo-inc-procedural-crystals/ |
| igloo case notes | https://frontenddesignbasics.vercel.app/docs/cases/igloo-inc |
| igloo reverse-engineering study | https://github.com/LAYTAT/igloo-reverse-engineering |
| Scroll-driven animations support | https://web.dev/blog/web-platform-10-2026 |
| Scroll-triggered animations (Chrome) | https://developer.chrome.com/blog/scroll-triggered-animations |
| detect-gpu | https://github.com/pmndrs/detect-gpu |
| Adaptive DPR by FPS | https://discourse.threejs.org/t/changing-pixelratio-based-on-fps-good-or-bad-idea/34563 |
| OffscreenCanvas | https://web.dev/articles/offscreen-canvas , https://caniuse.com/offscreencanvas |
| OGL | https://github.com/oframe/ogl |
| three.js size | https://discourse.threejs.org/t/tree-shaking-three-js/1349 |
| Frame-sequence scrub | https://tympanus.net/codrops/2025/10/16/creating-smooth-scroll-synchronized-animation-for-optikka-from-html5-video-to-frame-sequences/ |
| Video scrub lag | https://dev.to/abhishekcghosh/playing-with-video-scrubbing-animations-on-the-web-29k |
| HTML over WebGL, proxies | https://14islands.com/blog/progressive-enhancement-with-webgl-and-react |
| Canvas content and a11y | https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/expose-canvas-content-to-browser-features |
