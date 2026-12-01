# RAL v2: igloo-class playbook + 3D storyboard

Written 2026-11-30. Phase 1a of `PLAN-v2.md`. Builds on `../RESEARCH.md` section 2 (igloo live measurements); this doc adds what the igloo source code actually does, the peer tricks, our exact recipe, and the v2 storyboard. Blender how-to detail lives in `PIPELINE.md` (phase 1d); this doc sets the budgets it must hit.

## 1. What the best actually do

### 1.1 igloo.inc source teardown (App3D bundle, 1.49 MB raw, grepped this session)

| Area | What the code does | Why it feels smooth |
|---|---|---|
| Frame-rate independence | Global `ratio = min(cap, dt / (1000/60))`. Every lerp goes through `lerpCoefFPS(c) = 1 - exp(log(1-c) * ratio)`, every friction through `exp(log(f) * ratio)`. Coefficients are written "per 60 fps frame" and corrected for real dt. | Same feel at 60, 120, 144, 165 Hz. A fixed `lerp(0.1)` runs twice as fast on 120 Hz: the classic "feels wrong on my MacBook" bug. |
| Scroll input | Own wheel/pointer handler (no Lenis). `wheel deltaY * 0.00075` adds to a raw target. Line-mode wheels (Firefox) get a multiplier. Touch is pointer-based with velocity and friction 0.95. | One input model on every device. |
| Two-stage damping | `targetY1 = lerpFPSLimited(targetY1, targetY2, 0.075, maxStep)` then `y = lerpFPS(y, targetY1, 0.15)`. Raw target is clamped to within a max distance of `y`. Snaps when within a tiny epsilon. | Two chained low-pass filters = second-order motion: no jerk on start or stop, no runaway on a hard flick. This is the single biggest "butter" trick. |
| Scroll velocity | `velocity` decays with friction 0.98 and is sent to shaders as `uProgressVel`. | Speed-driven distortion and chromatic aberration make fast scrolls feel physical. |
| Auto-center | 1.4 s after input stops, if the camera rests mid-transition, a GSAP tween (`inOut3`) glides it to the nearest scene rest point. | You never stop on an ugly half-blend frame. |
| Scene architecture | Each section is its own scene + composer rendered to a render target. One fullscreen triangle (`Main triangle mesh`) blends the two adjacent scenes (`tScene1`, `tScene2`) with a transition shader. Only the two visible scenes render. | Cost stays flat no matter how many scenes exist. |
| Render loop | One engine loop emits `webgl_prerender` / render events; all systems subscribe. | Nothing runs on its own timer. |
| Adaptive DPR | Class waits 2 s, then every 4 s averages FPS: below 30 fps lowers the DPR multiplier by 0.1 (floor 0.6), at 60+ raises it by 0.1 (cap 1). Gives up after 4 flip-flops. | Self-healing on weak GPUs without visible popping. |
| DPR cap | `dpr <= 2 ? min(dpr, 1.15) : min(dpr, 1.5)` (from RESEARCH.md). | Retina laptops render 1.15x, not 2x: 3x fewer pixels. |
| Assets | One Draco mesh + one baked `_color.ktx2` per object (`igloo_color`, `mountain_color`, `ground_color`, `floor_color`, `ground_glow`). `blue-8-128-rgb.ktx2` blue noise for dithering. MSDF fonts as KTX2 data textures. | Lighting is baked: the GPU just samples one texture per pixel. Blue noise kills gradient banding on dark violet. |
| Warm-up | `compileAsync` on materials before reveal. | No shader-compile hitch on first scroll. |

### 1.2 Peers

| Site / studio | Technique we take | Source |
|---|---|---|
| Lusion v2 (Awwwards SOTM case study) | Bake expensive things offline: Houdini cloth sims stored as vertex-animation textures (66 keyframes cut to 11, 16-bit ints instead of floats, 983 KB desktop vs 246 KB mobile). Beethoven bust: baked normal/AO/thickness/diffuse + 2 matcaps for a "translucent" look with zero lights. Camera exported to JSON from the DCC tool. | awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html |
| Lusion, Oryzo AI (2025) | Scroll moves the camera through depth; the 3D product docks into flat UI. Modified three.js r178. 14 to 21 MB page weight (third-party figures, unverified). | utsubo.com, dappasol.com roundups |
| Bruno Simon (2025 portfolio) | Whole world built in Blender; TSL shaders run on WebGPU when available, WebGL otherwise. His older portfolio and Three.js Journey "Baking" lesson are the canonical recipe: bake to one texture, `MeshBasicMaterial`, `flipY=false`, sRGB. | awwwards.com/brunos-portfolio-case-study.html, Codrops 2025-10-06 |
| Apple product pages | Pre-rendered image sequences scrubbed on a canvas; swapped for a single still on small or slow devices. | css-tricks.com/?p=308477, setproduct.com |
| Cartier Watches & Wonders 2026 (Immersive Garden) | Six self-contained 3D "rooms" scrolled through in order: scenes as rooms, not one giant world. | hontran.dev best-of-2026 roundup |
| Active Theory, Shopify Editions | Not verified this session (no primary sources found). Do not cite. | |

