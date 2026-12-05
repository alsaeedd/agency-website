/**
 * RAL HR page journey world (docs/redesign/v2/RALHR-3D.md). Passed to the shared
 * engine as a JourneyMod, so tiers, damping, composite and loading are the home's.
 * Unlit only: floating glass panels with real RAL HR screenshots, a payslip stack
 * that fans out, the staff app on two phones, a closing arc of report screens.
 * Blender kits (a/monitor, a/phone) replace the procedural bezels when they load.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Lang } from "../i18n";
import type { World, WorldCtx, ScreenRef } from "./world";
import { smooth as pfSm } from "./bus";
import type { JourneyMod } from "./engine";
import { HR_OVERLAYS, HR_STARTS } from "./busHr";
import { clamp01, smooth } from "./bus";

type V3 = [number, number, number];
type Key = [number, V3, V3, number];

/** Camera keys [progress, position, look target, vfov], EN framing (subject right of the copy). */
const KEYS_EN: Key[] = [
  [0.0, [-3.0, 1.0, 9.4], [-1.75, 0.35, 0], 36],
  [0.05, [-1.0, 0.62, 4.3], [-0.2, 0.42, 0], 38],
  [0.1, [0, 0.45, 1.2], [0, 0.45, -4], 50],
  // round 2: panel rests stand 25% further back so the monitor clears the copy column at 1440
  // (it ran under the copy on run, wps, sio, eos) and no longer touches the edges at 390
  [0.15, [0.98, 0.89, -7.6], [0.1, 0.45, -14], 38],
  [0.2, [3.3, 1.8, -12.4], [0, 0.2, -21], 44],
  // merge fix: the payslips rest opens to fov 48 (was 40) so the open fan clears the right edge and the rail at 1440
  // (phones keep their framing: hrPortrait fits the stage width from the fov)
  [0.29, [2.9, 1.8, -19.4], [0, 0.3, -26], 48],
  [0.335, [0, 2.8, -28.6], [0, 0.3, -37], 46],
  [0.41, [-1.0, 0.89, -33.6], [0, 0.45, -40], 38],
  [0.46, [2.1, 1.1, -41.6], [0, 0.3, -50], 46],
  [0.53, [1.0, 0.89, -47.6], [0, 0.45, -54], 38],
  [0.575, [-2.7, 1.3, -55.6], [0, 0.3, -64], 46],
  [0.645, [-0.88, 0.95, -61.6], [0, 0.45, -68], 38],
  [0.69, [2.5, 1.1, -69.6], [0, 0.3, -78], 46],
  [0.77, [1.38, 1.06, -77.2], [0, 0.6, -82.5], 40],
  [0.82, [0, 2.3, -82.6], [0, 0.6, -92], 46],
  // end: the arc sits higher and smaller so the centred closing copy reads on the floor, not on the screens
  // round 3: look target dropped and the rest pulled back 1.4 so the arc rides above the copy at 1440
  [0.89, [0, 1.8, -86.4], [0, 0.4, -101], 44],
  [0.94, [0, 1.3, -88.2], [0, -0.35, -102], 42],
  [1.0, [0, 2.3, -84.8], [0, 0.0, -102], 46],
];

/** Composite mood per scene [keyX, keyY, strength, tintR, tintG, tintB]. */
const MOOD = [
  [0, 1, 0.35, 1.0, 0.97, 1.06], [-0.6, 0.6, 0.5, 0.97, 0.96, 1.08], [0.7, 0.5, 0.5, 1.1, 0.98, 0.92], [-0.7, 0.6, 0.5, 0.95, 1.0, 1.08],
  [0.6, 0.7, 0.45, 1.06, 0.95, 1.04], [-0.6, 0.4, 0.45, 0.94, 1.03, 1.04], [0.7, 0.5, 0.5, 1.08, 1.0, 0.94], [0, 1, 0.3, 0.92, 0.9, 1.0],
];

/** Phone + tablet framing (round 9). Home's fixed step back (x1.825, fov x1.375 at 390) left the one monitor
 *  small in the upper third; past the hero the camera now stands where the monitor (3.2 + bezel) fills 88%
 *  of the stage width. The hero keeps the home pull. Desktop (aspect >= 1.25) is untouched. */
/** Round 11: per-chapter extras on top of the fit, weighted in at each chapter rest (like portrait.ts PF).
 *  dx = slide camera + target sideways (EN sign, mirrored in AR), dy = lift camera + target,
 *  back = extra step back (x distance), fov = extra fov factor. phone: aspect <= 0.52 full, none above 0.62;
 *  tab: aspect 0.62 to 0.9 full, gone by 1.05 (768x1024 = 0.75). Desktop (aspect >= 1.25) never reaches here. */
