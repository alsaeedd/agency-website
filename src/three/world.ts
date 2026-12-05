/**
 * The v2 journey world: eight scene "islands" along one camera rail
 * (PLAYBOOK section 3). Everything is unlit (Basic / matcap / custom shaders),
 * no lights, no shadows. Procedural stand-ins now; Blender GLBs swap in via
 * attachGLB() when public/3d/manifest.json lists them.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Lang } from "../i18n";
import { WEB_RESTS, clamp01, smooth } from "./bus";

/** Camera keys: [progress, position, look target, vertical fov]. */
export const KEYS: [number, [number, number, number], [number, number, number], number][] = [
  [0.0, [0, 1.5, 7.4], [0, 2.05, 0], 38],
  [0.05, [0, 0.8, 4.4], [0, 0.6, -2], 40],
  [0.1, [0, 0.45, 0.4], [0, 0.35, -10], 50],
  [0.16, [0, 0.35, -15], [0, 0.35, -30], 58],
  [0.215, [0.4, 0.5, -33], [0, 0.1, -50], 50],
  [0.25, [-3.6, 1.6, -46.4], [0, 0.15, -55], 42],
  [0.29, [2.7, 1.2, -49.8], [0, 0.3, -55.2], 38],
  [0.325, [0, 0.22, -51.2], [0, 0.15, -55.4], 38],
  [0.352, [0, 0.15, -55.15], [0, 0.15, -60], 48],
  [0.372, [0, 0.55, -58.4], [0, 0.25, -67.5], 44],
  [WEB_RESTS[0], [0.839, 1.0, -60.264], [-2.806, 0.3, -66.914], 38],
  [WEB_RESTS[1], [0.2, 1.25, -52.5], [-0.45, -0.1, -66.6], 38],
  [WEB_RESTS[2], [-0.839, 1.0, -60.264], [2.806, 0.3, -66.914], 38],
  [0.5, [6.2, 0.7, -66.8], [8, -0.1, -78], 42],
  [0.555, [8.6, 0.55, -69.4], [8.3, -0.05, -78], 38],
  [0.59, [11.3, 0.95, -75.6], [8, -0.1, -79], 40],
  [0.615, [8.6, 1.4, -83.2], [3, 0.3, -94], 46],
  [0.665, [2.2, 1.0, -90.4], [2, 0.3, -98], 44],
  [0.705, [-1.3, 0.75, -98.6], [0, 0.2, -110], 46],
  [0.74, [-1.7, 0.95, -107.2], [0, 0.25, -116], 40],
  [0.78, [1.7, 1.0, -106.9], [0.9, 0.25, -116], 38],
  [0.83, [2.6, 2.4, -110.5], [0, 0.2, -122], 40],
  [0.88, [1.0, 6.5, -122], [0, -0.5, -146], 36],
  [0.93, [0.4, 4.2, -150], [0.4, 1.6, -184], 36],
  [0.975, [0, 1.3, -166], [0.6, 1.7, -184], 34],
  [1.0, [0, 1.25, -166.8], [0.6, 1.7, -184], 34],
];

export interface WorldCtx { tier: number; lang: Lang; coarse: boolean; aniso: number }
export interface ScreenRef { slot: string; aspect: number; mat: THREE.ShaderMaterial; scroll: number; rad?: number }

/** The four S4 phone models baked in art/3d/scenes/b/phones.py (S4_P0..S4_P3): body + screen size and screen
 *  corner (rad = shader corner radius / screen width). Shape only, never a brand mark. Keep in sync with MODELS there. */
const R390 = 844 / 390;
export const PHONE_MODELS = [
  { name: "iPhone Pro look (Dynamic Island)", pw: 0.74, ph: 1.6, sw: 0.69, sh: 0.69 * R390, rad: 0.15 },
  { name: "Galaxy S Ultra look (punch-hole, square corners)", pw: 0.76, ph: 1.62, sw: 0.725, sh: 0.725 * R390, rad: 0.074 },
  { name: "Pixel look (punch-hole, camera bar)", pw: 0.74, ph: 1.6, sw: 0.685, sh: 0.685 * R390, rad: 0.173 },
  { name: "Galaxy Z Flip look (open, 22:9)", pw: 0.69, ph: 1.65, sw: 0.645, sh: 0.645 * 2.42, rad: 0.137 },
] as const;
export interface World {
  scene: THREE.Scene;
  screens: ScreenRef[];
  flash: number;
  update(p: number, time: number, vel: number, cam: THREE.PerspectiveCamera): void;
  setShot(slot: string, tex: THREE.Texture, w: number, h: number): void;
  attachGLB(kind: string, root: THREE.Object3D): THREE.Object3D[];
  setTier(t: number): void;
  showAll(on: boolean): void;
  dispose(): void;
}

// ---------- palette (sRGB hex, converted to linear by THREE.Color) ----------
const COL = {
  bg: new THREE.Color("#0c0715"),
  fog: new THREE.Color("#120a21"),
  lav: new THREE.Color("#a78bfa"),
  lavSoft: new THREE.Color("#d1c4e9"),
  vivid: new THREE.Color("#b450ff"),
  mint: new THREE.Color("#4af5c0"),
  deep: new THREE.Color("#160e27"),
  surf: new THREE.Color("#2b1b3d"),
};

// deterministic random so every visit sees the same world
let seed = 1337;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

const FOG_U = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);
const MV = /* glsl */ `
  vec4 mvPosition = vec4(pos, 1.0);
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;
`;
const OUT = /* glsl */ `
  #include <colorspace_fragment>
  #include <fog_fragment>
`;

function shader(o: {
  vs: string; fs: string; u?: Record<string, THREE.IUniform>; add?: boolean; transparent?: boolean;
  side?: THREE.Side; depthWrite?: boolean; clip?: boolean;
}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...FOG_U(), ...(o.u ?? {}) },
    vertexShader: "#include <fog_pars_vertex>\n#include <clipping_planes_pars_vertex>\n" + o.vs,
    fragmentShader: "#include <fog_pars_fragment>\n#include <clipping_planes_pars_fragment>\n" + o.fs,
    fog: true,
    clipping: !!o.clip,
    transparent: o.add || o.transparent || false,
    blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: o.depthWrite ?? !o.add,
    side: o.side ?? THREE.FrontSide,
  });
}

// canvas textures: k draws at k x the logical size (letters, labels and icons stay crisp at DPR 2 to 3); trilinear
// mips + anisotropic filtering (three clamps it to the GPU max) keep them clean when minified or seen at an angle
let TEX_ANISO = 8, TXK = 2;
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true, k = 1) {
  const c = document.createElement("canvas");
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext("2d")!;
  if (k !== 1) g.scale(k, k);
  draw(g);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = TEX_ANISO;
  return t;
}
/** fillText with the alphabetic baseline on a whole device pixel; y is where a "middle" baseline used to sit */
function crispText(g: CanvasRenderingContext2D, s: string, x: number, y: number, k = 1) {
  g.textBaseline = "middle"; const a = g.measureText(s).actualBoundingBoxAscent;
  g.textBaseline = "alphabetic"; const b = g.measureText(s).actualBoundingBoxAscent;
  g.fillText(s, Math.round(x * k) / k, Math.round((y + b - a) * k) / k);
}

