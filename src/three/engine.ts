/**
 * v2 journey engine (lazy chunk). One renderer, one camera on a CatmullRom
 * rail, one world. Journey.tsx owns the loop (gsap.ticker) and calls frame();
 * this file never reads layout per frame (PLAYBOOK 2b-2d, LAG-REAL).
 */
import * as THREE from "three";
import type { Lang } from "../i18n";
import type { World, WorldCtx } from "./world";
import { OVERLAYS as HOME_OVERLAYS, SCENE_STARTS as HOME_STARTS, smooth as sm, type OverlayWin } from "./bus";
import { clamp01 } from "./bus";
import { frameHold } from "../lib/frameHold";
import { portraitFrame } from "./portrait";
import { noteGLFrame } from "../lib/deviceProfile";

export interface EngineStats { calls: number; tris: number; dpr: number; scale: number; hz: number; tier: number; drops: number }
export interface Engine {
  frame(p: number, vel: number, dt: number, time: number, px: number, py: number): void;
  resize(): void;
  dispose(): void;
  still(w: number, h: number): string | null;
  stats(): EngineStats;
}
export interface EngineOpts { host: HTMLElement; lang: Lang; tier: number; coarse: boolean; mod?: JourneyMod }
/** Optional world module (RAL HR page, src/three/worldHr.ts): replaces the home world, camera keys,
 *  overlay windows, scene starts (8), mood rows (8) and Blender kits. Home passes nothing. */
export interface JourneyMod {
  buildWorld: (ctx: WorldCtx) => World;
  keys: typeof import("./world").KEYS;
  overlays: OverlayWin[];
  sceneStarts: number[];
  mood?: number[][];
  kits?: string[];
  /** the slow scope-rest orbit (home, p 0.255 to 0.33); false keeps the camera still there */
  orbit?: boolean;
  /** phone + tablet camera framing; home uses portrait.ts */
  portrait?: typeof portraitFrame;
}

interface ShotVar { format: string; w: number; h: number; path: string }
interface Shot { id: string; kind: string; w: number; h: number; variants: ShotVar[] }

// phones: T2 is the phone profile (mobile GLBs, no MSAA) at DPR 1.5, ~0.75 Mpx on a 390 px phone; a phone's
// live drop hands off to the stills (Journey.tsx), so coarse T1 only renders if forced. Desktops keep theirs.
const DPR_CAP = (t: number, coarse: boolean) => (t >= 3 ? 1.5 : t === 2 ? (coarse ? 1.5 : 1.25) : coarse ? 0.85 : 1);
const raf = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const idle = () => new Promise<void>((r) => {
  if ("requestIdleCallback" in window) window.requestIdleCallback(() => r(), { timeout: 600 });
  else setTimeout(r, 32);
});