**Takeaway:** nobody lights scenes in real time. They bake in Blender/Houdini, ship compressed textures, render unlit, chain damped progress values, and only render what is on screen.

## 2. The recipe (how we build it)

### 2a. Scroll input

| Decision | Choice | Why |
|---|---|---|
| Native vs virtual | **Native scroll + Lenis** for the page; a tall spacer section (about 700 to 900 vh) drives the 3D journey. | igloo's virtual scroll kills keyboard, anchors, find-in-page and the DOM sections below. We keep native and copy igloo's damping on top. |
| Lenis | `lerp: 0.1`, `smoothWheel: true`, `syncTouch: false`, `autoRaf: false`, `wheelMultiplier: 1`. (Already in `App.tsx`.) | Lenis's lerp is dt-based internally. `syncTouch` "can be unstable on iOS<16" (Lenis README); native iOS momentum is already smooth. |
| Camera progress | `raw = clamp((lenis.scroll - start) / length, 0, 1)`; then igloo's two stages: `p1 = damp(p1, raw, 4.7, dt)` (= 0.075 @60) with a max step per frame, `p = damp(p, p1, 9.8, dt)` (= 0.15 @60). `damp(x,t,k,dt) = x + (t-x)*(1-exp(-k*dt))`. | The camera is decoupled from raw scroll, so touch flicks, trackpads and coarse mouse wheels all look the same. |
| dt | `dt = min(realDt, 1/20)`. | igloo caps its ratio the same way; a tab switch can not teleport the camera. |
| Layout reads | `start` and `length` measured once on load and in a debounced `ResizeObserver`. The loop reads only `lenis.scroll` (a number). | Zero forced layouts per frame. |
| Velocity | `vel = damp(vel, abs(raw - rawPrev)/dt, ...)`, friction 0.98 @60 → shader uniform. | Speed blur / chroma on fast flicks (igloo `uProgressVel`). |
| Settle-snap | After 1.4 s idle, if `p` sits inside a transition window, `lenis.scrollTo(nearestRest, {duration: 0.9})`. Never while the user is touching. | igloo auto-center. |

### 2b. One loop

| Rule | Detail |
|---|---|
| Single clock | `gsap.ticker` is the only rAF. Order per tick: `lenis.raf(t*1000)` → progress damp → camera + scene uniforms → HTML overlay writes → `renderer.render()`. |
| No second loop | Do not also call `renderer.setAnimationLoop`. `gsap.ticker.lagSmoothing(0)`. Never `gsap.ticker.fps(60)` (judder on 120 Hz). |
| ScrollTrigger | `lenis.on('scroll', ScrollTrigger.update)` (Lenis README) for the 2D sections only. The 3D journey does not use ScrollTrigger at all. |
| Writes only | Overlay updates write `transform`/`opacity` and skip the write if the value did not change. |

### 2c. three.js setup