const glowTex = () => canvasTex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.25, "rgba(255,255,255,0.45)");
  r.addColorStop(0.6, "rgba(255,255,255,0.08)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});

const matcapTex = () => canvasTex(256, 256, (g) => {
  const base = g.createRadialGradient(118, 104, 10, 128, 128, 128);
  base.addColorStop(0, "#5a4688");
  base.addColorStop(0.45, "#2a1c46");
  base.addColorStop(0.85, "#120b20");
  base.addColorStop(1, "#b9a4ef");
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  const hi = g.createRadialGradient(84, 70, 0, 84, 70, 60);
  hi.addColorStop(0, "rgba(235,225,255,0.85)");
  hi.addColorStop(1, "rgba(235,225,255,0)");
  g.fillStyle = hi; g.fillRect(0, 0, 256, 256);
});

const skyTex = () => canvasTex(4, 256, (g) => {
  const l = g.createLinearGradient(0, 0, 0, 256);
  l.addColorStop(0, "#07040d");
  l.addColorStop(0.5, "#140b26");
  l.addColorStop(0.62, "#1a0f30");
  l.addColorStop(1, "#0b0614");
  g.fillStyle = l; g.fillRect(0, 0, 4, 256);
});

// ---------- shared shaders ----------
const SCREEN_VS = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    ${MV}
    #include <clipping_planes_vertex>
    #include <fog_vertex>
  }`;
const SCREEN_FS = /* glsl */ `
  uniform sampler2D map;
  uniform float uHas, uOff, uScale, uPower;
  uniform float uRad, uIn, uAsp, uSx;
  uniform vec3 uTint;
  varying vec2 vUv;
  void main() {
    #include <clipping_planes_fragment>
    vec3 c;
    // phones: the shot sits inside a rounded screen with a thin black glass border (uRad/uIn in plane-height units)
    vec2 hs = vec2(uAsp * 0.5, 0.5), q = (vUv - 0.5) * vec2(uAsp, 1.0);
    if (uRad > 0.0 && length(max(abs(q) - hs + uRad, 0.0)) - uRad > 0.0) discard;
    vec2 st = 0.5 + (vUv - 0.5) / (1.0 - 2.0 * uIn / vec2(uAsp, 1.0));
    st.x = 0.5 + (st.x - 0.5) * uSx;

    // never black: lit violet glass with a soft skeleton UI until the real screenshot lands, then the shot fades in (uHas 0..1)
    c = mix(vec3(0.03, 0.017, 0.064), vec3(0.068, 0.036, 0.13), vUv.y);
    float row = floor((1.0 - vUv.y) * 11.0);
    float w = 0.25 + 0.5 * fract(sin(row * 12.9898) * 43758.5453);
    float bar = step(0.45, fract((1.0 - vUv.y) * 11.0)) * step(0.08, vUv.x) * step(vUv.x, 0.08 + w);
    c += bar * vec3(0.05, 0.035, 0.09) + step(0.93, vUv.y) * vec3(0.04, 0.02, 0.07);
    if (uHas > 0.0) c = mix(c, texture2D(map, vec2(st.x, uOff + (1.0 - clamp(st.y, 0.0, 1.0)) * uScale)).rgb * uTint, uHas);
    if (uIn > 0.0) {
      float ri = max(uRad - uIn, 0.0);
      c = mix(c, vec3(0.004, 0.003, 0.01), smoothstep(-0.002, 0.002, length(max(abs(q) - hs + uIn + ri, 0.0)) - ri));
    }
    vec2 e = min(vUv, 1.0 - vUv);
    c *= mix(0.72, 1.0, smoothstep(0.0, 0.035, min(e.x, e.y)));
    c += smoothstep(0.22, 0.0, abs(vUv.x * 0.8 - vUv.y + 0.35)) * 0.035;
    c = mix(vec3(0.006, 0.004, 0.014), c, uPower);
    gl_FragColor = vec4(c, 1.0);
    ${OUT}
  }`;

const RIM_VS = /* glsl */ `
  varying vec3 vN; varying vec3 vV; varying float vI;
  void main() {
    vec3 pos = position;
    ${MV}
    mat3 nm = mat3(modelViewMatrix);
    #ifdef USE_INSTANCING
      nm = nm * mat3(instanceMatrix);
      vI = float(gl_InstanceID);
    #else
      vI = 0.0;
    #endif
    vN = normalize(nm * normal);
    vV = normalize(-mvPosition.xyz);
    #include <fog_vertex>
  }`;
const RIM_FS = /* glsl */ `
  uniform vec3 uBase, uRim; uniform float uPow, uGlow, uAlpha;
  varying vec3 vN; varying vec3 vV; varying float vI;
  void main() {
    float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow);
    vec3 c = uBase + uRim * f * uGlow;
    gl_FragColor = vec4(c, clamp(uAlpha + f * 0.6, 0.0, 1.0));
    ${OUT}
  }`;
const rimMat = (base: THREE.Color, rim: THREE.Color, glow = 1, alpha = 1, pow = 2.2) => shader({
  vs: RIM_VS, fs: RIM_FS, transparent: alpha < 1,
  u: { uBase: { value: base }, uRim: { value: rim }, uPow: { value: pow }, uGlow: { value: glow }, uAlpha: { value: alpha } },
});

// ---------- the world ----------
export function buildWorld(ctx: WorldCtx): World {
  seed = 1337;
  const { tier, lang } = ctx;
  const rtl = lang === "ar";
  TEX_ANISO = tier <= 1 ? Math.max(2, ctx.aniso) : 8; TXK = tier >= 3 ? 3 : 2;
  // FogExp2 has no start: begin it 4 units out so nearby outlines and letters stay crisp; the far haze is unchanged
  THREE.ShaderChunk.fog_fragment = THREE.ShaderChunk.fog_fragment.replace("exp( - fogDensity * fogDensity * vFogDepth * vFogDepth )",
    "exp( - fogDensity * fogDensity * max( vFogDepth - 4.0, 0.0 ) * max( vFogDepth - 4.0, 0.0 ) )");
  const scale = tier >= 3 ? 1 : tier === 2 ? 0.6 : 0.4;
  const scene = new THREE.Scene();
  scene.background = skyTex();
  scene.fog = new THREE.FogExp2(COL.fog.getHex(), 0.034);
  const fog = scene.fog as THREE.FogExp2;
  const glow = glowTex();
  const matcap = matcapTex();
  const disposables: { dispose(): void }[] = [glow, matcap, scene.background as THREE.Texture];
  const screens: ScreenRef[] = [];
  if (typeof location !== "undefined" && /[?&]jdebug/.test(location.search)) (window as unknown as { __scr: unknown }).__scr = screens;
  const groups: THREE.Group[] = [];
  const ambient: ((t: number) => void)[] = [];
  const timeU = { value: 0 };
  const velU = { value: 0 };

  const group = (name: string) => { const g = new THREE.Group(); g.name = name; scene.add(g); groups.push(g); return g; };
  const sprite = (parent: THREE.Object3D, color: THREE.Color, x: number, y: number, z: number, sx: number, sy = sx, op = 1) => {
    const m = new THREE.SpriteMaterial({ map: glow, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, fog: false });
    const s = new THREE.Sprite(m);
    s.position.set(x, y, z); s.scale.set(sx, sy, 1);
    parent.add(s);
    return s;
  };
  const matcapMat = (tint = "#ffffff") => new THREE.MeshMatcapMaterial({ matcap, color: new THREE.Color(tint) });
  const screenRef = (slot: string, aspect: number, clip?: THREE.Plane): ScreenRef => {
    const mat = shader({
      vs: SCREEN_VS, fs: SCREEN_FS, side: THREE.DoubleSide, clip: !!clip,
      u: {
        map: { value: null }, uHas: { value: 0 }, uOff: { value: 0 }, uScale: { value: 1 }, uPower: { value: 1 },
        uRad: { value: 0 }, uIn: { value: 0 }, uAsp: { value: aspect }, uSx: { value: 1 },
        // shots never read as white; the light-theme RAL HR UI is pulled down into the violet night
        uTint: { value: slot.startsWith("hr-") ? new THREE.Vector3(0.46, 0.42, 0.56) : new THREE.Vector3(0.88, 0.88, 0.88) },
      },
    });
    if (clip) mat.clippingPlanes = [clip];
    // screens sit 2 mm off their bezel or body: pull them toward the camera in depth so 16/24-bit phone depth buffers
    // never let the body poke through (z-fighting reads as flicker while the camera moves)
    mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -4;
    const r = { slot, aspect, mat, scroll: 0 };
    screens.push(r);
    return r;
  };

  /** Phone screens: rounded corners like the bezel plus a thin black inset, so the shot never pokes past the frame. */
  const roundScreen = (r: ScreenRef) => {
    const u = r.mat.uniforms;
    u.uAsp.value = r.aspect; u.uRad.value = (r.rad ?? 0.15) * r.aspect; u.uIn.value = 0.035 * r.aspect;
  };
  // ---- devices (procedural stand-ins; GLBs replace the body) ----
  interface Device { kind: "laptop" | "phone" | "phoneA"; group: THREE.Group; proc: THREE.Group; screen: ScreenRef; clip?: THREE.Plane; lid?: THREE.Object3D }
  const devices: Device[] = [];
  const LID_Q = new THREE.Quaternion(-0.83, 0, 0, 0.56).normalize();
  const laptop = (slot: string, clip?: THREE.Plane): Device => {
    const g = new THREE.Group(), proc = new THREE.Group();
    g.add(proc);
    const body = matcapMat("#cfc4ea");
    if (clip) body.clippingPlanes = [clip];
    const base = new THREE.Mesh(new RoundedBoxGeometry(3, 0.14, 2.1, 2, 0.05), body);
    base.position.y = 0.07;
    proc.add(base);
    const lid = new THREE.Group();
    lid.position.set(0, 0.074, -1.03);
    lid.quaternion.copy(LID_Q);
    proc.add(lid);
    const lidBox = new THREE.Mesh(new RoundedBoxGeometry(3, 0.046, 2.06, 2, 0.02), body);
    lidBox.position.set(0, 0.023, 1.03);
    lid.add(lidBox);
    const screen = screenRef(slot, 1.6, clip);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.75), screen.mat);
    sm.rotation.x = Math.PI / 2;
    sm.position.set(0, -0.004, 1.055);
    lid.add(sm);
    const d: Device = { kind: "laptop", group: g, proc, screen, clip, lid };
    devices.push(d);
    return d;
  };
  /** model: an S4 phone model (PHONE_MODELS index); none = the a/phone desk kit's proportions */
  const phone = (slot: string, kind: "phone" | "phoneA" = "phone", model?: number): Device => {
    const g = new THREE.Group(), proc = new THREE.Group();
    g.add(proc);
    const m = model === undefined ? null : PHONE_MODELS[model];
    const [pw, ph, sw, sh] = m ? [m.pw, m.ph, m.sw, m.sh] : [0.76, 1.52, 0.69, 1.47];
    proc.add(new THREE.Mesh(new RoundedBoxGeometry(pw, ph, 0.1, 3, 0.09), matcapMat("#b8a9e0")));
    const screen = screenRef(slot, sw / sh);
    if (m) screen.rad = m.rad;
    roundScreen(screen);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), screen.mat);
    sm.position.z = 0.052;
    proc.add(sm);
    const d: Device = { kind, group: g, proc, screen };
    devices.push(d);
    return d;
  };
  const monitor = (slot: string, w: number, h: number) => {
    const g = new THREE.Group();
    const mat = matcapMat("#a99bd2");
    const bezel = new THREE.Mesh(new RoundedBoxGeometry(w + 0.14, h + 0.14, 0.09, 2, 0.04), mat);
    g.add(bezel);
    const screen = screenRef(slot, w / h);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screen.mat);
    sm.position.z = 0.047;
    g.add(sm);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.16, h * 0.55, 0.06), mat);
    neck.position.set(0, -h * 0.5 - h * 0.2, -0.08);
    g.add(neck);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(w * 0.32, 0.04, 0.5, 1, 0.015), mat);
    foot.position.set(0, -h * 0.5 - h * 0.47, 0.02);
    g.add(foot);
    return { group: g, screen };
  };

  // ---- shared floor: grid + baked-style glow pools + city pulse ----
  const pools = [
    new THREE.Vector4(0, 0, 0, 0.9), new THREE.Vector4(0, 0, -24, 0.5), new THREE.Vector4(0, 0, -54, 0.9),
    new THREE.Vector4(0, 0, -67, 1.0), new THREE.Vector4(8, 0, -78, 0.8), new THREE.Vector4(2, 0, -96, 0.7),
    new THREE.Vector4(0, 0, -116, 0.9), new THREE.Vector4(2.2, 0, -184, 0.0),
  ];
  const floorU = { uPools: { value: pools }, uCity: { value: 0 }, uTime: timeU, uLav: { value: COL.lav }, uMint: { value: COL.mint } };
  const floorMat = (end: boolean) => shader({
      u: floorU, depthWrite: !end,
      vs: /* glsl */ `varying vec3 vW; void main(){ vec3 pos = position; vW = (modelMatrix * vec4(pos,1.0)).xyz; ${MV} #include <fog_vertex>
}`,
      fs: /* glsl */ `
        uniform vec4 uPools[8]; uniform float uCity, uTime; uniform vec3 uLav, uMint;
        varying vec3 vW;
        float grid(vec2 p, float s) { vec2 g = abs(fract(p / s - 0.5) - 0.5) / fwidth(p / s); return 1.0 - min(min(g.x, g.y), 1.0); }
        void main() {
          vec3 c = vec3(0.006, 0.004, 0.012);
          float glow = 0.0;
          for (int i = 0; i < 8; i++) { vec2 d = vW.xz - uPools[i].xz; glow += uPools[i].w * exp(-dot(d, d) / 30.0); }
          float g1 = grid(vW.xz, 2.4), g2 = grid(vW.xz, 12.0);
          c += uLav * (g1 * 0.018 + g2 * 0.035) * (0.4 + glow);
          c += uLav * glow * 0.05;
          float r = length(vW.xz - vec2(0.0, -150.0));
          float wave = exp(-pow(r - fract(uTime * 0.12) * 110.0, 2.0) / 40.0);
          // past the city the floor turns to calm dark gloss: the grid and the city pulse fade out
          float endZ = smoothstep(-158.0, -176.0, vW.z);
          c -= uLav * (g1 * 0.018 + g2 * 0.035) * (0.4 + glow) * endZ * 0.8;
          c += mix(uLav, uMint, 0.55) * (g1 * 0.5 + g2 * 0.8) * uCity * (0.08 + wave * 0.9) * (1.0 - endZ);
          gl_FragColor = vec4(c, 1.0);
          ${OUT}
        }`,
    });
  for (const [z0, z1, end] of [[85, -170, false], [-170, -430, true]] as [number, number, boolean][]) {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(end ? 420 : 260, z0 - z1, 1, 1), floorMat(end));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -2.2, (z0 + z1) / 2);
    scene.add(floor);
  }

  // ---- ambient dust that travels with the camera (one draw call) ----
  {
    const n = Math.round(700 * scale);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = rnd() * 24; pos[i * 3 + 1] = rnd() * 12; pos[i * 3 + 2] = rnd() * 24; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const camU = { value: new THREE.Vector3() };
    const m = shader({
      add: true, u: { uTime: timeU, uCam: camU, uCol: { value: COL.lavSoft } },
      vs: /* glsl */ `uniform float uTime; uniform vec3 uCam; varying float vA;
        void main() {
          vec3 box = vec3(24.0, 12.0, 24.0);
          vec3 pos = mod(position + vec3(uTime * 0.08, uTime * 0.05, uTime * 0.11) - uCam, box) - box * 0.5 + uCam;
          ${MV}
          gl_PointSize = 70.0 / -mvPosition.z;
          vA = smoothstep(11.0, 3.0, length(pos - uCam)) * smoothstep(0.4, 2.0, -mvPosition.z);
          #include <fog_vertex>
        }`,
      fs: /* glsl */ `uniform vec3 uCol; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uCol * smoothstep(0.5, 0.0, d) * vA * 0.35, 1.0); ${OUT} }`,
    });
    const pts = new THREE.Points(geo, m);
    pts.frustumCulled = false;
    scene.add(pts);
    ambient.push(() => { /* camera fed in update */ });
    (pts.userData as { camU: typeof camU }).camU = camU;
    scene.userData.dustCam = camU;
  }

  // ---- kit state: the Blender GLBs (public/3d/a + b) attach into these ----
  const s0proc: THREE.Object3D[] = [];
  let ring1!: THREE.InstancedMesh;
  let ringRR!: Float32Array;
  let kitRing: THREE.InstancedMesh | null = null;
  const ringZ: number[] = [], ringCol: THREE.Color[] = [];
  const tmpC = new THREE.Color();
  const clipInv = new THREE.Plane(new THREE.Vector3(0, 1, 0), 10);
  const wireMats: THREE.LineBasicMaterial[] = [];
  const bpPanels: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; from: THREE.Vector3 }[] = [];
  const BP_CELLS: [number, number][] = [[0, 0], [0.5, 0], [0, 0.3125], [0.5, 0.3125], [0, 0.625], [0.5, 0.625]];
  const BP_FROM = [[-3.4, 1.5, -56], [3.3, 1.7, -56.3], [-4.3, -0.2, -54.6], [4.1, 0.1, -54.8], [-2.2, 2.9, -57.2], [2.1, 3.0, -57.4]]
    .map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const BP_TO = new THREE.Vector3(0, 0.15, -55.42);
  // kit A desk layout (1 unit = 10 cm) scaled into the studio: monitors land at x -3.6 / 0 / 3.6
  const S3 = 0.45;
  // monitor arc [x, z, rotY]: a real triple-monitor setup. Each side screen turns in 0.5 rad about its inner front
  // corner, which sits level with the centre screen's front face and 0.12 out from its edge, so the stands, feet and
  // bezels never cut into each other (monitor box 2.7 x 0.855 deep, local z -0.54..0.315). The side camera rests keep
  // their old offset from these centres. s3Check() below proves the gaps.
  const MON3: [number, number, number][] = [[-2.806, -66.914, 0.5], [0, -67.6, 0], [2.806, -66.914, -0.5]];
  const K3 = (x: number, y: number, z: number) => new THREE.Vector3(x * S3 + 7 * S3, y * S3 - 1.2, z * S3 - 67.6 + 1.6 * S3);
  const monG: THREE.Group[] = [];
  let desk3!: THREE.Mesh, L3!: Device, P3!: Device;
  let nodes5!: THREE.InstancedMesh, icons5!: THREE.InstancedMesh;

  // =========================== S0 THE PROMPT ===========================
  const g0 = group("prompt");
  const burstU = { value: 0 };
  const revealU = { value: 0 };
  let caret: THREE.Mesh;
  let textMat: THREE.ShaderMaterial;
  let glyphs: THREE.Points;
  let sendMat: THREE.MeshBasicMaterial;
  {
    const slab = new THREE.Mesh(new RoundedBoxGeometry(4.7, 0.98, 0.16, 4, 0.08), rimMat(new THREE.Color("#0b0618"), COL.lav, 1.1, 0.92, 2.4));
    slab.position.set(0, 0.35, 0);
    g0.add(slab);
    const edge = new THREE.Mesh(new RoundedBoxGeometry(4.74, 1.02, 0.12, 4, 0.08), rimMat(new THREE.Color("#000000"), COL.vivid, 2.2, 0.0, 5.0));
    edge.position.copy(slab.position).setZ(-0.03);
    (edge.material as THREE.ShaderMaterial).blending = THREE.AdditiveBlending;
    (edge.material as THREE.ShaderMaterial).depthWrite = false;
    g0.add(edge);
    s0proc.push(slab, edge);

    // the prompt text (canvas), revealed like typing, then burst into particles
    const msg = rtl ? "عندي فكرة. تقدرون تبنونها؟" : "I have an idea. Can you build it?";
    const CW = 2048, CH = 256, PW = 3.7, PH = PW * (CH / CW);
    let textW = 0;
    const tex = canvasTex(CW, CH, (g) => {
      g.font = `500 88px Inter, "Segoe UI", system-ui, sans-serif`;
      g.direction = rtl ? "rtl" : "ltr";
      g.textAlign = rtl ? "right" : "left";
      g.fillStyle = "#f2ecff";
      crispText(g, msg, rtl ? CW - 16 : 16, CH / 2 + 4);
      textW = Math.min(CW - 32, g.measureText(msg).width);
    });
    disposables.push(tex);
    const tx = rtl ? 0.32 : -0.32;
    textMat = shader({
      transparent: true, depthWrite: false,
      u: { map: { value: tex }, uReveal: revealU, uFade: { value: 1 }, uRtl: { value: rtl ? 1 : 0 }, uSpan: { value: textW / CW } },
      vs: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; vec3 pos = position; ${MV} #include <fog_vertex>
}`,
      fs: /* glsl */ `uniform sampler2D map; uniform float uReveal, uFade, uRtl, uSpan; varying vec2 vUv;
        void main() {
          vec4 t = texture2D(map, vUv, -0.5); // small negative LOD bias: the letters stay crisp when minified
          float x = uRtl > 0.5 ? (1.0 - vUv.x) : vUv.x;
          float m = step(x, uReveal * uSpan + 0.008);
          gl_FragColor = vec4(t.rgb, t.a * m * uFade);
          ${OUT}
        }`,
    });
    const text = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), textMat);
    text.position.set(tx, 0.35, 0.085);
    g0.add(text);
    caret = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.34), new THREE.MeshBasicMaterial({ color: COL.lav, transparent: true }));
    caret.position.set(0, 0.35, 0.088);
    g0.add(caret);
    (caret.userData as { x0: number; span: number }).x0 = tx + (rtl ? PW / 2 : -PW / 2);
    (caret.userData as { x0: number; span: number }).span = (textW / CW) * PW * (rtl ? -1 : 1);
    // send button
    sendMat = new THREE.MeshBasicMaterial({ color: COL.lav, transparent: true });
    const send = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), sendMat);
    send.position.set(rtl ? -2.0 : 2.0, 0.35, 0.086);
    g0.add(send);
    const arrow = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({
      map: canvasTex(64, 64, (g) => {
        g.strokeStyle = "#0c0715"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round";
        g.beginPath(); g.moveTo(32, 52); g.lineTo(32, 14); g.moveTo(16, 28); g.lineTo(32, 12); g.lineTo(48, 28); g.stroke();
      }, true, TXK), transparent: true,
    }));
    arrow.position.copy(send.position).setZ(0.088);
    g0.add(arrow);

    // glyph particles sampled from the text pixels
    const img = (tex.image as HTMLCanvasElement).getContext("2d")!.getImageData(0, 0, CW, CH).data;
    const cand: number[] = [];
    for (let y = 0; y < CH; y += 2) for (let x = 0; x < CW; x += 2) if (img[(y * CW + x) * 4 + 3] > 150) cand.push(x, y);
    const n = Math.min(Math.round(2600 * scale), cand.length / 2);
    const pos = new Float32Array(n * 3), rr = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const k = Math.floor(rnd() * (cand.length / 2)) * 2;
      pos[i * 3] = tx + (cand[k] / CW - 0.5) * PW;
      pos[i * 3 + 1] = 0.35 + (0.5 - cand[k + 1] / CH) * PH;
      pos[i * 3 + 2] = 0.09;
      rr[i * 4] = rnd(); rr[i * 4 + 1] = rnd(); rr[i * 4 + 2] = rnd(); rr[i * 4 + 3] = rnd();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aR", new THREE.BufferAttribute(rr, 4));
    glyphs = new THREE.Points(geo, shader({
      add: true, u: { uBurst: burstU, uTime: timeU, uA: { value: COL.lavSoft }, uB: { value: COL.vivid }, uC: { value: COL.mint } },
      vs: /* glsl */ `attribute vec4 aR; uniform float uBurst, uTime; varying float vA; varying vec4 vR;
        void main() {
          vec3 pos = position;
          float b = clamp((uBurst - aR.w * 0.3) / 0.7, 0.0, 1.0);
          float e = b * b * (3.0 - 2.0 * b);
          vec3 dir = normalize(aR.xyz - 0.5 + vec3(0.0, 0.0, 0.25));
          pos += dir * sin(e * 3.14159) * (0.5 + aR.y * 0.9);
          float travel = e * e * (16.0 + aR.x * 22.0);
          float ang = travel * 0.22 + aR.y * 6.2832;
          float rad = e * (0.3 + aR.z * 1.9);
          pos += vec3(cos(ang) * rad, sin(ang) * rad * 0.75, -travel);
          ${MV}
          gl_PointSize = (14.0 + aR.z * 26.0) * (0.6 + e * 1.4) / -mvPosition.z;
          vA = smoothstep(0.0, 0.04, uBurst) * (1.0 - smoothstep(0.7, 1.0, e));
          vR = aR;
          #include <fog_vertex>
        }`,
      fs: /* glsl */ `uniform vec3 uA, uB, uC; varying float vA; varying vec4 vR;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          vec3 c = mix(uA, uB, vR.x * 0.8);
          c = mix(c, uC, step(0.94, vR.y));
          gl_FragColor = vec4(c * smoothstep(0.5, 0.05, d) * vA * 1.3, 1.0);
          ${OUT}
        }`,
    }));
    glyphs.frustumCulled = false;
    g0.add(glyphs);

    sprite(g0, COL.vivid, 0, 0.7, -5, 18, 8, 0.55);
    sprite(g0, COL.lav, 0, -1.6, 0.2, 9, 2.2, 0.35);
  }

  // =========================== S1 THINKING (tunnel) ===========================
  const g1 = group("tunnel");
  const pulseU = { value: -8 };
  {
    const n = 40;
    const ring = ring1 = new THREE.InstancedMesh(new THREE.RingGeometry(2.55, 2.62, 128, 1), shader({
      add: true, side: THREE.DoubleSide,
      u: { uTime: timeU, uVel: velU, uPulse: pulseU, uA: { value: COL.lav }, uB: { value: COL.vivid }, uC: { value: COL.mint } },
      vs: /* glsl */ `attribute vec4 aR; varying vec2 vL; varying vec4 vR; varying float vZ;
        void main() { vec3 pos = position; vL = pos.xy; vR = aR;
          vZ = (modelMatrix * instanceMatrix * vec4(pos, 1.0)).z; ${MV} #include <fog_vertex>
}`,
      fs: /* glsl */ `uniform float uTime, uVel, uPulse; uniform vec3 uA, uB, uC; varying vec2 vL; varying vec4 vR; varying float vZ;
        void main() {
          float a = atan(vL.y, vL.x) / 6.2831853 + 0.5;
          float segs = floor(6.0 + vR.x * 26.0);
          float s = fract(a * segs + vR.y + uTime * (vR.z - 0.5) * 0.25);
          float dash = step(0.3 + vR.w * 0.45, s);
          float pulse = exp(-pow((vZ - uPulse) / 2.4, 2.0));
          vec3 c = mix(uA, uB, vR.y) * (0.22 + 1.8 * pulse + uVel * 2.0);
          c = mix(c, uC * (0.6 + pulse * 2.0), step(0.9, vR.x));
          gl_FragColor = vec4(c * dash, 1.0);
          ${OUT}
        }`,
    }), n);
    const rr = new Float32Array(n * 4);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const s = 0.82 + rnd() * 0.36;
      m.compose(new THREE.Vector3(0, 0.35, -7 - i * 0.85), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rnd() * 6.28)), new THREE.Vector3(s, s, 1));
      ring.setMatrixAt(i, m);
      rr.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    }
    ring.geometry.setAttribute("aR", new THREE.InstancedBufferAttribute(rr, 4));
    ringRR = rr;
    g1.add(ring);

    // streaks: data moving forward, stretched by scroll velocity
    const ns = Math.round(320 * scale);
    const sp = new Float32Array(ns * 2 * 3), sr = new Float32Array(ns * 2 * 4), se = new Float32Array(ns * 2);
    for (let i = 0; i < ns; i++) {
      const a = rnd() * 6.283, r = 1.1 + rnd() * 2.2, ph = rnd(), sz = rnd(), c = rnd();
      for (let j = 0; j < 2; j++) {
        const k = i * 2 + j;
        sp.set([Math.cos(a) * r, 0.35 + Math.sin(a) * r, -6], k * 3);
        sr.set([ph, sz, c, rnd()], k * 4);
        se[k] = j;
      }
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    sg.setAttribute("aR", new THREE.BufferAttribute(sr, 4));
    sg.setAttribute("aE", new THREE.BufferAttribute(se, 1));
    const streaks = new THREE.LineSegments(sg, shader({
      add: true, u: { uTime: timeU, uVel: velU, uA: { value: COL.lavSoft }, uC: { value: COL.mint } },
      vs: /* glsl */ `attribute vec4 aR; attribute float aE; uniform float uTime, uVel; varying float vA; varying float vC;
        void main() {
          vec3 pos = position;
          float z = -fract(uTime * (0.05 + aR.y * 0.08) + aR.x) * 36.0;
          pos.z += z + aE * (0.25 + aR.y * 0.5 + uVel * 18.0);
          vA = smoothstep(0.0, 4.0, -z) * smoothstep(36.0, 30.0, -z) * (0.25 + aE * 0.75);
          vC = aR.z;
          ${MV}
          #include <fog_vertex>
        }`,
      fs: /* glsl */ `uniform vec3 uA, uC; varying float vA; varying float vC;
        void main() { gl_FragColor = vec4(mix(uA, uC, step(0.88, vC)) * vA * 0.9, 1.0); ${OUT} }`,
    }));
    streaks.frustumCulled = false;
    g1.add(streaks);

    // node lattice
    const nn = Math.round(1100 * scale);
    const np = new Float32Array(nn * 3), nr = new Float32Array(nn);
    for (let i = 0; i < nn; i++) {
      const a = rnd() * 6.283, r = 1.9 + rnd() * 1.6;
      np.set([Math.cos(a) * r, 0.35 + Math.sin(a) * r, -6 - rnd() * 36], i * 3);
      nr[i] = rnd();
    }
    const ng = new THREE.BufferGeometry();
    ng.setAttribute("position", new THREE.BufferAttribute(np, 3));
    ng.setAttribute("aR", new THREE.BufferAttribute(nr, 1));
    const nodes = new THREE.Points(ng, shader({
      add: true, u: { uTime: timeU, uPulse: pulseU, uA: { value: COL.lav } },
      vs: /* glsl */ `attribute float aR; uniform float uTime, uPulse; varying float vA;
        void main() { vec3 pos = position; ${MV}
          gl_PointSize = (18.0 + aR * 30.0) / -mvPosition.z;
          vA = (0.25 + 0.75 * pow(0.5 + 0.5 * sin(uTime * (0.6 + aR * 2.0) + aR * 40.0), 4.0)) + exp(-pow((pos.z - uPulse) / 2.0, 2.0)) * 1.5;
          #include <fog_vertex>
}`,
      fs: /* glsl */ `uniform vec3 uA; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uA * smoothstep(0.5, 0.0, d) * vA * 0.6, 1.0); ${OUT} }`,
    }));
    nodes.frustumCulled = false;
    g1.add(nodes);
  }

  // =========================== S2 BLUEPRINT TO BUILD ===========================
  const g2 = group("blueprint");
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), -10);
  const asmU = { value: 0 };
  const wireU = { value: 1 };
  const L2 = laptop("palmandplate-desktop-hero", clip);
  const LAP2 = new THREE.Vector3(0, -0.9, -54);
  L2.group.position.copy(LAP2);
  g2.add(L2.group);
  let sweep: THREE.Mesh;
  {
    // wireframe UI panels that converge onto the screen and keyboard
    const lines: number[] = [], from: number[] = [], del: number[] = [];
    const up = new THREE.Vector3(0, 0.928, -0.373), nrm = new THREE.Vector3(0, 0.373, 0.928);
    const sc = LAP2.clone().add(new THREE.Vector3(0, 1.05, -1.42)).addScaledVector(nrm, 0.03);
    const onScreen = (x: number, y: number) => sc.clone().add(new THREE.Vector3(x, 0, 0)).addScaledVector(up, y);
    const seg = (a: THREE.Vector3, b: THREE.Vector3, off: THREE.Vector3, d: number) => {
      lines.push(a.x, a.y, a.z, b.x, b.y, b.z);
      from.push(off.x, off.y, off.z, off.x, off.y, off.z);
      del.push(d, d);
    };
    const rect = (x0: number, y0: number, x1: number, y1: number, inner: number) => {
      const off = new THREE.Vector3(rnd() - 0.5, rnd() - 0.3, rnd() * 0.8).multiplyScalar(9);
      const d = rnd() * 0.45;
      const P = (x: number, y: number) => onScreen(x, y);
      seg(P(x0, y0), P(x1, y0), off, d); seg(P(x1, y0), P(x1, y1), off, d);
      seg(P(x1, y1), P(x0, y1), off, d); seg(P(x0, y1), P(x0, y0), off, d);
      for (let i = 1; i <= inner; i++) {
        const yy = y1 - ((y1 - y0) * i) / (inner + 1);
        seg(P(x0 + 0.06, yy), P(x0 + 0.06 + (x1 - x0 - 0.12) * (0.35 + rnd() * 0.6), yy), off, d);
      }
    };
    rect(-1.36, 0.7, 1.36, 0.84, 0); // nav
    rect(-1.3, 0.05, 0.1, 0.62, 3); // hero copy
    rect(0.2, 0.05, 1.3, 0.62, 0); // hero image
    rect(-1.3, -0.8, -0.5, -0.05, 2);
    rect(-0.4, -0.8, 0.4, -0.05, 2);
    rect(0.5, -0.8, 1.3, -0.05, 2);
    // keyboard grid on the base
    const kOff = () => new THREE.Vector3(rnd() - 0.5, -0.4 - rnd() * 0.4, rnd()).multiplyScalar(7);
    const by = LAP2.y + 0.145;
    for (let r = 0; r < 5; r++) {
      const z = LAP2.z - 0.85 + r * 0.22, o = kOff(), d = 0.2 + rnd() * 0.3;
      seg(new THREE.Vector3(-1.2, by, z), new THREE.Vector3(1.2, by, z), o, d);
    }
    for (let c = 0; c < 13; c++) {
      const x = -1.2 + c * 0.2, o = kOff(), d = 0.2 + rnd() * 0.3;
      seg(new THREE.Vector3(x, by, LAP2.z - 0.85), new THREE.Vector3(x, by, LAP2.z + 0.03), o, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
    geo.setAttribute("aFrom", new THREE.Float32BufferAttribute(from, 3));
    geo.setAttribute("aD", new THREE.Float32BufferAttribute(del, 1));
    const wire = new THREE.LineSegments(geo, shader({
      add: true, u: { uA: asmU, uW: wireU, uTime: timeU, uCol: { value: COL.lav }, uMint: { value: COL.mint } },
      vs: /* glsl */ `attribute vec3 aFrom; attribute float aD; uniform float uA; varying float vK;
        void main() {
          float t = clamp((uA - aD * 0.55) / 0.45, 0.0, 1.0);
          float e = 1.0 - pow(1.0 - t, 3.0);
          vec3 pos = position + aFrom * (1.0 - e);
          vK = e;
          ${MV}
          #include <fog_vertex>
        }`,
      fs: /* glsl */ `uniform float uW, uTime; uniform vec3 uCol, uMint; varying float vK;
        void main() { vec3 c = mix(uCol, uMint, step(0.999, vK) * 0.35) * (0.5 + vK * 0.9); gl_FragColor = vec4(c * uW, 1.0); ${OUT} }`,
    }));
    wire.frustumCulled = false;
    g2.add(wire);
    sweep = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.8), new THREE.MeshBasicMaterial({
      map: glow, color: COL.vivid, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false,
    }));
    sweep.rotation.x = -Math.PI / 2;
    g2.add(sweep);
    sprite(g2, COL.vivid, 0, 0.4, -57, 14, 7, 0.4);
  }

  // =========================== S3 WEBSITES (studio) ===========================
  const g3 = group("websites");
  const webSlots = ["knightsgate-desktop-full", "palmandplate-desktop-full", "kaakbsemsom-desktop-full"];
  const mons: ScreenRef[] = [];
  {
    desk3 = new THREE.Mesh(new RoundedBoxGeometry(11, 0.14, 3.6, 2, 0.06), matcapMat("#4a3a70"));
    desk3.position.set(0, -1.27, -66.9);
    g3.add(desk3);
    webSlots.forEach((slot, i) => {
      const m = monitor(slot, 2.56, 1.6);
      m.group.position.set(MON3[i][0], 0.31, MON3[i][1]);
      m.group.rotation.y = MON3[i][2];
      g3.add(m.group);
      mons.push(m.screen);
      monG.push(m.group);
    });
    // laptop front-left on the desk, phone propped up front-right: both inside the set
    L3 = laptop("custompc-desktop-hero");
    L3.group.position.set(-1.3, -1.2, -65.75);
    L3.group.rotation.y = 0.22;
    L3.group.scale.setScalar(S3);
    g3.add(L3.group);
    P3 = phone("aljawhara-mobile-hero", "phoneA");
    P3.group.position.set(1.7, -0.845, -65.55);
    P3.group.rotation.set(-0.22, -0.18, 0, "YXZ");
    P3.group.scale.setScalar(S3);
    g3.add(P3.group);
    sprite(g3, COL.vivid, 0, 1.0, -71, 22, 9, 0.5);
    sprite(g3, COL.lav, 0, -1.4, -67.6, 14, 2.2, 0.35);
  }
  // S3 guard: no two desk devices may cut into each other. One oriented box per device (its visible meshes in its
  // own frame), gap = clear space between each pair in world units. Dev warns on every kit attach; ?jdebug exposes
  // __s3() for the probe. OBB loads as its own chunk, only on those two paths.
  const s3Debug = import.meta.env.DEV || (typeof location !== "undefined" && /[?&]jdebug/.test(location.search));
  const s3Check = async () => {
    const { OBB } = await import("three/examples/jsm/math/OBB.js");
    g3.updateMatrixWorld(true);
    const inv = new THREE.Matrix4(), m = new THREE.Matrix4();
    const devs: [string, THREE.Object3D][] = [["monL", monG[0]], ["monC", monG[1]], ["monR", monG[2]], ["laptop", L3.group], ["phone", P3.group]];
    const obbs = devs.map(([name, g]) => {
      inv.copy(g.matrixWorld).invert();
      const box = new THREE.Box3(), b = new THREE.Box3();
      g.traverseVisible((o) => {
        const me = o as THREE.Mesh;
        if (!me.isMesh) return;
        if (!me.geometry.boundingBox) me.geometry.computeBoundingBox();
        box.union(b.copy(me.geometry.boundingBox!).applyMatrix4(m.multiplyMatrices(inv, me.matrixWorld)));
      });
      // OBB.applyMatrix4 only translates the centre: place it from the transformed box centre
      const obb = new OBB().fromBox3(box).applyMatrix4(g.matrixWorld);
      obb.center.copy(box.getCenter(new THREE.Vector3()).applyMatrix4(g.matrixWorld));
      return { name, box, obb };
    });
    const out: { a: string; b: string; gap: number }[] = [];
    for (let i = 0; i < obbs.length; i++) for (let j = i + 1; j < obbs.length; j++) {
      const A = obbs[i].obb, B = obbs[j].obb;
      let gap = 0;
      if (!A.intersectsOBB(B)) {
        // grow both boxes until they touch: the growth is the clear gap
        let lo = 0, hi = 4;
        const a = A.clone(), c = B.clone();
        for (let k = 0; k < 14; k++) {
          const e = (lo + hi) / 2;
          a.halfSize.copy(A.halfSize).addScalar(e / 2); c.halfSize.copy(B.halfSize).addScalar(e / 2);
          if (a.intersectsOBB(c)) hi = e; else lo = e;
        }
        gap = +lo.toFixed(3);
      }
      out.push({ a: obbs[i].name, b: obbs[j].name, gap });
      if (import.meta.env.DEV && gap === 0) console.warn(`[S3] ${obbs[i].name} intersects ${obbs[j].name}`);
    }
    const r = (v: THREE.Vector3) => v.toArray().map((x) => +x.toFixed(3));
    return { pairs: out, boxes: obbs.map((o) => ({ name: o.name, min: r(o.box.min), max: r(o.box.max), c: r(o.obb.center), h: r(o.obb.halfSize) })) };
  };
  if (s3Debug && typeof window !== "undefined") (window as unknown as { __s3: unknown }).__s3 = s3Check;

  // =========================== S4 APPS ===========================
  const g4 = group("apps");
  const phones: Device[] = [];
  const dotU = { value: 0 };
  {
    // four different models, one per phone (PHONE_MODELS order): iPhone, Galaxy S, Pixel, Galaxy Z Flip looks
    ["letterlock-mobile-hero", "palmandplate-mobile-hero", "aljawhara-mobile-hero", "hr-mobile-home"].forEach((slot, i) => {
      const d = phone(slot, "phone", i);
      d.group.scale.setScalar(1.55);
      g4.add(d.group);
      phones.push(d);
    });
    const dp = new Float32Array(4 * 3);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
    const dots = new THREE.Points(dg, shader({
      add: true, u: { uTime: timeU, uOn: dotU, uC: { value: COL.mint } },
      vs: /* glsl */ `uniform float uTime, uOn; varying float vA;
        void main() { vec3 pos = position; ${MV}
          float k = fract(uTime * 0.5 + float(gl_VertexID) * 0.27);
          gl_PointSize = (60.0 + 90.0 * k) / -mvPosition.z; vA = (1.0 - k) * uOn;
          #include <fog_vertex>
        }`,
      fs: /* glsl */ `uniform vec3 uC; varying float vA;
        void main() { float d = length(gl_PointCoord - 0.5); float core = smoothstep(0.16, 0.08, d); float ring = smoothstep(0.5, 0.3, d) * 0.5;
          gl_FragColor = vec4(uC * (core + ring * vA) * (0.4 + vA), 1.0); ${OUT} }`,
    }));
    dots.frustumCulled = false;
    g4.add(dots);
    (g4.userData as { dots: Float32Array; dg: THREE.BufferGeometry }).dots = dp;
    (g4.userData as { dots: Float32Array; dg: THREE.BufferGeometry }).dg = dg;
    sprite(g4, COL.vivid, 8, 0, -81, 16, 9, 0.5);
  }

  // =========================== S5 AUTOMATIONS ===========================
  const g5 = group("automation");
  const flowU = { value: 1 };
  const beadU = { value: 0 }, beadAU = { value: 0 };
  let mainCurve!: THREE.CatmullRomCurve3;
  let beadHalo!: THREE.Sprite, beadCore!: THREE.Sprite, beadHit!: THREE.Sprite;
  {
    // x, y, z, icon. Framed from the rest camera: every node sits on the free side, the copy
    // column stays clear. AR mirrors the graph around the rest camera axis.
    const N: [number, number, number, number][] = ([
      [6.9, 3.05, -103.4, 0], [3.15, -1.48, -97.4, 1], [2.62, 2.15, -96.4, 2], [0.85, -1.52, -98.4, 3],
      [1.4, 0.4, -94, 4], [1.0, 1.8, -97, 5], [3.8, -0.5, -96, 6], [4.4, 1.2, -99, 7],
      [2.0, -0.2, -100, 8], [6.4, 0.5, -101, 9], [0.0, 0.9, -103, 6], [4.88, -0.79, -106.4, 1],
    ] as [number, number, number, number][]).map(([x, y, z, ic]) => [rtl ? 2 * (2.2 + 0.026 * (z + 90.4)) - x : x, y, z, ic]);
    // E[0] is the main tube: upper right into the central node (4)
    const E: [number, number][] = [[2, 4], [5, 2], [0, 2], [0, 7], [7, 9], [4, 6], [6, 1], [3, 4], [4, 8], [8, 10], [10, 5], [8, 11], [6, 9], [9, 11]];
    const geo = new RoundedBoxGeometry(0.9, 0.9, 0.24, 3, 0.12);
    const nodes = nodes5 = new THREE.InstancedMesh(geo, rimMat(new THREE.Color("#120a22"), COL.lav, 1.3, 1, 2.0), N.length);
    const icons = icons5 = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.5, 0.5), shader({
      transparent: true, depthWrite: false,
      u: { map: { value: iconAtlas(disposables) }, uCol: { value: COL.lavSoft } },
      vs: /* glsl */ `attribute float aCell; varying vec2 vUv; void main() { vUv = (vec2(mod(aCell, 4.0), 3.0 - floor(aCell / 4.0)) + uv) / 4.0; vec3 pos = position; ${MV} #include <fog_vertex>
}`,
      fs: /* glsl */ `uniform sampler2D map; uniform vec3 uCol; varying vec2 vUv;
        void main() { float a = texture2D(map, vUv).a; gl_FragColor = vec4(uCol, a); ${OUT} }`,
    }), N.length);
    const cells = new Float32Array(N.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    N.forEach(([x, y, z, ic], i) => {
      q.setFromEuler(new THREE.Euler(0, 0.35 - x * 0.04, 0));
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
      nodes.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, y, z).add(new THREE.Vector3(0, 0, 0.13).applyQuaternion(q)), q, new THREE.Vector3(1, 1, 1));
      icons.setMatrixAt(i, m);
      cells[i] = ic;
    });
    icons.geometry.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 1));
    g5.add(nodes, icons);
    const tubes = E.map(([a, b], i) => {
      const A = new THREE.Vector3(...N[a].slice(0, 3) as [number, number, number]);
      const B = new THREE.Vector3(...N[b].slice(0, 3) as [number, number, number]);
      const mid = A.clone().lerp(B, 0.5).add(new THREE.Vector3(0, 0.6 + rnd() * 0.5, 0));
      const cv = new THREE.CatmullRomCurve3([A, mid, B]);
      if (i === 0) mainCurve = cv;
      const t = new THREE.TubeGeometry(cv, 40, i === 0 ? 0.036 : 0.028, 5);
      t.setAttribute("aPh", new THREE.Float32BufferAttribute(new Array(t.attributes.position.count).fill(i * 0.173 % 1), 1));
      t.setAttribute("aMain", new THREE.Float32BufferAttribute(new Array(t.attributes.position.count).fill(i === 0 ? 1 : 0), 1));
      return t;
    });
    const tg = mergeGeometries(tubes)!;
    tubes.forEach((t) => t.dispose());
    const tube = new THREE.Mesh(tg, shader({
      add: true, u: { uTime: timeU, uFlow: flowU, uBead: beadU, uBeadA: beadAU, uA: { value: COL.lav }, uP: { value: COL.lavSoft }, uC: { value: COL.mint } },
      vs: /* glsl */ `attribute float aPh; attribute float aMain; varying vec2 vUv; varying float vPh; varying float vMain;
        void main() { vUv = uv; vPh = aPh; vMain = aMain; vec3 pos = position; ${MV} #include <fog_vertex>
}`,
      fs: /* glsl */ `uniform float uTime, uFlow, uBead, uBeadA; uniform vec3 uA, uP, uC; varying vec2 vUv; varying float vPh; varying float vMain;
        void main() {
          float t = fract(uTime * 0.3 * uFlow + vPh);
          float d = vUv.x - t;
          float pulse = exp(-d * d * 700.0) + exp(-pow(vUv.x - fract(t + 0.5), 2.0) * 700.0) * 0.6;
          // data pulses stay lavender; the one live mint pulse rides the main tube (head + short trail)
          vec3 c = uA * (0.28 + 0.12 * vMain) + uP * pulse * 0.9 * (1.0 - vMain);
          float b = uBead - vUv.x;
          float trail = b >= 0.0 ? exp(-b * 8.0) : 0.0;
          c += uC * vMain * uBeadA * (trail * 0.8 + exp(-b * b * 1400.0) * 1.6);
          gl_FragColor = vec4(c, 1.0);
          ${OUT}
        }`,
    }));
    g5.add(tube);
    beadHalo = sprite(g5, COL.mint, 0, 0, 0, 0.62, 0.62, 0);
    beadCore = sprite(g5, COL.mint, 0, 0, 0, 0.26, 0.26, 0);
    beadHit = sprite(g5, COL.mint, N[4][0], N[4][1], N[4][2] + 0.2, 1.9, 1.9, 0);
    sprite(g5, COL.vivid, 1, 0.5, -97, 20, 10, 0.45);
  }

  // =========================== S6 RAL HR ===========================
  const g6 = group("ralhr");
  const cards: THREE.Mesh[] = [];
  const hrMon = monitor(rtl ? "hr-ar-dashboard" : "hr-payroll-run", 4.0, 2.5);
  hrMon.group.position.set(0, 0.45, -116.4);
  g6.add(hrMon.group);
  const hrPhone = phone("hr-mobile-pay", "phone", 1); // the Galaxy S look, so it never repeats the S3 desk iPhone
  hrPhone.group.position.set(2.55, -0.55, -114.6);
  hrPhone.group.rotation.set(-0.05, -0.38, 0.04);
  hrPhone.group.scale.setScalar(1.25);
  g6.add(hrPhone.group);
  {
    const slots = ["hr-payslip", "hr-wps", "hr-sio", "hr-eosb", "hr-leave", "hr-bahrainisation"].slice(0, tier >= 2 ? 6 : 3);
    slots.forEach((slot) => {
      const s = screenRef(slot, 1.6);
      const c = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), s.mat);
      g6.add(c);
      cards.push(c);
    });
    sprite(g6, COL.vivid, 0, 0.6, -118.5, 20, 10, 0.5);
    sprite(g6, COL.lav, 0, -1.6, -116, 12, 2.2, 0.35);
  }

  // =========================== S7 THE SYSTEM (circuit city) ===========================
  const g7 = group("city");
  const riseU = { value: 0 };
  const railU = { value: 0 };
  const skyU = { value: 0 };
  let logoGlow: THREE.Sprite;
  let logoHolder: THREE.Group;
  let logoProc: THREE.Group;
  let logoMats: THREE.MeshBasicMaterial[] = [];
  {
    const cnt = Math.round(2300 * scale);
    const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), shader({
      u: { uRise: riseU, uTime: timeU, uBody: { value: new THREE.Color("#0f0920") }, uTop: { value: new THREE.Color("#3b2a66") }, uWin: { value: COL.lav }, uMint: { value: COL.mint } },
      vs: /* glsl */ `uniform float uRise; varying vec3 vP; varying vec3 vN; varying float vR; varying float vH;
        float h1(float n) { return fract(sin(n * 91.345) * 47453.12); }
        void main() {
          vec3 o = instanceMatrix[3].xyz;
          float d = length(o.xz - vec2(0.0, -150.0)) / 170.0;
          float r = clamp((uRise * 1.5 - d * 0.9 - h1(float(gl_InstanceID)) * 0.15) / 0.4, 0.0, 1.0);
          r = 1.0 - pow(1.0 - r, 3.0);
          vec3 pos = position; pos.y *= max(r, 0.002);
          vP = (instanceMatrix * vec4(pos, 1.0)).xyz; vN = normal; vR = h1(float(gl_InstanceID) + 7.0); vH = r;
          ${MV}
          #include <fog_vertex>
        }`,
      fs: /* glsl */ `uniform vec3 uBody, uTop, uWin, uMint; uniform float uTime; varying vec3 vP; varying vec3 vN; varying float vR; varying float vH;
        void main() {
          vec3 c = uBody;
          if (vN.y > 0.5) { c = uTop * (0.6 + vR * 0.6); }
          else {
            vec2 w = vec2((vP.x + vP.z) * 2.2, vP.y * 3.2);
            vec2 f = fract(w); vec2 id = floor(w);
            float lit = step(0.72, fract(sin(dot(id + vR * 13.0, vec2(12.99, 78.23))) * 43758.5));
            float win = step(0.25, f.x) * step(f.x, 0.75) * step(0.3, f.y) * step(f.y, 0.7) * lit;
            vec3 wc = mix(uWin, uMint, step(0.93, vR));
            c += wc * win * 0.55 * vH;
            c += uTop * 0.25 * smoothstep(0.6, 0.0, vP.y + 2.2);
          }
          gl_FragColor = vec4(c, 1.0);
          ${OUT}
        }`,
    }), cnt);
    const m = new THREE.Matrix4();
    let k = 0;
    for (let tries = 0; tries < cnt * 6 && k < cnt; tries++) {
      const x = (rnd() - 0.5) * 120, z = 8 - rnd() * 164;
      const corridor = 7.5 + Math.sin(z * 0.08) * 1.5;
      if (Math.abs(x - (z < -70 && z > -86 ? 6 : 0)) < corridor) continue;
      const gx = Math.round(x / 2.4) * 2.4, gz = Math.round(z / 2.4) * 2.4;
      const far = Math.min(1, Math.abs(gx) / 40);
      const h = 0.3 + Math.pow(rnd(), 2.2) * (2 + far * 7);
      const w = 1.2 + rnd() * 0.9;
      m.compose(new THREE.Vector3(gx, -2.2, gz), new THREE.Quaternion(), new THREE.Vector3(w, h, w));
      city.setMatrixAt(k++, m);
    }
    city.count = k;
    city.frustumCulled = false;
    g7.add(city);

    // the path we flew, drawn as a glowing trace
    const pts = KEYS.filter((kk) => kk[0] <= 0.83).map((kk) => new THREE.Vector3(kk[1][0], -1.95, kk[1][2]));
    const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 400, 0.09, 5);
    const rail = new THREE.Mesh(railGeo, shader({
      add: true, u: { uR: railU, uTime: timeU, uA: { value: COL.lav }, uC: { value: COL.mint } },
      vs: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; vec3 pos = position; ${MV} #include <fog_vertex>
}`,
      fs: /* glsl */ `uniform float uR, uTime; uniform vec3 uA, uC; varying vec2 vUv;
        void main() {
          if (vUv.x > uR) discard;
          float head = exp(-pow((vUv.x - uR) * 30.0, 2.0));
          float run = exp(-pow(fract(vUv.x * 3.0 - uTime * 0.25) - 0.5, 2.0) * 60.0);
          gl_FragColor = vec4(uA * 0.9 + uC * (head * 2.0 + run * 0.8), 1.0);
          ${OUT}
        }`,
    }));
    rail.frustumCulled = false;
    g7.add(rail);

    // ---- the end stage, past the city: a calm skyline built from the journey's own objects
    // (laptop, phones, the RAL HR monitor, graph nodes) as soft glowing silhouettes at three depths,
    // mirrored in a dark glossy floor, with the glass RAL mark floating in front ----
    const F = -2.2, sky: THREE.BufferGeometry[] = [];
    const q = new THREE.Quaternion(), eu = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    // k: 0 body (rim lit), 1 screen (soft glow), 2 glow line
    // RoundedBox is non-indexed, the rest is indexed: everything goes non-indexed so they merge
    const piece = (g0: THREE.BufferGeometry, k: number, x: number, y: number, z: number, rx = 0) => {
      const g = g0.index ? g0.toNonIndexed() : g0;
      if (g !== g0) g0.dispose();
      g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(eu.set(rx, 0, 0)), one));
      g.setAttribute("aK", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1));
      return g;
    };
    const place = (list: THREE.BufferGeometry[], x: number, z: number, ry: number) => {
      const mm = new THREE.Matrix4().compose(new THREE.Vector3(rtl ? -x : x, F, z), q.setFromEuler(eu.set(0, rtl ? -ry : ry, 0)), one);
      for (const g of list) sky.push(g.applyMatrix4(mm));
    };
    const mon = (x: number, z: number, w: number, h: number, ry: number) => {
      const st = h * 0.42;
      place([
        piece(new RoundedBoxGeometry(w + 0.3, h + 0.3, 0.24, 2, 0.1), 0, 0, st + h / 2, 0),
        piece(new THREE.PlaneGeometry(w, h), 1, 0, st + h / 2, 0.125),
        piece(new THREE.BoxGeometry(w * 0.06, st + 0.2, 0.18), 0, 0, st / 2, -0.2),
        piece(new RoundedBoxGeometry(w * 0.34, 0.12, h * 0.3, 1, 0.05), 0, 0, 0.06, -0.1),
      ], x, z, ry);
    };
    const lap = (x: number, z: number, w: number, ry: number) => {
      const d = w * 0.68, t = w * 0.025, lt = w * 0.018, a = -0.32;
      const cy = t + (Math.cos(a) * d) / 2, cz = -d / 2 + (Math.sin(a) * d) / 2;
      place([
        piece(new RoundedBoxGeometry(w, t, d, 2, t * 0.4), 0, 0, t / 2, 0),
        piece(new RoundedBoxGeometry(w, d, lt, 2, lt * 0.4), 0, 0, cy, cz, a),
        piece(new THREE.PlaneGeometry(w * 0.9, d * 0.86), 1, 0, cy - Math.sin(a) * (lt / 2 + 0.02), cz + Math.cos(a) * (lt / 2 + 0.02), a),
      ], x, z, ry);
    };
    const phn = (x: number, z: number, h: number, ry: number) => {
      place([
        piece(new RoundedBoxGeometry(h * 0.49, h, h * 0.05, 3, h * 0.022), 0, 0, h / 2, 0),
        piece(new THREE.PlaneGeometry(h * 0.44, h * 0.92), 1, 0, h / 2, h * 0.026 + 0.01),
      ], x, z, ry);
    };
    // near
    lap(-9.8, -197, 7, 0.38);
    phn(8.8, -199, 6, -0.22);
    phn(11.2, -196.5, 4.6, -0.42);
    // middle: the RAL HR monitor, a side monitor and phone, a small graph
    mon(-2.6, -214, 9, 5.6, 0.08);
    mon(17, -212, 6.5, 4, -0.32);
    phn(-14.5, -210, 7, 0.3);
    const NODES: [number, number, number, number][] = [[5.5, 6.4, -209, 1.5], [9.2, 8.8, -214, 1.7], [13.2, 5.6, -210, 1.3], [3.6, 10, -219, 1.4]];
    for (const [x, y, z, s] of NODES) place([piece(new RoundedBoxGeometry(s, s, s * 0.28, 3, s * 0.12), 0, 0, y, 0)], x, z, 0.1);
    const nodeAt = (i: number) => new THREE.Vector3(NODES[i][0] * (rtl ? -1 : 1), F + NODES[i][1], NODES[i][2]);
    for (const [a, b] of [[0, 1], [1, 2], [0, 3], [3, 1]] as [number, number][]) {
      const A = nodeAt(a), B = nodeAt(b), mid = A.clone().lerp(B, 0.5).add(new THREE.Vector3(0, 0.9, 0));
      const t0 = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A, mid, B]), 24, 0.05, 4), t = t0.toNonIndexed();
      t0.dispose();
      t.setAttribute("aK", new THREE.Float32BufferAttribute(new Float32Array(t.attributes.position.count).fill(2), 1));
      sky.push(t);
    }
    // far
    mon(7.5, -238, 16, 9.5, -0.05);
    lap(-19, -234, 12, 0.25);
    const skyGeo = mergeGeometries(sky)!;
    sky.forEach((g) => g.dispose());
    const skyMat = (mirror: boolean) => shader({
      add: mirror,
      u: { uOn: skyU, uMir: { value: mirror ? 1 : 0 }, uBody: { value: new THREE.Color("#0d0819") }, uRim: { value: COL.lav }, uScr: { value: COL.vivid }, uHaze: { value: COL.fog } },
      vs: /* glsl */ `attribute float aK; varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying float vK; varying float vD; varying float vY;
        void main() {
          vUv = uv; vK = aK; vec3 pos = position;
          vY = (modelMatrix * vec4(pos, 1.0)).y;
          ${MV}
          vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz); vD = -mvPosition.z;
          #include <fog_vertex>
        }`,
      fs: /* glsl */ `uniform float uOn, uMir; uniform vec3 uBody, uRim, uScr, uHaze;
        varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying float vK; varying float vD; varying float vY;
        void main() {
          float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6);
          float far = smoothstep(24.0, 80.0, vD);
          vec3 c = uBody + uRim * f * mix(1.1, 0.45, far);
          // screens: a soft violet glow with a faint UI rhythm, a brighter top edge
          float row = floor(vUv.y * 9.0);
          float bar = step(0.5, fract(vUv.y * 9.0)) * step(0.12, vUv.x) * step(vUv.x, 0.4 + 0.45 * fract(row * 0.37));
          vec3 scr = uScr * (0.03 + 0.07 * vUv.y) * (0.85 + 0.25 * bar) + uRim * 0.2 * smoothstep(0.93, 1.0, vUv.y);
          c = mix(c, scr, step(0.5, vK) * step(vK, 1.5));
          c = mix(c, uRim * 0.5, step(1.5, vK));
          c = mix(c, uHaze, far * 0.55);
          c *= uOn;
          if (uMir > 0.5) c *= 0.24 * smoothstep(2.8, 0.0, -2.2 - vY);
          gl_FragColor = vec4(c, 1.0);
          ${OUT}
        }`,
    });
    const skyline = new THREE.Mesh(skyGeo, skyMat(false));
    const mirror = new THREE.Mesh(skyGeo, skyMat(true));
    mirror.scale.y = -1;
    mirror.position.y = 2 * F;
    g7.add(skyline, mirror);

    // the glass RAL mark floats centre-right in front of the skyline (procedural stand-in until logo.glb lands)
    logoHolder = new THREE.Group();
    logoHolder.position.set(rtl ? -2.2 : 2.2, 1.9, -184);
    g7.add(logoHolder);
    logoProc = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({ color: COL.lav, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    logoMats.push(ringMat);
    logoProc.add(new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.06, 8, 120), ringMat));
    const word = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.6), new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false,
      map: canvasTex(512, 180, (g) => {
        g.font = `700 150px Inter, "Segoe UI", system-ui, sans-serif`; g.textAlign = "center";
        g.fillStyle = "#f4efff"; crispText(g, "RAL", 256, 98, TXK);
      }, true, TXK),
    }));
    logoMats.push(word.material as THREE.MeshBasicMaterial);
    logoProc.add(word);
    logoProc.scale.setScalar(0.9);
    logoHolder.add(logoProc);
    logoGlow = sprite(logoHolder, COL.vivid, 0, 0, -1.5, 20, 10, 0);
  }

  // ---- per-device layout state for S4/S6 ----
  const tmpV = new THREE.Vector3();
  const lerp = THREE.MathUtils.lerp;
  let tierNow = tier;
  let showAllOn = false;

  const WIN: [number, number][] = [[-1, 0.17], [0.05, 0.275], [0.17, 0.353], [0.3, 0.535], [0.46, 0.665], [0.565, 0.79], [0.675, 0.93], [0.79, 2]];

  let lastT = -1;
  const update = (p: number, time: number, vel: number, cam: THREE.PerspectiveCamera) => {
    const dt = lastT < 0 ? 0 : Math.min(0.05, Math.max(0, time - lastT));
    lastT = time;
    for (const s of screens) { const u = s.mat.uniforms.uHas; if (u.value > 0 && u.value < 1) u.value = Math.min(1, u.value + dt / 0.4); }
    timeU.value = time;
    velU.value = Math.min(vel, 0.5);
    (scene.userData.dustCam as { value: THREE.Vector3 }).value.copy(cam.position);
    for (let i = 0; i < groups.length; i++) groups[i].visible = showAllOn || (p >= WIN[i][0] && p <= WIN[i][1]);
    L2.group.visible = p <= 0.352 || showAllOn;

    // phones step the camera back (portrait.ts), so the same objects sat deeper in the fog: thin it to match
    fog.density = lerp(0.034, 0.0065, smooth(0.83, 0.93, p)) / (1 + 0.25 * Math.min(1.5, Math.max(0, 1.25 / cam.aspect - 1)));
    floorU.uCity.value = smooth(0.84, 0.95, p) * 0.55;
    pools[7].w = smooth(0.9, 0.98, p) * 1.2;

    // S0
    burstU.value = clamp01((p - 0.03) / 0.12);
    if (typeStart < 0) typeStart = performance.now() / 1000 + 0.5;
    const typed = clamp01((performance.now() / 1000 - typeStart) / 1.7);
    revealU.value = typed;
    textMat.uniforms.uFade.value = 1 - smooth(0.03, 0.055, p);
    const cu = caret.userData as { x0: number; span: number };
    caret.position.x = cu.x0 + cu.span * typed + (rtl ? -0.04 : 0.04);
    (caret.material as THREE.MeshBasicMaterial).opacity = (typed < 1 ? 1 : (Math.sin(time * 6.5) > 0 ? 1 : 0.1)) * (1 - smooth(0.02, 0.04, p));
    sendMat.color.copy(COL.lav).lerp(COL.mint, smooth(0.015, 0.04, p));

    // S1
    pulseU.value = -7 - ((time * 0.35 + p * 6) % 1) * 36;
    if (kitRing && (g1.visible || showAllOn)) {
      for (let i = 0; i < ringZ.length; i++) {
        const pl = Math.exp(-Math.pow((ringZ[i] - pulseU.value) / 2.4, 2));
        kitRing.setColorAt(i, tmpC.copy(ringCol[i]).multiplyScalar(0.3 + 1.8 * pl + velU.value * 2));
      }
      if (kitRing.instanceColor) kitRing.instanceColor.needsUpdate = true;
    }

    // S2: wireframe converge -> solid sweep -> screen on -> flash on the dive
    asmU.value = smooth(0.175, 0.25, p);
    const sw = smooth(0.245, 0.282, p);
    wireU.value = (1 - smooth(0.262, 0.286, p)) * smooth(0.17, 0.19, p);
    clip.constant = lerp(LAP2.y - 0.05, LAP2.y + 2.3, sw);
    sweep.position.set(0, clip.constant, LAP2.z - 0.6);
    (sweep.material as THREE.MeshBasicMaterial).opacity = Math.sin(sw * Math.PI) * 0.9;
    L2.screen.mat.uniforms.uPower.value = smooth(0.268, 0.288, p);
    // kit wire LINES show above the sweep plane, the solid below it
    // after the sweep the kit wires stay on as a faint glowing edge light over the solid laptop
    const wr = smooth(0.283, 0.292, p);
    clipInv.constant = wr > 0 ? 100 : -clip.constant;
    for (const m of wireMats) m.opacity = wr > 0 ? wr * 0.42 : smooth(0.17, 0.215, p) * 0.85;
    // blueprint UI panels float in, then fly into the laptop screen
    if (g2.visible || showAllOn) bpPanels.forEach((b, i) => {
      const k = i / 5;
      const intro = smooth(0.165 + k * 0.02, 0.2 + k * 0.02, p);
      const e = smooth(0.2 + k * 0.012, 0.255 + k * 0.01, p);
      b.m.position.lerpVectors(b.from, BP_TO, e * e);
      b.m.quaternion.copy(cam.quaternion);
      b.m.scale.setScalar(lerp(1.15, 0.3, e));
      b.mat.opacity = intro * (1 - e) * 0.95;
      b.m.visible = showAllOn || b.mat.opacity > 0.003;
    });
    world.flash = smooth(0.338, 0.352, p) * (1 - smooth(0.352, 0.372, p));

    // S3: each monitor scrolls its full-page site while the camera rests on it
    mons.forEach((s, i) => {
      const r = WEB_RESTS[i];
      s.scroll = smooth(r - 0.045, r + 0.035, p);
      s.mat.uniforms.uOff.value = s.scroll * (1 - s.mat.uniforms.uScale.value);
    });

    // S4: fan -> line, notification dots
    const f = smooth(0.515, 0.6, p);
    const dp = (g4.userData as { dots: Float32Array }).dots;
    if (g4.visible || showAllOn) phones.forEach((d, i) => {
      const k = i - 1.5;
      d.group.position.set(8 + lerp(k * 0.55, k * 1.55, f), lerp(-0.2 - Math.abs(k) * 0.12, -0.1, f), -78 + lerp(Math.abs(k) * 0.25, 0, f));
      d.group.rotation.set(0, lerp(-k * 0.12, -0.18, f), lerp(-k * 0.2, 0, f));
      const pm = PHONE_MODELS[i];
      tmpV.set(pm.sw / 2 - 0.07, pm.sh / 2 - 0.06, 0.07).multiplyScalar(1.55).applyEuler(d.group.rotation).add(d.group.position);
      dp.set([tmpV.x, tmpV.y, tmpV.z], i * 3);
      d.screen.scroll = 0;
    });
    if (g4.visible || showAllOn) (g4.userData as { dg: THREE.BufferGeometry }).dg.attributes.position.needsUpdate = true;
    dotU.value = smooth(0.53, 0.56, p);

    // S5: one mint pulse travels the main tube into the central node, which answers with a soft flash
    flowU.value = 1 + Math.min(vel * 3, 2);
    if (g5.visible || showAllOn) {
      const s = (time * 0.32) % 1, u = Math.min(1, s / 0.8);
      const a = smooth(0, 0.05, s) * (1 - smooth(0.78, 0.81, s));
      beadU.value = u;
      beadAU.value = a;
      mainCurve.getPointAt(u, beadCore.position);
      beadHalo.position.copy(beadCore.position);
      beadCore.material.opacity = a;
      beadHalo.material.opacity = a * 0.75;
      beadHit.material.opacity = s > 0.8 ? (1 - (s - 0.8) / 0.2) * 0.5 : 0;
    }

    // S6: real RAL HR screens fan out of the monitor and stack
    const c = smooth(0.735, 0.8, p);
    const pt6 = clamp01((1.05 - cam.aspect) / 0.5);
    cards.forEach((m, i) => {
      const n = cards.length, k = i / Math.max(1, n - 1);
      const t = clamp01(c * 1.25 - k * 0.25);
      const e = 1 - Math.pow(1 - t, 3);
      const fx = lerp(-2.2 - k * 0.95, -1.75 + k * 3.3, pt6), fy = lerp(1.45 - k * 0.2, 2.5 + Math.sin(k * Math.PI) * 0.18, pt6);
      const fz = lerp(-114.9 + k * 0.55, -115.5 + k * 0.3, pt6);
      m.position.set(lerp(0, fx, e), lerp(0.45, fy, e), lerp(-116.35, fz, e));
      m.rotation.set(lerp(0, -0.06, e), lerp(0, lerp(0.42, 0.12, pt6), e), lerp(0, lerp(0.05 - k * 0.04, (0.5 - k) * 0.2, pt6), e));
      m.scale.setScalar(lerp(0.4, lerp(0.8, 0.62, pt6), e));
      m.visible = t > 0.001;
    });

    // S7
    riseU.value = smooth(0.835, 0.95, p);
    railU.value = smooth(0.85, 0.95, p);
    skyU.value = smooth(0.885, 0.955, p);
    const lg = smooth(0.9, 0.975, p), land7 = smooth(1.0, 1.3, cam.aspect);
    // centred on phones; centre-right on desktop (centre-left in AR, mirrored about the end camera axis x 0.55)
    const lx = lerp(0.5, 2.3, land7);
    logoHolder.position.x = rtl ? 1.1 - lx : lx;
    logoHolder.position.y = 1.9 + Math.sin(time * 0.5) * 0.06;
    pools[7].x = logoHolder.position.x;
    logoHolder.scale.setScalar(lerp(0.66, 1, land7) * lerp(0.85, 1, lg));
    logoGlow.material.opacity = lg * 0.72;
    logoMats.forEach((mm) => { mm.opacity = lg * ((mm.userData.op as number) ?? 1); mm.color.setScalar(lerp(0.2, 1, lg)); });
    logoHolder.rotation.y = Math.sin(time * 0.3) * 0.08;
    for (const a of ambient) a(time);
  };

  let typeStart = -1;

  // ---- Blender kits: bake each (meshopt-quantized) mesh into float geometry in the kit root frame ----
  const tmpM = new THREE.Matrix4();
  const comp = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number, c: number) =>
    c === 0 ? a.getX(i) : c === 1 ? a.getY(i) : c === 2 ? a.getZ(i) : a.getW(i);
  // screens: UVs normalised to 0..1 with v up (glTF ships v down), so SCREEN_FS scrolls the right way
  const screenUV = (g: THREE.BufferGeometry) => {
    const uv = g.attributes.uv;
    if (!uv) { ensureUV(g, "xy"); return g; }
    const n = uv.count, a = new Float32Array(n * 2);
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (let i = 0; i < n; i++) { const x = uv.getX(i), y = uv.getY(i); u0 = Math.min(u0, x); u1 = Math.max(u1, x); v0 = Math.min(v0, y); v1 = Math.max(v1, y); }
    for (let i = 0; i < n; i++) { a[i * 2] = (uv.getX(i) - u0) / (u1 - u0 || 1); a[i * 2 + 1] = 1 - (uv.getY(i) - v0) / (v1 - v0 || 1); }
    g.setAttribute("uv", new THREE.BufferAttribute(a, 2));
    return g;
  };
  const bake = (o: THREE.Mesh, root: THREE.Object3D, screen = false) => {
    const src = o.geometry, p = src.attributes.position, n = p.count;
    tmpM.copy(root.matrixWorld).invert().multiply(o.matrixWorld);
    const pos = new Float32Array(n * 3), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(tmpM); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    for (const key of ["uv", "color"]) {
      const at = src.attributes[key];
      if (!at) continue;
      const s = at.itemSize, a = new Float32Array(n * s);
      for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) a[i * s + c] = comp(at, i, c);
      g.setAttribute(key, new THREE.BufferAttribute(a, s));
    }
    if (src.index) g.setIndex(src.index);
    if (screen) screenUV(g);
    g.computeBoundingSphere();
    return g;
  };
  const screenGeo = (src: THREE.BufferGeometry) => screenUV(src.clone());
  interface Part { name: string; mesh: THREE.Mesh; line: boolean }
  const partsOf = (root: THREE.Object3D) => {
    root.updateMatrixWorld(true);
    const out: Part[] = [];
    root.traverse((o) => {
      const line = !!(o as THREE.LineSegments).isLineSegments;
      if ((o as THREE.Mesh).isMesh || line) out.push({ name: o.name || o.parent?.name || "", mesh: o as THREE.Mesh, line });
    });
    return out;
  };
  const fromPart = (pt: Part, root: THREE.Object3D, mat?: THREE.Material, screen = false, geo?: THREE.BufferGeometry) => {
    const g = geo ?? bake(pt.mesh, root, screen), m = mat ?? (pt.mesh.material as THREE.Material);
    const o = pt.line ? new THREE.LineSegments(g, m) : new THREE.Mesh(g, m);
    o.name = pt.name;
    return o;
  };
  const glassy = (m: THREE.Material, op: number, add = false) => {
    const b = m as THREE.MeshBasicMaterial;
    b.transparent = true; b.opacity = op; b.depthWrite = false;
    if (add) b.blending = THREE.AdditiveBlending;
    return b;
  };
  const hideKids = (g: THREE.Object3D) => { for (const c of g.children) c.visible = false; };
  const screensOf = (c: THREE.Object3D, mat: THREE.Material) => c.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && /screen/i.test(m.name)) { m.geometry = screenGeo(m.geometry); m.material = mat; }
  });
  const attachKit = (kind: string, root: THREE.Object3D): THREE.Object3D[] => {
    const parts = partsOf(root);
    const P = (re: RegExp) => parts.find((x) => re.test(x.name));
    switch (kind) {
      case "slab": {
        // deep glass prompt bar + baked glow floor; the typed text, caret and send button stay live
        const s = 4.7 / 3.6, h = new THREE.Group();
        h.position.set(0, 0.35 - 0.41 * s, 0.075 - 0.35 * s);
        h.scale.setScalar(s);
        for (const pt of parts) {
          if (/Text|Caret/.test(pt.name)) continue;
          const m = fromPart(pt, root);
          if (/Floor/.test(pt.name)) { glassy(pt.mesh.material as THREE.Material, 1, true); m.renderOrder = -1; }
          h.add(m);
        }
        sprite(g0, COL.vivid, 0, -0.3, 0.2, 5.4, 0.55, 0.22);
        for (const o of s0proc) o.visible = false;
        g0.add(h);
        return [g0];
      }
      case "tunnel": {
        const rp = P(/Ring/), np = P(/Node/);
        if (!rp || !np) return [];
        const rm = glassy(rp.mesh.material as THREE.Material, 1, true);
        rm.side = THREE.DoubleSide;
        const n = ring1.count;
        const R = new THREE.InstancedMesh(bake(rp.mesh, root), rm, n);
        const pos = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
        for (let i = 0; i < n; i++) {
          ring1.getMatrixAt(i, tmpM);
          tmpM.decompose(pos, q, sc);
          sc.setScalar(sc.x * 2.585);
          R.setMatrixAt(i, tmpM.compose(pos, q, sc));
          ringZ.push(pos.z);
          ringCol.push(ringRR[i * 4] > 0.9 ? COL.mint.clone() : COL.lav.clone().lerp(COL.vivid, ringRR[i * 4 + 1]));
          R.setColorAt(i, ringCol[i]);
        }
        ring1.visible = false;
        g1.add(R);
        kitRing = R;
        const nn = tier >= 3 ? 320 : 180;
        const N = new THREE.InstancedMesh(bake(np.mesh, root), glassy(np.mesh.material as THREE.Material, 1, true), nn);
        for (let i = 0; i < nn; i++) {
          ring1.getMatrixAt(Math.floor(rnd() * n), tmpM);
          tmpM.decompose(pos, q, sc);
          const a = rnd() * 6.283, r = 2.585 * sc.x * (0.97 + rnd() * 0.06);
          pos.set(Math.cos(a) * r, 0.35 + Math.sin(a) * r, pos.z);
          q.identity();
          sc.setScalar(1.3 * (0.6 + rnd() * 0.8));
          N.setMatrixAt(i, tmpM.compose(pos, q, sc));
          N.setColorAt(i, rnd() < 0.03 ? COL.mint : tmpC.copy(COL.lavSoft).multiplyScalar(0.6 + rnd() * 0.8));
        }
        g1.add(N);
        return [g1];
      }
      case "blueprint": {
        const pp = P(/Panel/);
        if (!pp) return [];
        const g = bake(pp.mesh, root), base = pp.mesh.material as THREE.MeshBasicMaterial;
        BP_CELLS.forEach(([ox, oy], i) => {
          const mat = glassy(base.clone(), 0, true);
          mat.side = THREE.DoubleSide;
          if (base.map) { mat.map = base.map.clone(); mat.map.offset.set(ox, oy); }
          const m = new THREE.Mesh(g, mat);
          m.visible = false;
          g2.add(m);
          bpPanels.push({ m, mat, from: BP_FROM[i] });
        });
        return [g2];
      }
      case "laptop": {
        for (const d of devices) {
          if (d.kind !== "laptop") continue;
          const c = root.clone(true);
          const kill: THREE.Object3D[] = [];
          c.traverse((o) => {
            if ((o as THREE.LineSegments).isLineSegments) {
              if (!d.clip) { kill.push(o); return; }
              const lm = new THREE.LineBasicMaterial({ color: COL.lav, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
              lm.clippingPlanes = [clipInv];
              (o as THREE.LineSegments).material = lm;
              wireMats.push(lm);
              return;
            }
            const mesh = o as THREE.Mesh;
            if (!mesh.isMesh) return;
            if (/screen/i.test(mesh.name)) { mesh.geometry = screenGeo(mesh.geometry); mesh.material = d.screen.mat; }
            else if (d.clip) { const mm = (mesh.material as THREE.Material).clone(); mm.clippingPlanes = [d.clip]; mesh.material = mm; }
          });
          for (const o of kill) o.removeFromParent();
          d.proc.visible = false;
          d.group.add(c);
        }
        if (import.meta.env.DEV) void s3Check();
        return [g2, g3];
      }
      case "monitor": {
        monG.forEach((g, i) => {
          const c = root.clone(true);
          screensOf(c, mons[i].mat);
          hideKids(g);
          g.add(c);
          g.position.set(MON3[i][0], -1.2, MON3[i][1]);
          g.rotation.set(0, MON3[i][2], 0);
          g.scale.setScalar(S3);
        });
        if (import.meta.env.DEV) void s3Check();
        return [g3];
      }
      case "desk": {
        const c = root.clone(true);
        c.position.set(0, -1.2, K3(0, 0, 0).z);
        c.scale.set(S3 * 0.6, S3, S3);
        desk3.visible = false;
        g3.add(c);
        return [g3];
      }
      case "phone": {
        const c = root.clone(true);
        screensOf(c, P3.screen.mat);
        P3.proc.visible = false;
        P3.group.add(c);
        if (import.meta.env.DEV) void s3Check();
        return [g3];
      }
      case "phones": {
        // S4: four different models (S4_P0..S4_P3), one per phone, each with its own shot; S6 reuses model 1
        const geo = new Map(parts.map((pt) => [pt, bake(pt.mesh, root, /Screen/.test(pt.name))]));
        const dress = (d: Device, i: number) => {
          const own = parts.filter((pt) => pt.name.startsWith(`S4_P${i}`));
          if (!own.length) return;
          for (const pt of own) d.group.add(fromPart(pt, root, /Screen/.test(pt.name) ? d.screen.mat : undefined, false, geo.get(pt)));
          d.proc.visible = false;
        };
        phones.forEach(dress);
        dress(hrPhone, 1);
        return [g4, g6];
      }
      case "graph": {
        const np = P(/S5_Node/);
        if (!np) return [];
        const n = nodes5.count;
        // lighter glass nodes + bright legible glyphs (the baked glyph colour read as dark blobs)
        const nodeMat = (np.mesh.material as THREE.MeshBasicMaterial).clone();
        nodeMat.color.multiplyScalar(1.9);
        const glyphMat = new THREE.MeshBasicMaterial({ color: COL.lavSoft.clone().multiplyScalar(1.6) });
        disposables.push(nodeMat, glyphMat);
        const node = new THREE.InstancedMesh(bake(np.mesh, root), nodeMat, n);
        const cells = icons5.geometry.attributes.aCell as THREE.BufferAttribute;
        const types = ["Mail", "Chat", "Sheet", "Person"];
        const byType = types.map(() => [] as number[]);
        for (let i = 0; i < n; i++) {
          nodes5.getMatrixAt(i, tmpM);
          node.setMatrixAt(i, tmpM);
          byType[Math.round(cells.getX(i)) % 4].push(i);
        }
        g5.add(node);
        types.forEach((t, k) => {
          const gp = P(new RegExp("Glyph_" + t));
          if (!gp || !byType[k].length) return;
          const im = new THREE.InstancedMesh(bake(gp.mesh, root), glyphMat, byType[k].length);
          byType[k].forEach((i, j) => { nodes5.getMatrixAt(i, tmpM); im.setMatrixAt(j, tmpM); });
          g5.add(im);
        });
        nodes5.visible = false;
        icons5.visible = false;
        return [g5];
      }
      case "ralhr": {
        const dp = P(/S6_Desk/), sp = P(/S6_Monitor_Screen/);
        if (!dp || !sp) return [];
        const s = 4.0 / 1.44, h = new THREE.Group();
        h.position.set(0, 0.45 - 0.74 * s, -116.4 - 0.02 * s);
        h.scale.setScalar(s);
        h.add(fromPart(dp, root), fromPart(sp, root, hrMon.screen.mat, true));
        hideKids(hrMon.group);
        g6.add(h);
        return [g6];
      }
      case "logo": {
        const c = new THREE.Group();
        c.add(root.clone(true));
        const bb = new THREE.Box3().setFromObject(c), s = 6.4 / Math.max(0.01, bb.max.x - bb.min.x);
        c.scale.setScalar(s);
        c.position.copy(bb.getCenter(new THREE.Vector3())).multiplyScalar(-s);
        const mats: THREE.MeshBasicMaterial[] = [];
        c.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mm = (mesh.material as THREE.MeshBasicMaterial).clone();
          mm.transparent = true;
          mesh.material = mm;
          mats.push(mm);
        });
        logoProc.visible = false;
        logoHolder.add(c);
        logoMats = [...mats];
        return [g7];
      }
    }
    return [];
  };

  const world: World = {
    scene, screens, flash: 0, update,
    setShot(slot, tex, w, h) {
      for (const s of screens) if (s.slot === slot) {
        s.mat.uniforms.map.value = tex;
        // fade the shot in over the glass (update() ramps it) instead of a hard swap; a re-set never re-fades
        if (s.mat.uniforms.uHas.value <= 0) s.mat.uniforms.uHas.value = 0.001;
        s.mat.uniforms.uScale.value = Math.min(1, w / s.aspect / h);
        if (s.mat.uniforms.uRad.value > 0) roundScreen(s);
        s.mat.uniforms.uSx.value = Math.min(1, (s.aspect * h) / w); // cover-fit: crop a wide shot, never stretch it
      }
    },
    attachGLB: (kind, root) => attachKit(kind, root),
    setTier(t) {
      tierNow = t;
      const s = t >= 3 ? 1 : t === 2 ? 0.6 : 0.4;
      const g = glyphs.geometry;
      g.setDrawRange(0, Math.round(g.attributes.position.count * Math.min(1, s / scale)));
      void tierNow;
    },
    showAll(on) { showAllOn = on; },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose();
      });
      for (const s of screens) (s.mat.uniforms.map.value as THREE.Texture | null)?.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
  return world;
}

/** GLB screens ship without UVs: project positions onto the screen plane. */
function ensureUV(geo: THREE.BufferGeometry, axes: "xz" | "xy") {
  if (geo.attributes.uv) return;
  const p = geo.attributes.position;
  const n = p.count, uv = new Float32Array(n * 2);
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  const A = (i: number) => p.getX(i), B = (i: number) => (axes === "xz" ? p.getZ(i) : p.getY(i));
  for (let i = 0; i < n; i++) { a0 = Math.min(a0, A(i)); a1 = Math.max(a1, A(i)); b0 = Math.min(b0, B(i)); b1 = Math.max(b1, B(i)); }
  for (let i = 0; i < n; i++) { uv[i * 2] = (A(i) - a0) / (a1 - a0 || 1); uv[i * 2 + 1] = (B(i) - b0) / (b1 - b0 || 1); }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/** 4x4 icon atlas for the automation nodes (generic glyphs, no brand marks). */
function iconAtlas(disp: { dispose(): void }[]) {
  const t = canvasTex(512, 512, (g) => {
    g.strokeStyle = "#fff"; g.fillStyle = "#fff"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round";
    const cell = (i: number, fn: () => void) => { g.save(); g.translate((i % 4) * 128 + 64, Math.floor(i / 4) * 128 + 64); fn(); g.restore(); };
    const rr = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); };
    cell(0, () => { rr(-34, -28, 68, 46, 14); g.beginPath(); g.moveTo(-14, 18); g.lineTo(-22, 34); g.lineTo(4, 18); g.stroke(); }); // chat
    cell(1, () => { rr(-34, -24, 68, 48, 8); g.beginPath(); g.moveTo(-34, -22); g.lineTo(0, 6); g.lineTo(34, -22); g.stroke(); }); // mail
    cell(2, () => { rr(-32, -32, 64, 64, 6); g.beginPath(); g.moveTo(-32, -10); g.lineTo(32, -10); g.moveTo(-32, 12); g.lineTo(32, 12); g.moveTo(-8, -32); g.lineTo(-8, 32); g.stroke(); }); // sheet
    cell(3, () => { g.beginPath(); g.arc(0, -12, 14, 0, 6.283); g.stroke(); g.beginPath(); g.arc(0, 30, 28, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }); // person
    cell(4, () => { rr(-24, -34, 48, 68, 6); g.beginPath(); g.moveTo(-12, -14); g.lineTo(12, -14); g.moveTo(-12, 2); g.lineTo(12, 2); g.moveTo(-12, 18); g.lineTo(4, 18); g.stroke(); }); // invoice
    cell(5, () => { g.beginPath(); g.moveTo(6, -36); g.lineTo(-18, 6); g.lineTo(2, 6); g.lineTo(-6, 36); g.lineTo(20, -8); g.lineTo(0, -8); g.closePath(); g.stroke(); }); // bolt
    cell(6, () => { g.beginPath(); g.arc(0, 0, 32, 0, 6.283); g.stroke(); g.beginPath(); g.moveTo(-14, 0); g.lineTo(-3, 12); g.lineTo(16, -12); g.stroke(); }); // check
    cell(7, () => { rr(-32, -26, 64, 58, 8); g.beginPath(); g.moveTo(-32, -8); g.lineTo(32, -8); g.moveTo(-16, -36); g.lineTo(-16, -18); g.moveTo(16, -36); g.lineTo(16, -18); g.stroke(); }); // calendar
    cell(8, () => { g.beginPath(); g.moveTo(-36, -26); g.lineTo(-24, -26); g.lineTo(-14, 16); g.lineTo(26, 16); g.lineTo(34, -12); g.lineTo(-20, -12); g.stroke(); g.beginPath(); g.arc(-8, 30, 5, 0, 6.283); g.arc(20, 30, 5, 0, 6.283); g.fill(); }); // cart
    cell(9, () => { g.beginPath(); g.moveTo(-24, 16); g.quadraticCurveTo(-24, -30, 0, -30); g.quadraticCurveTo(24, -30, 24, 16); g.lineTo(30, 22); g.lineTo(-30, 22); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 30, 6, 0, Math.PI); g.stroke(); }); // bell
  }, true, TXK);
  disp.push(t);
  return t;
}