export async function createEngine(o: EngineOpts): Promise<Engine> {
  const { host, lang, coarse } = o;
  const M = o.mod, home = M ? null : await import("./world"), buildWorld = M?.buildWorld ?? home!.buildWorld, KEYS = M?.keys ?? home!.KEYS; // home world loads only when no mod (RAL HR split)
  const OVERLAYS = M?.overlays ?? HOME_OVERLAYS, SCENE_STARTS = M?.sceneStarts ?? HOME_STARTS;
  let tier = o.tier;
  let dead = false, lost = false, dirty = true;

  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, stencil: false, depth: true, powerPreference: "high-performance" });
  // getProgramInfoLog forces a sync wait on every first-use program (100+ ms hitch on phones); only check in ?jdebug
  renderer.debug.checkShaderErrors = /[?&]jdebug/.test(location.search);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x0c0715, 1);
  renderer.info.autoReset = false;
  const canvas = renderer.domElement;
  host.appendChild(canvas);
  const onLost = (e: Event) => { e.preventDefault(); lost = true; };
  const onRestored = () => { lost = false; dirty = true; };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  const aniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const world = buildWorld({ tier, lang, coarse, aniso });
  const { scene } = world;
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 400);

  // ---- composite (T2+): vignette, dither/grain, velocity chroma, portal flash ----
  let useComp = tier >= 2;
  const rt = new THREE.WebGLRenderTarget(2, 2, { samples: tier >= 3 ? 4 : coarse ? 0 : 2, colorSpace: THREE.SRGBColorSpace, depthBuffer: true });
  const compU = { tDiffuse: { value: rt.texture }, uTime: { value: 0 }, uVel: { value: 0 }, uFlash: { value: 0 }, uKey: { value: new THREE.Vector3(0, 1, 0) }, uTint: { value: new THREE.Vector3(1, 1, 1) } };
  const compMat = new THREE.ShaderMaterial({
    uniforms: compU, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; uniform float uTime, uVel, uFlash; uniform vec3 uKey, uTint; varying vec2 vUv;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 d = vUv - 0.5;
        vec2 off = d * uVel * 0.012;
        vec3 c = vec3(texture2D(tDiffuse, vUv - off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + off).b);
        c *= mix(0.5, 1.0, smoothstep(0.95, 0.28, length(d * vec2(1.0, 1.2))));
        // per-scene mood: a screen-space key wash from the light side + a warm/cool grade
        c *= uTint * (1.0 + uKey.z * clamp(dot(d * vec2(1.4, 1.0), uKey.xy) * 1.6, -0.7, 0.7));
        c = mix(c, vec3(0.93, 0.88, 1.0), uFlash * (0.55 + 0.45 * smoothstep(0.7, 0.0, length(d))));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (h(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * (2.5 / 255.0);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat);
  quad.frustumCulled = false;
  const compScene = new THREE.Scene();
  compScene.add(quad);
  const compCam = new THREE.Camera();

  // ---- camera rail ----
  const n = KEYS.length;
  const posC = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[1])), false, "centripetal");
  const lookC = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k[2])), false, "centripetal");
  const P = new THREE.Vector3(), L = new THREE.Vector3();
  // ---- composition: copy owns the left 40% (desktop, right in AR) or the bottom third (portrait).
  // An off-axis lens shift (no perspective change) frames each scene's subject on the free side;
  // in the hero it lands the 3D prompt slab on the reserved .jr-slot row under the buttons. ----
  const dirX = lang === "ar" ? -1 : 1;
  const UP = new THREE.Vector3(0, 1, 0), SLAB = new THREE.Vector3(0, 0.35, 0), tv = new THREE.Vector3();
  let slotY = NaN, shX = NaN, shY = NaN;
  const measureSlot = () => {
    const s = host.parentElement?.querySelector<HTMLElement>(".jr-slot");
    slotY = s && h > 1 ? 1 - (2 * (s.offsetTop + s.offsetHeight / 2)) / h : NaN;
  };
  // mood per scene [keyX, keyY, keyStrength, tintR, tintG, tintB]: light side + warmth change scene to scene
  const MOOD = M?.mood ?? [
    [0, 1, 0.35, 1.0, 0.97, 1.06], [0, 0, 0, 0.94, 0.9, 1.06], [-0.7, 0.7, 0.55, 0.96, 0.99, 1.08], [0.8, 0.5, 0.5, 1.12, 0.98, 0.9],
    [0.6, 0.8, 0.45, 1.08, 0.92, 1.04], [-0.6, -0.4, 0.45, 0.9, 1.05, 1.02], [-0.8, 0.5, 0.5, 1.1, 1.02, 0.92], [0, 1, 0.3, 0.86, 0.86, 0.96],
  ];
  const md = new Float32Array(6);
  const mood = (p: number) => {
    md.set(MOOD[0]);
    for (let i = 1; i < 8; i++) {
      const t = sm(SCENE_STARTS[i] - 0.025, SCENE_STARTS[i] + 0.025, p);
      if (t > 0) for (let j = 0; j < 6; j++) md[j] += (MOOD[i][j] - md[j]) * t;
    }
    compU.uKey.value.set(md[0], md[1], md[2]);
    compU.uTint.value.set(md[3], md[4], md[5]);
  };
  let mx = 0, my = 0;
  const place = (pRaw: number) => {
    const p = clamp01(pRaw);
    let i = 0;
    while (i < n - 2 && p > KEYS[i + 1][0]) i++;
    const t = clamp01((p - KEYS[i][0]) / (KEYS[i + 1][0] - KEYS[i][0]));
    const te = t + (t * t * (3 - 2 * t) - t) * 0.5;
    const u = (i + te) / (n - 1);
    posC.getPoint(u, P);
    lookC.getPoint(u, L);
    let fov = KEYS[i][3] + (KEYS[i + 1][3] - KEYS[i][3]) * te;
    fov = (M?.portrait ?? portraitFrame)(p, P, L, fov, camera.aspect);
    // scope rest: the camera slowly orbits the blueprint laptop
    const orb = M?.orbit === false ? 0 : sm(0.255, 0.285, p) * (1 - sm(0.296, 0.33, p));
    if (orb > 0) P.sub(L).applyAxisAngle(UP, Math.sin((performance.now() / 1000) * 0.22) * 0.2 * orb).add(L);
    // end: a slow settle, the camera breathes around the mark
    const ew = sm(0.94, 0.975, p);
    if (ew > 0) {
      const tt = performance.now() / 1000;
      P.sub(L).applyAxisAngle(UP, Math.sin(tt * 0.11) * 0.045 * ew).add(L);
      P.y += Math.sin(tt * 0.083) * 0.12 * ew;
    }
    camera.position.copy(P);
    camera.lookAt(L);
    if (mx !== 0 || my !== 0) { camera.translateX(mx * 0.2); camera.translateY(-my * 0.11); }
    const land = sm(1.0, 1.3, camera.aspect);
    let sx = 0, sy = 0;
    for (let k = 1; k < OVERLAYS.length; k++) {
      const o = OVERLAYS[k], wg = sm(o.in - 0.03, o.rest - 0.01, p) * (1 - sm(o.rest + 0.01, o.out + 0.03, p));
      if (wg <= 0) continue;
      const end = o.key === "end", s = o.key === "idea" ? 0.5 : 1;
      sx += wg * s * (end ? 0 : land * 0.3 * dirX);
      sy += wg * s * (end ? 0.16 + 0.12 * (1 - land) : (1 - land) * 0.3);
    }
    const hw = 1 - sm(0.0, 0.05, p);
    if (hw > 0 && slotY === slotY) {
      camera.updateMatrixWorld();
      tv.copy(SLAB).applyMatrix4(camera.matrixWorldInverse);
      sy += hw * (slotY - tv.y / (-tv.z * Math.tan(THREE.MathUtils.degToRad(fov) / 2)));
    }
    if (Math.abs(camera.fov - fov) > 1e-4 || sx !== shX || sy !== shY) {
      camera.fov = fov; camera.updateProjectionMatrix();
      const e = camera.projectionMatrix.elements;
      e[8] = -sx; e[9] = -sy;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      shX = sx; shY = sy;
    }
  };

  // ---- sizing + adaptive resolution ----
  let scale = 1, dpr = 1, w = 1, h = 1;
  const applySize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP(tier, coarse)) * scale;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    rt.setSize(Math.round(w * dpr), Math.round(h * dpr));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    shX = NaN;
    dirty = true;
  };
  const resize = () => {
    w = Math.max(1, host.clientWidth); h = Math.max(1, host.clientHeight);
    measureSlot();
    applySize();
  };

  let lastP = 0, lastVel = 0, lastTime = 0;
  // manual matrix update: only visible top-level groups (hidden islands cost nothing)
  scene.matrixWorldAutoUpdate = false;
  const syncMatrices = () => { for (const c of scene.children) if (c.visible) c.updateMatrixWorld(); };
  const draw = (p: number, time: number, vel: number) => {
    noteGLFrame(); // the live tier sampler judges only frames the journey drew (deviceProfile.ts r4)
    place(p);
    world.update(p, time, vel, camera);
    syncMatrices();
    renderer.info.reset();
    if (useComp) {
      renderer.setRenderTarget(rt);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      compU.uTime.value = time;
      compU.uVel.value = Math.min(1, vel * 1.5);
      compU.uFlash.value = world.flash;
      mood(p);
      renderer.render(compScene, compCam);
    } else renderer.render(scene, camera);
  };
  // compile against the target the scene really renders to: a render target gets linear output,
  // the canvas sRGB, and three keys programs on that, so compiling for the wrong one means a
  // synchronous recompile (the ~118 ms freeze) the first time each hidden island appears
  const compileAll = (toCanvas = !useComp) => {
    world.showAll(true);
    world.update(lastP, lastTime, 0, camera);
    scene.updateMatrixWorld();
    renderer.setRenderTarget(toCanvas ? null : rt);
    const a = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(null);
    world.showAll(false);
    world.update(lastP, lastTime, 0, camera);
    return Promise.all([a, toCanvas ? null : renderer.compileAsync(compScene, compCam)]);
  };
  // geometry + texture upload: draw one island per frame, every child forced visible and unculled,
  // into the real target (never shown: before reveal the canvas is hidden, after it the frame's draw overwrites it)
  const warmQ: THREE.Object3D[] = [];
  // GPU texture uploads wait for a still frame, one per frame, so they never land inside a scroll
  const upQ: [THREE.Texture | null, () => void][] = [];
  // safety net (RAL HR r7, r9): the still-frame slot below drains the queue; idle slots take it only while
  // the canvas is not being driven (off screen, lastNow stale), so an upload never lands inside a scroll.
  // Backstop: after ~10 s of nonstop motion the idle path takes it anyway (kits must arrive).
  let upT = 0, upWait = 0;
  const upIdle = async () => {
    while (upQ.length && !dead) {
      await idle();
      if (performance.now() - lastNow < 300 && idleFrames <= 2 && ++upWait < 3) { upT = window.setTimeout(upIdle, 350); return; }
      const j = upQ.shift(); if (j) { if (j[0]) renderer.initTexture(j[0]); j[1](); }
    }
    upT = 0; upWait = 0;
  };
  const upload = (t: THREE.Texture | null) => new Promise<void>((r) => { upQ.push([t, r]); if (!upT) upT = window.setTimeout(upIdle, performance.now() - lastNow > 300 ? 0 : 1000); });
  // T1 switch-over: islands warmed for the canvas target (still frames only), then the composite is dropped
  const liteQ: THREE.Object3D[] = [];
  const warmOne = (root: THREE.Object3D, toCanvas = !useComp) => {
    if (root.parent !== scene) return;
    const saved: [THREE.Object3D, boolean, boolean][] = [];
    for (const c of scene.children) { saved.push([c, c.visible, c.frustumCulled]); c.visible = c === root; }
    root.traverse((o) => { if (o !== root) saved.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    root.updateMatrixWorld(true);
    renderer.setRenderTarget(toCanvas ? null : rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    for (const [ob, v, fc] of saved) { ob.visible = v; ob.frustumCulled = fc; }
  };

  // frame pacing: refresh estimate + drop rate over 2 s windows of active scrolling
  let lastNow = performance.now(), frameNo = 0, idleFrames = 0;
  let base = 1000 / 60, win: number[] = [], winStart = 0, good = 0, flips = 0, dropRate = 0;
  const sample = (iv: number, now: number) => {
    if (iv <= 0 || iv > 250) return;
    win.push(iv);
    if (!winStart) winStart = now;
    if (now - winStart < 2000 || win.length < 60) return;
    const s = [...win].sort((a, b) => a - b);
    base = Math.max(4, Math.min(base === 1000 / 60 ? 1e9 : base, s[Math.floor(s.length * 0.2)]));
    dropRate = win.filter((x) => x > base * 1.5).length / win.length;
    win = []; winStart = 0;
    if (dropRate > 0.08 && scale > 0.6 && flips < 4) { scale = Math.max(0.6, +(scale - 0.1).toFixed(2)); flips++; good = 0; applySize(); }
    else if (dropRate < 0.01) { if (++good >= 3 && scale < 1 && flips < 4) { scale = Math.min(1, +(scale + 0.1).toFixed(2)); flips++; good = 0; applySize(); } }
    else good = 0;
  };

  // A tier change must not hitch: DPR + glyph draw range change in place (no program change, so no
  // recompile). Only T1 drops the composite pass, which re-keys every program for the canvas target:
  // those compile in parallel (KHR_parallel_shader_compile) in idle time while the composite keeps
  // drawing, and the switch happens only once they are linked and every island is warmed.
  let toLite = false;
  const onTier = (e: Event) => {
    const t = (e as CustomEvent<{ tier: number }>).detail?.tier;
    if (typeof t !== "number" || t >= tier) return;
    if (coarse && t <= 1) return; // touch: Journey.tsx hands the stage to the stills, no lite recompile
    tier = t;
    world.setTier(tier);
    const nd = Math.min(window.devicePixelRatio || 1, DPR_CAP(tier, coarse)) * scale;
    if (Math.abs(nd - dpr) > 1e-3) applySize(); else dirty = true;
    if (tier <= 1 && useComp && !toLite) {
      toLite = true;
      void idle().then(() => compileAll(true)).then(() => { if (!dead) liteQ.push(...scene.children); });
    }
  };
  window.addEventListener("ral:tier", onTier);

  // ---- real screenshots on every screen (never blank: skeleton until loaded) ----
  const maxTex = renderer.capabilities.maxTextureSize;
  const decode = async (shot: Shot) => {
    const webp = shot.variants.filter((v) => v.format === "webp").sort((a, b) => a.w - b.w);
    if (!webp.length) return null;
    const big = tier >= 3 && !coarse;
    const target = shot.kind === "full" ? (tier >= 3 ? 1152 : tier === 2 ? 900 : 720) : shot.kind === "mobile" ? (big ? 780 : 390) : big ? 1600 : 1024;
    const v = webp.find((x) => x.w >= target) ?? webp[webp.length - 1];
    let dw = Math.min(target, v.w), dh = Math.round((v.h * dw) / v.w);
    if (dh > maxTex) { dh = maxTex; dw = Math.round((v.w * maxTex) / v.h); }
    const blob = await (await fetch(v.path)).blob();
    let bmp: ImageBitmap;
    try {
      bmp = await createImageBitmap(blob, { resizeWidth: dw, resizeHeight: dh, resizeQuality: "high", premultiplyAlpha: "none", colorSpaceConversion: "none" });
    } catch { bmp = await createImageBitmap(blob); }
    const tex = new THREE.Texture(bmp as unknown as HTMLImageElement);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = aniso;
    tex.needsUpdate = true;
    return { tex, w: bmp.width, h: bmp.height };
  };
  const loadShots = async () => {
    const man = await fetch("/shots/manifest.json").then((r) => (r.ok ? r.json() : null)).catch(() => null) as { images: Shot[] } | null;
    if (!man || dead) return;
    const byId = new Map(man.images.map((i) => [i.id, i]));
    // every screenshot fetches + decodes at once (off thread); uploads stay in journey order
    const slots = [...new Set(world.screens.map((s) => s.slot))].filter((s) => byId.has(s));
    const dec = slots.map((s) => decode(byId.get(s)!).catch((e) => { console.warn("[journey] shot", s, e); return null; }));
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      if (dead) return;
      try {
        const r = await dec[i];
        if (!r || dead) { r?.tex.dispose(); continue; }
        await upload(r.tex);
        if (dead) return;
        world.setShot(slot, r.tex, r.w, r.h);
        dirty = true;
      } catch (e) { console.warn("[journey] shot", slot, e); }
    }
  };

  // ---- Blender kits (T2+) replace the procedural stand-ins, in path order ----
  const KITS = M?.kits ?? ["a/slab", "a/tunnel", "a/blueprint", "a/laptop", "a/monitor", "a/desk", "a/phone", "b/phones", "b/graph", "b/ralhr", "a/logo"];
  const loadGLBs = async () => {
    if (tier < 2 || dead) return;
    const man = await fetch("/3d/manifest.json").then((r) => (r.ok ? r.json() : null)).catch(() => null) as Record<string, Record<string, { file: string }>> | null;
    if (!man || dead) return;
    const [{ GLTFLoader }, { KTX2Loader }, { MeshoptDecoder }] = await Promise.all([
      import("three/examples/jsm/loaders/GLTFLoader.js"),
      import("three/examples/jsm/loaders/KTX2Loader.js"),
      import("three/examples/jsm/libs/meshopt_decoder.module.js"),
    ]);
    // The Basis transcoder (Emscripten) calls `new Function`. Stock init() runs it in a blob: worker, which
    // inherits the page CSP and would need 'unsafe-eval' site-wide. This one starts the static same-origin
    // worker built by scripts/build-ktx2-worker.mjs, which has its own worker-only CSP (public/_headers).
    class StaticKTX2Loader extends KTX2Loader {
      init() {
        this.transcoderPending ??= fetch("/3d/basis/basis_transcoder.wasm")
          .then((r) => { if (!r.ok) throw new Error(`basis wasm ${r.status}`); return r.arrayBuffer(); })
          .then((bin) => {
            this.transcoderBinary = bin;
            this.workerPool.setWorkerCreator(() => {
              const wk = new Worker("/3d/basis/ktx2-worker.js");
              const b = bin.slice(0);
              wk.postMessage({ type: "init", config: this.workerConfig, transcoderBinary: b }, [b]);
              return wk;
            });
          });
        return this.transcoderPending;
      }
    }
    const ktx2 = new StaticKTX2Loader().detectSupport(renderer);
    const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
    const variant = tier >= 3 && !coarse ? "desktop" : "mobile";
    // fetch + decode run ahead (workers); attach, upload and compile stay one kit at a time, in path order
    const pending = KITS.map((k) => {
      const f = man[k]?.[variant]?.file;
      return f ? loader.loadAsync(f.startsWith("/") ? f : `/3d/${f}`).catch((e) => { console.warn("[journey] glb", k, e); return null; }) : Promise.resolve(null);
    });
    for (let i = 0; i < KITS.length; i++) {
      const g = await pending[i];
      if (dead) break;
      if (!g) continue;
      const maps = new Set<THREE.Texture>();
      g.scene.traverse((ob) => {
        const m = (ob as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (m && !Array.isArray(m) && m.map) maps.add(m.map);
      });
      for (const t of maps) { await upload(t); if (dead) break; }
      await upload(null); // attach + compile on a settled frame too, never inside a scroll
      if (dead) break;
      try {
        const touched = world.attachGLB(KITS[i].slice(2), g.scene);
        await compileAll();
        for (const t of touched) if (!warmQ.includes(t)) warmQ.push(t);
        dirty = true;
      } catch (e) { console.warn("[journey] kit", KITS[i], e); }
    }
    ktx2.dispose();
  };

  // ---- boot: size, compile everything, warm one frame, then reveal ----
  resize();
  place(0);
  document.fonts?.ready.then(() => { measureSlot(); shX = NaN; dirty = true; });
  await compileAll();
  for (const c of [...scene.children]) { await raf(); if (dead) break; warmOne(c); }
  draw(0, 0, 0);
  void loadShots();
  void loadGLBs();

  return {
    frame(p, vel, dt, time, px, py) {
      if (dead || lost) return;
      // shader warm-up slot on a still screen: draw nothing, so a GPU compile stall has no frame to delay
      // (lastNow moves on, so the tier sampler never sees the held time as one slow frame)
      if (frameHold.on) { lastNow = performance.now(); return; }
      const now = performance.now();
      const iv = now - lastNow;
      lastNow = now;
      const kp = 1 - Math.exp(-3.2 * Math.min(dt, 0.05));
      const nx = mx + (px - mx) * kp, ny = my + (py - my) * kp;
      const moved = dirty || Math.abs(p - lastP) > 1e-6 || Math.abs(nx - mx) > 1e-4 || Math.abs(ny - my) > 1e-4;
      mx = nx; my = ny;
      idleFrames = moved ? 0 : idleFrames + 1;
      frameNo++;
      // settled: ambient motion at a reduced rate (half on desktop, a third on phones, a quarter on T1);
      // T1 on 100 Hz+ screens: every other frame even while moving
      const div = idleFrames > 30 ? (tier <= 1 ? 4 : coarse ? 3 : 2) : tier <= 1 && 1000 / base >= 100 ? 2 : 1;
      if (div > 1 && frameNo % div) return;
      // pending warm-ups (GLBs, tier change) only on still frames, one island each
      // uploads never wait for stillness: every still frame, and while moving one per on-time frame
      if (upQ.length && (!moved || iv < base * 1.5)) { const [t, r] = upQ.shift()!; if (t) renderer.initTexture(t); r(); }
      else if (warmQ.length && !moved) warmOne(warmQ.shift()!);
      else if (liteQ.length && !moved) { warmOne(liteQ.shift()!, true); if (!liteQ.length) useComp = false; }
      if (moved && idleFrames === 0) sample(iv, now);
      lastP = p; lastVel = vel; lastTime = time; dirty = false;
      draw(p, time, vel);
    },
    resize,
    still(sw, sh) {
      if (dead || lost) return null;
      const keep = { w, h, scale };
      w = sw; h = sh; scale = 1;
      renderer.setPixelRatio(1); renderer.setSize(sw, sh, false); rt.setSize(sw, sh);
      camera.aspect = sw / sh; camera.updateProjectionMatrix(); shX = NaN; // keep the lens shift: stills match live
      draw(lastP, lastTime, 0);
      const url = canvas.toDataURL("image/webp", 0.82);
      ({ w, h, scale } = keep);
      applySize();
      draw(lastP, lastTime, lastVel);
      return url;
    },
    stats: () => ({
      calls: renderer.info.render.calls, tris: renderer.info.render.triangles, dpr: +dpr.toFixed(2), scale,
      hz: Math.round(1000 / base), tier, drops: +dropRate.toFixed(3),
    }),
    dispose() {
      dead = true;
      window.removeEventListener("ral:tier", onTier);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      world.dispose();
      rt.dispose(); compMat.dispose(); quad.geometry.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