type HFrame = { dx?: number; dy?: number; back?: number; fov?: number };
// tuned at 390x844 + 768x1024 EN/AR: the fit left each monitor edge to edge (eos cut at the left in EN), the open
// payslip fan ran off both sides, and 768 overflowed every panel; now each subject keeps a margin and sits between
// the top bar and the copy. The end arc wraps the viewer on purpose (wider than the stage on every size).
export const HPF: Record<"phone" | "tab", Record<string, HFrame>> = {
  phone: { run: { back: 0.15 }, slips: { back: 0.5 }, wps: { back: 0.15 }, sio: { back: 0.15 }, eos: { back: 0.15, dx: -0.3 }, app: { back: 0.15 } },
  tab: { run: { back: 0.35 }, slips: { back: 0.3 }, wps: { back: 0.35 }, sio: { back: 0.35 }, eos: { back: 0.35, dx: -0.3 }, app: { back: 0.35 }, end: { back: 0.2 } },
};
if (typeof location !== "undefined" && /[?&]jdebug/.test(location.search)) (window as unknown as { __hpf: unknown }).__hpf = HPF;

export function hrPortrait(p: number, P: THREE.Vector3, L: THREE.Vector3, fov: number, aspect: number, dir = 1): number {
  const portrait = Math.min(1.5, Math.max(0, 1.25 / aspect - 1));
  if (portrait <= 0) return fov;
  const dist = P.distanceTo(L);
  const near = dist >= 14 ? 0 : dist <= 9 ? 1 : (14 - dist) / 5;
  const b = pfSm(0.03, 0.1, p);
  let f = fov * (1 + (0.25 - 0.13 * b) * portrait);
  const ph = clamp01((0.62 - aspect) / 0.1), tb = (1 - ph) * clamp01((1.05 - aspect) / 0.15);
  let dBack = 0, dLift = 0;
  for (const o of HR_OVERLAYS) {
    const w0 = smooth(o.in, o.rest - 0.008, p) * (1 - smooth(o.rest + 0.008, o.out, p));
    if (w0 <= 0) continue;
    for (const [t, wt] of [[HPF.phone, ph], [HPF.tab, tb]] as const) {
      const fr = t[o.key], w = w0 * wt;
      if (!fr || w <= 0) continue;
      if (fr.fov) f *= 1 + fr.fov * w;
      if (fr.dx) { P.x += fr.dx * dir * w; L.x += fr.dx * dir * w; }
      if (fr.back) dBack += fr.back * w;
      if (fr.dy) dLift += fr.dy * w;
    }
  }
  const fit = 1.9 / (Math.tan((f * Math.PI) / 360) * aspect);
  const k = (1 + 0.55 * portrait) * (1 - b) + Math.max(1, fit / dist) * b;
  P.sub(L).multiplyScalar(1 + (k - 1) * near).add(L);
  // round 10: on phones the monitor sat high over an empty floor band above the copy. Past the hero the camera and
  // its target rise together (a pure shift, same angle), so the monitor sits lower in the frame; tablets keep their
  // framing (the shift is gone by portrait 0.7)
  const dy = 0.4 * b * Math.min(1, Math.max(0, (portrait - 0.7) / 0.8));
  if (dy > 0) { P.y += dy; L.y += dy; }
  if (dBack) P.sub(L).multiplyScalar(1 + dBack).add(L);
  if (dLift) { P.y += dLift; L.y += dLift; }
  return f;
}

export function hrMod(lang: Lang): JourneyMod {
  const sx = lang === "ar" ? -1 : 1;
  // round 4: the Arabic chapter copy sets wider, so on the WPS and end of service rests the camera stands
  // 1.2 further back in AR (the monitor corner touched the copy at 1440); EN framing is unchanged
  const back = (p: number) => (sx < 0 && (p === 0.41 || p === 0.645) ? 1.2 : 0);
  const keys = KEYS_EN.map(([p, a, b, f]) => [p, [a[0] * sx, a[1], a[2] + back(p)], [b[0] * sx, b[1], b[2]], f] as Key);
  // round 10: no scope orbit on the HR payslips rest (it only swayed the slips fan sideways and kept the canvas redrawing)
  return { buildWorld: buildWorldHr, keys, overlays: HR_OVERLAYS, sceneStarts: HR_STARTS, mood: MOOD, kits: ["a/monitor", "a/phone", "b/phones"], portrait: (p, P, L, f, a) => hrPortrait(p, P, L, f, a, sx), orbit: false };
}

