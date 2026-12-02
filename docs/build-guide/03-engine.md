# 3. The engine (`src/three/engine.ts`)

One renderer, one camera on a CatmullRom rail, one world module (home `world.ts`, or `worldHr.ts` passed as `mod`). The page owns the loop; the engine never reads layout per frame.

## Renderer
`WebGLRenderer({ antialias: false, alpha: false, stencil: false, depth: true, powerPreference: "high-performance" })`, `outputColorSpace = SRGB`, clear `#0c0715`, `localClippingEnabled`, `info.autoReset = false`. `debug.checkShaderErrors` only with `?jdebug` (`getProgramInfoLog` forces a sync wait, 100+ ms per first-use program on phones). Context loss is handled (`webglcontextlost` / `restored`).

## Render loop
| Step | Detail |
|---|---|
| Clock | `gsap.ticker` only (Lenis ticks first). No `setAnimationLoop`. |
| Per tick | `Journey.tsx` damps progress, writes overlay, calls `engine.frame(p, vel, dt, time, px, py)` |
| Off screen | IntersectionObserver (50 px margin) stops frames when the stage is out of view |
| Mouse parallax | damped `kp = 1 - exp(-3.2 * min(dt, 0.05))` |
| `moving` | true only when `p` or parallax changed (an upload alone is not motion) |
| Ambient rate | after 30 idle frames draw every 2nd frame (desktop), 3rd (phones), 4th (T1); T1 on 100 Hz+ draws every other frame even while moving |
| Culling | only visible top-level groups update matrices; islands outside their window are hidden |
| `frameHold` | when the (off by default) shader warm-up holds a still screen, `frame()` draws nothing |

## DPR caps and dynamic resolution
- `DPR_CAP`: T2/T3 = 2 (phones and desktops); T1 = 1 (0.85 on touch). Render DPR = `min(devicePixelRatio, cap)`.
- With the composite (T2+), the render target stays at that sharp DPR. Moving frames draw into a smaller viewport of the same target (`scale`, 0.6 to 1), still frames at full size. No reallocation, so scale changes are free.
- Governor: 2 s windows of frame intervals; refresh base = 20th percentile. Drop rate > 8 % lowers `scale` by 0.1 (floor 0.6); < 1 % for 3 windows raises it by 0.1. Without the composite (T1) the canvas itself resizes, capped at 4 flips.
- A tier change changes DPR in place (no program change). Only T1 drops the composite, recompiling programs for the canvas target in idle time while the composite keeps drawing. Touch T1 hands off to stills instead.

## MSAA and composite pass (T2+)
- Render target `samples`: 4 on T3, 2 on T2, 0 on touch and T1 (MSAA off on coarse pointers, DPR 2 kept).
- One fullscreen composite shader: vignette, dither/grain, velocity chroma (desktop only: `CHROMA` define is 0 on touch, it read as blur), portal flash (`uFlash`), per-chapter mood grade (`uKey`, `uTint`). `uScale` / `uMax` keep sampling inside the dynamic-resolution viewport.

## Upload queue and warm-up
- Textures go up with `renderer.initTexture`, one per frame: on still frames, and while moving only on on-time frames (interval < 1.5x base). An idle path drains the queue when the canvas is not driven; backstop after about 10 s of nonstop motion.
- GLB kits: fetch and decode run ahead in workers; attach, texture upload and compile happen one kit at a time, in path order, on settled frames. Islands warm one per still frame (drawn once with every child visible and unculled into the hidden target).
- `compileAll()` uses `compileAsync` against the real target (render target for T2+) so the first appearance of an island does not trigger a sync recompile (the old ~118 ms freeze).
- Screens get `polygonOffset` (factor -1, units -4) in `liftScreens()` at boot and after each kit, to stop depth fighting with the kit's own display mesh (diagonal moire stripes on phones).

## Screenshot KTX2 and thumbs
| Stage | What |
|---|---|
| 1 thumb | ~3 KB JPEG per shot (`*-thumb.jpg`), all fetched at boot, sub-millisecond upload |
| 2 sharp | KTX2 UASTC + zstd with baked mips from `public/shots/manifest.json` (`ktx2[].use`: `hi` = desktop set ~10 MB, `lo` = phone set ~5 MB), transcoded in the basis workers, compressed upload (BC7 desktop, ASTC phone) |
| fallback | WebP decoded to RGBA (2.6 to 10 MB upload plus mip build): only on calm frames |
Sharp shots start once the hero kit is in (capped wait), nearest the camera first, three in flight. A late thumb never covers a sharp texture. Per frame, shot uploads stop after ~3 ms. Marks: `ral:shots-first`, `ral:shots-done`. Encoder: `scripts/shots-ktx2.mjs` (see 06).

## First frame
Boot order: size, build world, fetch manifest + thumbs while `compileAll()` runs, wait for thumbs (1.2 s cap), upload them while the canvas is hidden, `draw(0)`, then reveal. The first visible frame always wears every thumb, never the dark skeleton (5609746: 0 black frames).

## Fog
- Home: `FogExp2(#120a21, 0.034)`. The `fog_fragment` chunk is patched so fog starts 4 units out (near outlines and letters stay crisp). On phones density is divided by `1 + 0.25 x portrait`.
- RAL HR: linear `Fog` 10 to 30.
- Custom shaders include three's fog chunks (`fog: true`), so baked materials and shader materials fade alike.

## Other details
- Canvas text textures (`canvasTex`) draw at k x size with mipmaps, trilinear filtering and anisotropy 8; `crispText()` snaps baselines to whole device pixels. World anisotropy = min(4, GPU max).
- `engine.still(w, h)` renders a frame to an image (used for stills and the touch hand-off snapshot).
- `engine.stats()` (calls, tris, dpr, scale, hz, tier, drops) via `?jdebug`.