| Item | Setting | Source |
|---|---|---|
| Renderer | `WebGLRenderer({antialias:false, alpha:false, stencil:false, depth:true, powerPreference:'high-performance'})`. three r170 (already in deps). WebGPU later via TSL, not now. | igloo, Bruno Simon |
| Color | `outputColorSpace = SRGB`, `toneMapping = NoToneMapping` (tone mapping is baked in Blender). | Three.js Journey baking |
| DPR | T3 `min(dpr,1.5)`, T2 `min(dpr,1.25)`, T1 `1.0`; times adaptive multiplier (0.6 to 1). | igloo |
| Materials | `MeshBasicMaterial` + baked color map for everything static. Glass/metal bezels: matcap. Screens: unlit emissive with the real screenshot. No lights in the scene. | igloo `_color.ktx2`, Lusion matcaps |
| Textures | Baked atlases: KTX2 (ETC1S for color, UASTC for anything with text). Screenshots: AVIF via `ImageBitmapLoader` (decode off main thread). Call `renderer.initTexture()` on load. | igloo, RESEARCH.md |
| Geometry | glTF + **meshopt** (gltfpack / gltf-transform). Draco only if a mesh is huge (Draco decoder is 83 KB gz vs meshopt's tiny one). | RESEARCH.md |
| Instancing | `InstancedMesh` for glyph particles, nodes, cards, tunnel rings. Static meshes `matrixAutoUpdate=false`. | igloo (17 InstancedMesh) |
| Culling | Whole scene groups `visible=false` outside their progress window; only 2 neighbors live. | igloo scene composer |
| Shadows | None realtime. Contact shadows baked into the floor atlas. | all peers |
| Glow | Fake bloom: additive billboard halos + glow baked into lightmaps. T3 only: one half-res mip-blur bloom pass. | igloo `ground_glow` |
| Fog / bg | three `Fog` (works with Basic) + fullscreen gradient triangle dithered with a 128 px blue-noise texture. | igloo `blue-8-128` |
| Final pass | One composite shader: scene blend (transition), vignette, grain, velocity chroma, FXAA-lite. One pass, not a chain. | igloo `tScene1/tScene2` |
| Camera | Animated in Blender, exported as a glTF camera clip, scrubbed with `mixer.setTime(p * duration)`. Plus a damped mouse/gyro parallax offset of ±1.5°. | Lusion (camera JSON) |
| Warm-up | `await renderer.compileAsync(scene, camera)` per scene + one hidden render before reveal. | igloo |
| Idle | Journey canvas off-screen (IntersectionObserver) or tab hidden → stop rendering. Settled + nothing animating → ambient at half rate. | igloo `visibilitychange` |

### 2d. Loading

| Step | What happens |
|---|---|
| 0 ms | Prerendered hero HTML paints (R6 already does this: LCP before JS). Real copy, real CTA. |
| After first paint | `requestIdleCallback` → import the 3D chunk. |
| Scene 0+1 (≤ 600 KB) | Load, transcode in worker, `compileAsync`, warm render. Canvas fades in behind the hero copy over 600 ms. |
| Streaming | Scenes 2..7 load in path order while the visitor reads. If they scroll faster than the network, that scene shows its T0 still until its assets land, then crossfades. |
| Preloader | None. The drama is the hero itself: the prompt types while scene 1 loads, then "submits" when ready (wow 1). |

### 2e. HTML overlay synced to the camera

| Rule | Detail |
|---|---|
| Text stays HTML | SEO, translate, find-in-page, screen readers (igloo puts all text in WebGL; we do not). |
| Scene table | One config array: `{id, in, rest, out, copy}` in progress units. Same table drives camera rests, overlay windows and settle-snap. |
| Animation | Overlay opacity/translate = `smoothstep(in, in+0.03, p) * (1 - smoothstep(out-0.03, out, p))`, written in the same tick as the render. |
| Layer | `position:fixed` overlay above the canvas, `pointer-events:none` except CTAs. |

### 2f. Device tiers

| Tier | Who | Gets |
|---|---|---|
| T3 | Desktop dGPU, M-series Macs | DPR ≤ 1.5, bloom pass, full particle counts, velocity chroma |
| T2 | Recent phones, iPads, integrated GPUs | DPR ≤ 1.25, no bloom pass (baked halos only), 60% particles |
| T1 | Older phones, weak GPUs, adaptive DPR hit floor | DPR 1.0, half particles, 1K atlases, every-other-frame on 120 Hz+ |
| T0 | No WebGL2, `failIfMajorPerformanceCaveat`, `prefers-reduced-motion`, `saveData` | Blender-rendered stills (one AVIF per scene, ~80 KB) crossfaded by scroll with CSS-only parallax; same overlay copy |

Initial tier from cheap signals (WebGL2, renderer string, `hardwareConcurrency`, `deviceMemory`, screen); runtime adaptive DPR with igloo's constants corrects it. Reuse the existing FPS sampler in `App.tsx`.

### 2g. High-refresh displays

| Hz | Budget | Rule |
|---|---|---|
| 60 | 16.7 ms | baseline |
| 120 | 8.3 ms | All motion dt-based (2a). Main-thread JS ≤ 2 ms per frame. |
| 144 | 6.9 ms | igloo measured p95 7.1 ms at 144 Hz with 0 long tasks: that is the bar. |
| 165 | 6.1 ms | GPU fill rate is the limit, so DPR cap matters most here. |

If avg FPS stays below 0.9x refresh for 4 s: lower DPR multiplier first (to 0.8); still failing → render every 2nd vsync (even 60/72/82 fps pacing beats uneven 100 fps) and restore DPR.

### 2h. Budgets (CI-checked)

| Item | Budget |
|---|---|
| Initial JS (no 3D) | ≤ 90 KB gz; LCP < 1.8 s on mid phone 4G |
| 3D chunk (three tree-shaken + loaders + engine) | ≤ 200 KB gz, lazy |
| Basis transcoder wasm | ~225 KB gz, lazy, T2+ only (T1 uses WebP atlases) |
| First flight assets (scene 0+1) | ≤ 600 KB |
| All 3D assets | T3 ≤ 4 MB, T2 ≤ 2.5 MB, T1 ≤ 1.2 MB, T0 stills ≤ 600 KB (igloo ships ~15 MB: we beat it) |
| GPU memory | ≤ 200 MB desktop, ≤ 120 MB mobile |
| Per frame | ≤ 80 draw calls, ≤ 300k tris on screen (T1 ≤ 120k), 0 long tasks while scrolling |

### Rule changes needed in CLAUDE.md (owner decision)

"No 3D/WebGL" and "no pinned/scrubbed scroll" must be lifted for v2. The lag came from many ScrollTrigger pin-spacers re-measuring layout and from Spline's runtime, not from scroll-linking itself. v2 pins with CSS `position: sticky` (compositor) and drives transforms from one damped value.

## 3. Storyboard: "Prompt to Product" as a camera flight

One continuous world: scene "islands" along a Blender camera path in a violet void. Only 2 islands render at once. Transitions are physical (fly into a screen, follow a particle stream), blended in the composite shader like igloo.

| # | Scene | What's modeled | Camera move | Transition out | Overlay copy slot |
|---|---|---|---|---|---|
| 0 | **The Prompt** | Floating glass prompt slab with a blinking caret; dust motes; violet floor glow | Slow push-in, slight drift with mouse | **Wow 1**: prompt "submits", letters burst into ~2k glyph particles that stream forward; camera dives after them | H1 + sub + CTA (prerendered HTML) |
| 1 | **Thinking** | Tunnel of instanced data rings and node lattice (AI, not a brain) lit by lavender pulses | Fly-through down the tunnel, speed-blur on velocity | Particles converge into a glowing wireframe blueprint grid | "An idea, in plain words." |
| 2 | **Blueprint to Build** | Wireframe UI panels assemble into a laptop; shader sweeps wireframe → baked solid | 90° orbit around the assembly | **Wow 2**: lid opens, screen lights with the next scene's render target; camera flies *into* the screen (portal) | "We design it. Then we build it." |
| 3 | **Websites** | Dark studio: curved row of 3 monitors + 1 laptop showing real client sites; tall screenshots scroll inside the screens (UV offset) | Dolly along the row; each device rests center for its client | Pan down to a phone on the desk; push into it | Client name + real one-line outcome per rest |
| 4 | **Apps** | Fan of 4 phones with real app screens; mint notification dots | Spiral around the fan as phones rotate into a line | Notification pulses shoot out along lines into the graph | "Apps people keep." + project names |
| 5 | **Automations** | 3D flow graph: rounded nodes (WhatsApp, email, sheets, CRM glyphs) joined by tubes with mint pulses | Ride along one pulse through the graph | All pulses converge into a monitor | "Work that runs while you sleep." |
| 6 | **RAL HR** | Monitor + phone with the real RAL HR app (dashboard, payslip); real payslip cards fan out of the screen and stack | Slow orbit with faked depth of field (blurred baked bg) | Camera pulls back and up | "Payroll, done." + RAL HR CTA |
| 7 | **The System** | **Wow 3**: pull-back reveals every island as one glowing circuit-city, joined by the path we flew; RAL mark lights up at the center | Rising crane shot to top-down | Canvas fades to `#0c0715`; DOM sections take over | "Your idea next." + contact CTA |

Palette: void `#0c0715`, surfaces `#160e27`/`#2b1b3d`, lavender `#a78bfa` light, vivid purple `rgba(180,80,255)` glows, mint `#4af5c0` only for "live" pulses. Inter for all overlay type. No heritage motifs. Every screen texture is a real screenshot (from the screenshot agent); no invented data.

### Blender asset list

| Asset | Scenes | Tris | Textures (T3 / T1) | Bake setup |
|---|---|---|---|---|
| Prompt slab + caret | 0 | 2k | 1K color KTX2 + matcap / 512 | Cycles Combined bake, emissive edge strips baked in |
| Void floor + backdrop sweep | 0-7 (shared, tiled) | 2k | 2K color+glow atlas / 1K | Purple area lights baked; contact shadows baked; OIDN denoise |
| Glyph particles | 0-1 | 2 × 2k instances | 512 Inter MSDF atlas | none (shader) |
| Data tunnel ring + node | 1 | 300 × 120 inst. | 256 gradient | none (unlit shader) |
| Blueprint panels | 2 | 1k × 12 inst. | 512 line texture | none (shader wipe) |
| Laptop (generic, unbranded) | 2-3 | 12k | 2K shared device atlas / 1K | AO + color bake, UV2; separate screen plane |
| Monitor (generic) | 3, 6 | 6k | shared device atlas | same atlas |
| Phone (generic) | 3-4, 6 | 4k | shared device atlas | same atlas |
| Studio desk + props | 3 | 8k | 2K color / 1K | Combined bake with lavender rim lights |
| Automation node + glyph | 5 | 600 × 24 inst. | 1K icon atlas | AO bake on one node, reused |
| Connector tubes | 5 | 20k merged | none | none (UV-scroll pulse shader) |
| Payslip cards | 6 | 2 × 40 inst. | real payslip screenshot 1K | none |
| Circuit-city overview | 7 | 30k | 2K color+glow / 1K | Combined bake from top camera |
| RAL mark (3D extrude) | 7 | 3k | 512 color + matcap | emissive bake |
| Screen textures (real) | 3, 4, 6 | n/a | 8-10 AVIF, 1024 w (tall for sites) / 768 w | from screenshot agent |
| T0 stills | all | n/a | 8 AVIF 1920 / 1080 | Eevee/Cycles render at each rest frame |

Totals: ≤ 300k tris visible, ≤ 4 MB textures T3. Workflow: model → UV2 atlas → Cycles bake → `gltf-transform` (meshopt + KTX2) → `public/3d/`.

## 4. Scroll-scrubbed 2D/SVG sections below the journey

All driven by the same Lenis value, pinned with CSS `position: sticky`; CSS `animation-timeline: view()` where supported (compositor-only), GSAP fallback. Real content only.

| # | Section | Mechanic | Content |
|---|---|---|---|
| 1 | **How we work** (owner favorite, kept) | SVG path draws with scroll; step nodes light as the line reaches them | Prompt → Spec → Design → Build → Launch → Run |
| 2 | **Case-study gallery** | Sticky track, horizontal translate scrubbed; each card unmasks with a clip-path circle | Real client screenshots + real outcomes |
| 3 | **Before / after** | Clip-path wipe scrubbed across a client's old vs new site | Only where we have the real "before" |
| 4 | **Sticky step stack: an automation** | Cards stack and compress as you scroll; each card one real step of a shipped automation | Trigger → logic → result |
| 5 | **RAL HR builds a payslip** | Real payslip screenshot revealed field by field with SVG mask lines; totals count up | Real RAL HR UI only |
| 6 | **Proof counters** | Numbers count up once on view | Only verified numbers (projects shipped, years); skip any we can not prove |

## 5. Sources

- igloo.inc `App3D-d68cb154.js` (downloaded and grepped 2026-11-30), plus `../RESEARCH.md` live measurements
- Lusion case study: awwwards.com/case-study-for-lusion-by-lusion-winner-of-site-of-the-month-may.html
- igloo procedural crystals: webgpu.com/showcase/igloo-inc-procedural-crystals
- Oryzo / three.js roundups: utsubo.com/blog/best-threejs-websites-2026, dappasol.com/guides/best-threejs-websites
- Bruno Simon: awwwards.com/brunos-portfolio-case-study.html, tympanus.net/codrops/2025/10/06/self-doubt-and-the-quest-for-fun-how-i-ended-up-turning-my-portfolio-into-a-game
- Apple sequences: css-tricks.com/?p=308477, setproduct.com/blog/how-to-3d-animate-scroll
- 2026 winners: hontran.dev/blog/best-award-winning-websites-2026
- Lenis options and GSAP integration: github.com/darkroomengineering/lenis README (via Context7)