const COL = {
  fog: new THREE.Color("#140b26"),
  floor: new THREE.Color("#0e0819"),
  line: new THREE.Color("#a78bfa"),
  glow: new THREE.Color("#7c3aed"),
  body: new THREE.Color("#120c20"),
  rim: new THREE.Color("#a78bfa"),
};

const SCREEN_VS = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const SCREEN_FS = /* glsl */ `
  #include <fog_pars_fragment>
  uniform sampler2D map;
  uniform float uHas, uScale, uPower;
  uniform float uRad, uIn, uAsp, uSx;
  varying vec2 vUv;
  void main() {
    vec3 c;
    // phones: the shot sits inside a rounded screen with a thin black glass border (uRad/uIn in plane-height units)
    vec2 hs = vec2(uAsp * 0.5, 0.5), q = (vUv - 0.5) * vec2(uAsp, 1.0);
    if (uRad > 0.0 && length(max(abs(q) - hs + uRad, 0.0)) - uRad > 0.0) discard;
    vec2 st = 0.5 + (vUv - 0.5) / (1.0 - 2.0 * uIn / vec2(uAsp, 1.0));
    st.x = 0.5 + (st.x - 0.5) * uSx;

    if (uHas > 0.5) c = texture2D(map, vec2(st.x, (1.0 - clamp(st.y, 0.0, 1.0)) * uScale)).rgb;
    else {
      c = mix(vec3(0.012, 0.008, 0.03), vec3(0.05, 0.025, 0.1), vUv.y);
      float row = floor((1.0 - vUv.y) * 11.0);
      float w = 0.25 + 0.5 * fract(sin(row * 12.9898) * 43758.5453);
      c += step(0.45, fract((1.0 - vUv.y) * 11.0)) * step(0.08, vUv.x) * step(vUv.x, 0.08 + w) * vec3(0.05, 0.035, 0.09);
    }
    if (uIn > 0.0) {
      float ri = max(uRad - uIn, 0.0);
      c = mix(c, vec3(0.004, 0.003, 0.01), smoothstep(-0.002, 0.002, length(max(abs(q) - hs + uIn + ri, 0.0)) - ri));
    }
    vec2 e = min(vUv, 1.0 - vUv);
    c *= mix(0.72, 1.0, smoothstep(0.0, 0.03, min(e.x, e.y)));
    c += smoothstep(0.22, 0.0, abs(vUv.x * 0.8 - vUv.y + 0.35)) * 0.03;
    c = mix(vec3(0.006, 0.004, 0.014), c, uPower);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
const FLOOR_VS = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec3 vW;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vec4 mvPosition = viewMatrix * w;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FLOOR_FS = /* glsl */ `
  #include <fog_pars_fragment>
  uniform vec3 uCol, uLine, uGlow;
  uniform vec2 uPools[9];
  varying vec3 vW;
  void main() {
    vec2 q = vW.xz * 0.5;
    vec2 g = abs(fract(q - 0.5) - 0.5) / max(fwidth(q), vec2(1e-4));
    float line = 1.0 - min(min(g.x, g.y), 1.0);
    float pool = 0.0;
    for (int i = 0; i < 9; i++) { vec2 d = vW.xz - uPools[i]; pool += exp(-dot(d, d) * 0.09); }
    vec3 c = uCol + uLine * line * 0.09 * (0.4 + pool) + uGlow * pool * 0.16;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;

function glowTex() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(180,80,255,0.55)");
  r.addColorStop(0.45, "rgba(124,58,237,0.18)");
  r.addColorStop(1, "rgba(12,7,21,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Panel { group: THREE.Group; screen: THREE.Mesh; body: THREE.Object3D[]; ref: ScreenRef; W: number; H: number; kind: "monitor" | "phone"; model?: number }
interface Station { group: THREE.Group; a: number; b: number; refs: ScreenRef[]; on: number }

export function buildWorldHr(ctx: WorldCtx): World {
  const { tier, lang } = ctx;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(COL.fog, 10, 30); // start pushed back from 7: nearby outlines and letters stay crisp, far cut unchanged
  const screens: ScreenRef[] = [];
  const panels: Panel[] = [];
  const stations: Station[] = [];
  const shotDims = new Map<string, [number, number]>();
  const disp: { dispose(): void }[] = [];
  let showAllOn = false;

  const halo = glowTex();
  const haloMat = new THREE.MeshBasicMaterial({ map: halo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const bodyMat = new THREE.MeshBasicMaterial({ color: COL.body });
  const rimMat = new THREE.LineBasicMaterial({ color: COL.rim, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
  const plane = new THREE.PlaneGeometry(1, 1);
  disp.push(halo, haloMat, bodyMat, rimMat, plane);

  const screenMat = (slot: string, aspect: number) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: null }, uHas: { value: 0 }, uScale: { value: 1 }, uPower: { value: 0 },
        uRad: { value: 0 }, uIn: { value: 0 }, uAsp: { value: aspect }, uSx: { value: 1 } },
      vertexShader: SCREEN_VS, fragmentShader: SCREEN_FS, fog: true,
    });
    const ref: ScreenRef = { slot, aspect, mat, scroll: 0 };
    screens.push(ref);
    return ref;
  };
  const fitScale = (ref: ScreenRef) => {
    const d = shotDims.get(ref.slot);
    const u = ref.mat.uniforms;
    u.uAsp.value = ref.aspect;
    if (u.uRad.value > 0) { u.uRad.value = (ref.rad ?? 0.15) * ref.aspect; u.uIn.value = 0.035 * ref.aspect; }
    if (d) { u.uScale.value = Math.min(1, d[0] / ref.aspect / d[1]); u.uSx.value = Math.min(1, (ref.aspect * d[1]) / d[0]); }
  };

  /** A floating glass panel (monitor) or phone with a real screenshot. model: wear S4_P<model> from b/phones
   *  (world.ts PHONE_MODELS) instead of the a/phone kit; rad = that model's screen corner (PHONE_MODELS[model].rad). */
  const device = (kind: "monitor" | "phone", slot: string, W: number, H: number, haloOn = true, model?: number, rad?: number) => {
    const group = new THREE.Group();
    const ref = screenMat(slot, W / H);
    ref.rad = rad;
    if (kind === "phone") { ref.mat.uniforms.uRad.value = (rad ?? 0.15) * ref.aspect; ref.mat.uniforms.uIn.value = 0.035 * ref.aspect; }
    const screen = new THREE.Mesh(plane, ref.mat);
    screen.scale.set(W, H, 1);
    screen.position.z = 0.051;
    const bw = kind === "phone" ? 0.07 : 0.1;
    const geo = new RoundedBoxGeometry(W + bw * 2, H + bw * 2, 0.1, 3, kind === "phone" ? 0.1 : 0.05);
    const box = new THREE.Mesh(geo, bodyMat);
    const rim = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), rimMat);
    disp.push(geo, rim.geometry);
    group.add(box, rim, screen);
    if (haloOn) {
      const h = new THREE.Mesh(plane, haloMat);
      h.scale.set(W * 1.9, H * 2.1, 1);
      h.position.z = -0.25;
      group.add(h);
    }
    panels.push({ group, screen, body: [box, rim], ref, W, H, kind, model });
    return { group, ref };
  };
  const station = (a: number, b: number) => {
    const group = new THREE.Group();
    group.matrixAutoUpdate = true;
    scene.add(group);
    const st: Station = { group, a, b, refs: [], on: a + 0.03 };
    stations.push(st);
    return st;
  };
  const MW = 3.2, MH = 2.0;

  // S0 hero dashboard, S1 payroll run, S3 WPS, S4 SIO, S5 end of service: one panel each
  const solo: [number, string, number, number, number][] = [
    [0, lang === "ar" ? "hr-ar-dashboard" : "hr-dashboard", -1, 0.13, -1],
    [-14, "hr-payroll-run", 0.05, 0.25, 0.08],
    [-40, "hr-wps", 0.3, 0.5, 0.35],
    [-54, "hr-sio", 0.43, 0.62, 0.48],
    [-68, "hr-eosb", 0.55, 0.75, 0.59],
  ];
  for (const [z, slot, a, b, on] of solo) {
    const st = station(a, b);
    const d = device("monitor", slot, MW, MH);
    d.group.position.set(0, 0.45, z);
    st.group.add(d.group);
    st.refs.push(d.ref);
    st.on = on;
  }

  // S2 payslip stack: seven cards that rise from a flat stack and fan into an arc
  const s2 = station(0.17, 0.39);
  s2.on = 0.2;
  const slipRef = screenMat("hr-payslip", 1.6);
  s2.refs.push(slipRef);
  const CW = 2.0, CH = 1.25, NC = 7;
  const cardGeo = new RoundedBoxGeometry(CW + 0.06, CH + 0.06, 0.03, 2, 0.03);
  disp.push(cardGeo);
  const cards: THREE.Group[] = [];
  for (let i = 0; i < NC; i++) {
    const g = new THREE.Group();
    const back = new THREE.Mesh(cardGeo, bodyMat);
    const face = new THREE.Mesh(plane, slipRef.mat);
    face.scale.set(CW, CH, 1);
    face.position.z = 0.017;
    g.add(back, face);
    s2.group.add(g);
    cards.push(g);
  }
  const s2Halo = new THREE.Mesh(plane, haloMat);
  s2Halo.scale.set(9, 5, 1);
  s2Halo.position.set(0, 0.3, -27.2);
  s2.group.add(s2Halo);

  // S6 staff app: two phones in front of the leave screen
  const s6 = station(0.66, 0.89);
  s6.on = 0.71;
  const PW = 0.92, PH = 1.99;
  const ph1 = device("phone", "hr-mobile-home", PW, PH, false);
  const ph2 = device("phone", "hr-mobile-pay", PW, PH, false, 1, 0.074); // Galaxy S look beside the a/phone iPhone, never two copies
  ph1.group.position.set(-0.72, 0.55, -82);
  ph1.group.rotation.y = 0.2;
  ph2.group.position.set(0.74, 0.5, -82.35);
  ph2.group.rotation.y = -0.2;
  const leave = device("monitor", "hr-leave", MW, MH);
  leave.group.position.set(0, 1.05, -85.6);
  leave.group.scale.setScalar(0.9);
  s6.group.add(ph1.group, ph2.group, leave.group);
  s6.refs.push(ph1.ref, ph2.ref, leave.ref);

  // S7 closing arc of report screens
  const s7 = station(0.8, 1.01);
  s7.on = 0.85;
  const wall = ["hr-people", "hr-org", lang === "ar" ? "hr-dashboard" : "hr-ar-dashboard", "hr-bahrainisation", "hr-payroll"];
  wall.forEach((slot, i) => {
    const a = (i - 2) * 0.33, R = 6.6;
    const d = device("monitor", slot, MW, MH);
    d.group.position.set(Math.sin(a) * R, 0.85 + (i === 2 ? 0.15 : 0), -95.4 - Math.cos(a) * R);
    d.group.rotation.y = -a;
    s7.group.add(d.group);
    s7.refs.push(d.ref);
  });

  // shared floor: faint grid + violet pools under each station
  const floorMat = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uCol: { value: COL.floor }, uLine: { value: COL.line }, uGlow: { value: COL.glow },
      uPools: { value: [[0, -1], [0, -15], [0, -26.5], [0, -41], [0, -55], [0, -69], [0, -83], [0, -101], [0, -94]].map(([x, z]) => new THREE.Vector2(x, z)) },
    },
    vertexShader: FLOOR_VS, fragmentShader: FLOOR_FS, fog: true,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 150), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -1.25, -48);
  floor.updateMatrix();
  floor.matrixAutoUpdate = false;
  scene.add(floor);
  disp.push(floor.geometry, floorMat);

  // dust: one Points draw, slow drift
  const NDUST = tier >= 3 ? 900 : 420;
  const dpos = new Float32Array(NDUST * 3);
  for (let i = 0; i < NDUST; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * 16;
    dpos[i * 3 + 1] = -1 + Math.random() * 5;
    dpos[i * 3 + 2] = 8 - Math.random() * 115;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
  const dustMat = new THREE.PointsMaterial({ size: 0.06, map: halo, color: new THREE.Color("#d1c4e9"), transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);
  disp.push(dustGeo, dustMat);

  const base = stations.map((s) => s.group.position.y);
  const tmp = new THREE.Vector3(), tmpB = new THREE.Box3();

  const update: World["update"] = (p, time) => {
    for (let i = 0; i < stations.length; i++) {
      const s = stations[i];
      const vis = showAllOn || (p >= s.a && p <= s.b);
      if (s.group.visible !== vis) s.group.visible = vis;
      if (!vis) continue;
      s.group.position.y = base[i] + Math.sin(time * 0.6 + i * 1.7) * 0.035;
      const pw = s.on < 0 ? 1 : smooth(s.on, s.on + 0.04, p);
      for (const r of s.refs) r.mat.uniforms.uPower.value = 0.08 + 0.92 * pw;
    }
    // payslips: flat stack, then rise and fan (staggered), then drift apart a little
    if (s2.group.visible) {
      const f = smooth(0.215, 0.285, p), drift = smooth(0.3, 0.36, p);
      for (let i = 0; i < NC; i++) {
        const fi = clamp01(f * 1.5 - (i / (NC - 1)) * 0.5), e = fi * fi * (3 - 2 * fi);
        const u = (i - (NC - 1) / 2) / ((NC - 1) / 2);
        const g = cards[i];
        g.position.set(u * 1.75 * e * (1 + drift * 0.25), -1.05 + i * 0.03 + (1.4 + (1 - u * u) * 0.25 + drift * 0.3) * e, -26 - u * u * 0.6 * e + i * 0.002);
        g.rotation.set(-1.5 * (1 - e), -u * 0.36 * e + (1 - e) * 0.08 * i, -u * 0.07 * e);
      }
    }
    if (s6.group.visible) {
      ph1.group.position.y = 0.55 + Math.sin(time * 0.9) * 0.04;
      ph2.group.position.y = 0.5 + Math.sin(time * 0.9 + 1.4) * 0.04;
    }
    dust.position.y = Math.sin(time * 0.12) * 0.15;
    dust.updateMatrix();
    // portal: a soft flash as the camera passes through the hero screen
    // round 3: the tail is short (ends 0.112) and the chapter-1 copy fade (0.113 to 0.135, busHr run.in) starts only after it
    const fd = p - 0.104;
    world.flash = Math.max(0, 1 - Math.abs(fd) / (fd > 0 ? 0.008 : 0.014)) * 0.55;
  };

  /** Swap a procedural bezel for a Blender kit: fit the kit's screen to the panel's screen. */
  const fit = (pn: Panel, root: THREE.Object3D) => {
    const c = root.clone(true);
    c.updateMatrixWorld(true);
    let scr: THREE.Mesh | null = null;
    c.traverse((o) => { if (!scr && (o as THREE.Mesh).isMesh && /screen/i.test(o.name)) scr = o as THREE.Mesh; });
    if (!scr) return false;
    tmpB.setFromObject(scr);
    const sz = tmpB.getSize(tmp.clone()), ctr = tmpB.getCenter(tmp);
    if (sz.x < 1e-4 || sz.y < 1e-4) return false;
    const s = pn.W / sz.x;
    c.scale.setScalar(s);
    c.position.set(-ctr.x * s, -ctr.y * s, 0.046 - tmpB.max.z * s);
    (scr as THREE.Mesh).visible = false;
    const h = sz.y * s;
    pn.screen.scale.y = h;
    pn.ref.aspect = pn.W / h;
    fitScale(pn.ref);
    for (const b of pn.body) b.visible = false;
    pn.group.add(c);
    return true;
  };

  const world: World = {
    scene, screens, flash: 0, update,
    setShot(slot, tex, w, h) {
      shotDims.set(slot, [w, h]);
      for (const s of screens) if (s.slot === slot) {
        s.mat.uniforms.map.value = tex;
        s.mat.uniforms.uHas.value = 1;
        fitScale(s);
      }
    },
    attachGLB(kind, root) {
      // b/phones holds four models (S4_P0..S4_P3, centred top-level nodes): a phone panel with a model wears that one only
      const multi = kind === "phones";
      const want = kind === "monitor" ? "monitor" : kind === "phone" || multi ? "phone" : null;
      if (!want) return [];
      const touched = new Set<THREE.Object3D>();
      const src = (pn: Panel) => {
        if (!multi) return root;
        const g = new THREE.Group();
        for (const c of root.children) if (c.name.startsWith(`S4_P${pn.model}`)) g.add(c.clone(true));
        return g;
      };
      for (const pn of panels) if (pn.kind === want && (want !== "phone" || multi === (pn.model !== undefined)) && fit(pn, src(pn))) {
        let top: THREE.Object3D = pn.group;
        while (top.parent && top.parent !== scene) top = top.parent;
        touched.add(top);
      }
      return [...touched];
    },
    setTier(t) { dustGeo.setDrawRange(0, Math.round(NDUST * (t >= 3 ? 1 : t === 2 ? 0.7 : 0.45))); },
    showAll(on) { showAllOn = on; },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry && m.geometry !== plane) m.geometry.dispose();
      });
      for (const s of screens) { (s.mat.uniforms.map.value as THREE.Texture | null)?.dispose(); s.mat.dispose(); }
      disp.forEach((d) => d.dispose());
    },
  };
  return world;
}
