// Kit A proof: loads public/3d/a/*.glb (unlit, baked) with real shots on the screens, one view per scene.
// window.__stats (ready, fps, frames, tris, calls, glbKB, loadMs), __sample(ms) -> fps/p95, __metrics() -> rubric pixels.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const q = new URLSearchParams(location.search);
const VIEW = q.get('view') || 'studio';
const TIER = q.get('tier') === 'mobile' ? 'mobile' : 'desktop';
if (q.has('measure')) document.body.classList.add('clean');
const t0 = performance.now();
const renderer = new THREE.WebGLRenderer({ antialias: TIER === 'desktop', preserveDrawingBuffer: q.has('measure'), powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(+q.get('dpr') || devicePixelRatio, TIER === 'desktop' ? 2 : 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x0c0715);
renderer.localClippingEnabled = true;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 300);
const lens = (mm) => { cam.fov = (2 * Math.atan(12 / mm) * 180) / Math.PI; cam.updateProjectionMatrix(); };
// Portrait: pull the camera back along its view line so the subject still fits the width.
const place = (x, y, z, tgt) => { cam.position.set(x, y, z).sub(tgt).multiplyScalar(Math.max(1, (1.5 / cam.aspect) ** 0.8)).add(tgt); cam.lookAt(tgt); };
addEventListener('resize',() => { renderer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); });

const ktx2 = new KTX2Loader().setTranscoderPath('/3d/basis/').detectSupport(renderer);
const loader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
const [A, SH] = await Promise.all([fetch('/3d/a/assets.json').then((r) => r.json()), fetch('/shots/manifest.json').then((r) => r.json())]);
let glbBytes = 0;
const glb = (name) => { glbBytes += A.assets[name].bytes[TIER]; return loader.loadAsync(A.assets[name].files[TIER]).then((g) => g.scene); };
const ADD = THREE.AdditiveBlending;
const meshOf = (root, name) => { const o = root.getObjectByName(name); return o?.isMesh || o?.isLine ? o : o?.children.find((c) => c.isMesh || c.isLine); };

// ---- real screenshots on screens (tall shots scroll) ----
const texLoader = new THREE.TextureLoader();
const scrollers = [];
async function screen(root, mesh, id, want = 1024) {
  const im = SH.images.find((i) => i.id === id) || SH.images.find((i) => i.kind === (id.includes('mobile') ? 'mobile' : 'desktop'));
  const vs = im.variants.filter((v) => v.format === 'webp').sort((a, b) => a.w - b.w);
  const v = vs.find((x) => x.w >= want) || vs.at(-1);
  const t = await texLoader.loadAsync(v.path);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = meshOf(root, mesh);
  const aspect = A.assets[Object.keys(A.assets).find((k) => A.assets[k].screens?.some((s) => s.mesh === mesh))].screens.find((s) => s.mesh === mesh).aspect;
  const vis = v.w / aspect / v.h;
  if (vis < 0.97) { t.repeat.set(1, vis); scrollers.push({ t, max: 1 - vis, phase: Math.random() * 6 }); }
  m.material = new THREE.MeshBasicMaterial({ map: t, color: 0xe6e6e6 });
  return m;
}

// ---- atmosphere helpers ----
function radial(stops, size = 128) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [p, col] of stops) gr.addColorStop(p, col);
  g.fillStyle = gr;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const GLOW = radial([[0, 'rgba(180,80,255,0.5)'], [0.35, 'rgba(120,60,210,0.16)'], [1, 'rgba(0,0,0,0)']]);
const DOT = radial([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(209,196,233,0.6)'], [1, 'rgba(0,0,0,0)']], 32);
function glow(pos, sx, sy = sx, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, blending: ADD, depthWrite: false, transparent: true, opacity, fog: false }));
  s.position.set(...pos);
  s.scale.set(sx, sy, 1);
  s.renderOrder = -5;
  scene.add(s);
  return s;
}
function dust(n, [x0, y0, z0], [x1, y1, z1], size, opacity = 0.5) {
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.set([x0 + Math.random() * (x1 - x0), y0 + Math.random() * (y1 - y0), z0 + Math.random() * (z1 - z0)], i * 3);
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size, map: DOT, color: 0xb9a6ee, blending: ADD, depthWrite: false, transparent: true, opacity }));
  scene.add(pts);
  return pts;
}
const tick = [];

// ---- views ----
async function viewSlab() {
  const s = await glb('slab');
  scene.add(s);
  scene.fog = new THREE.Fog(0x0c0715, 5, 16);
  const floor = meshOf(s, 'Slab_Floor');
  floor.material.depthWrite = false;
  floor.renderOrder = -3;
  const refl = new THREE.Group();
  for (const n of ['Slab', 'Slab_Caret']) {
    const m = meshOf(s, n).clone();
    m.material = m.material.clone();
    Object.assign(m.material, { transparent: true, opacity: n === 'Slab' ? 0.09 : 0.25, blending: ADD, depthWrite: false });
    m.renderOrder = -2;
    refl.add(m);
  }
  refl.scale.y = -1;
  scene.add(refl);
  // typed prompt on Slab_Text
  const c = Object.assign(document.createElement('canvas'), { width: 1400, height: 100 });
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const txt = meshOf(s, 'Slab_Text');
  txt.material = new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: ADD, depthWrite: false });
  const caret = meshOf(s, 'Slab_Caret');
  const cx = caret.position.x;
  const PROMPT = 'Build me a business';
  let shown = -1;
  tick.push((t) => {
    const n = Math.min(PROMPT.length, Math.max(0, Math.floor((t - 0.6) * 11)));
    if (n !== shown) {
      shown = n;
      g.clearRect(0, 0, 1400, 100);
      g.font = '500 60px Inter, system-ui, sans-serif';
      g.fillStyle = '#ece6fb';
      g.textBaseline = 'middle';
      g.fillText(PROMPT.slice(0, n), 8, 52);
      tex.needsUpdate = true;
      caret.position.x = cx + 0.03 + ((g.measureText(PROMPT.slice(0, n)).width + 10) / 1400) * 2.8;
      refl.children[1].position.x = caret.position.x;
    }
    caret.visible = refl.children[1].visible = n < PROMPT.length || Math.floor(t * 1.9) % 2 === 0;
  });
  glow([0, 0.5, -2.2], 9, 4.5, 0.35);
  glow([0, 0.05, 0.2], 6, 1.2, 0.35);
  dust(450, [-5, 0, -4], [5, 3, 2], 0.025, 0.45);
  dust(14, [-2.5, 0.2, 2.4], [2.5, 1.6, 3.2], 0.12, 0.18); // foreground bokeh
  lens(35);
  cam.position.set(1.4, 0.9, 4.1);
  const tgt = new THREE.Vector3(0, 0.36, 0);
  tick.push((t) => place(1.4 + Math.sin(t * 0.25) * 0.35, 0.9, 4.1, tgt));
}

async function viewTunnel() {
  const k = await glb('tunnel');
  scene.fog = new THREE.Fog(0x0c0715, 4, 34);
  const ring = meshOf(k, 'Tunnel_Ring'), node = meshOf(k, 'Tunnel_Node');
  k.updateMatrixWorld(true);
  const geo = (o) => o.geometry.clone().applyMatrix4(o.matrixWorld); // meshopt quantization keeps scale on the node
  const mat = (src) => Object.assign(src.material.clone(), { blending: ADD, transparent: true, depthWrite: false });
  const R = 120, NN = 360, m4 = new THREE.Matrix4(), qz = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  const rings = new THREE.InstancedMesh(geo(ring), mat(ring), R);
  const radius = [];
  for (let i = 0; i < R; i++) {
    radius[i] = 2.4 + (Math.random() - 0.5) * 0.7;
    qz.setFromAxisAngle(Z, Math.random() * Math.PI * 2);
    rings.setMatrixAt(i, m4.compose(new THREE.Vector3(0, 0, -i * 0.5), qz, new THREE.Vector3(radius[i], radius[i], 1)));
    rings.setColorAt(i, new THREE.Color(0.5, 0.5, 0.5));
  }
  scene.add(rings);
  const nodes = new THREE.InstancedMesh(geo(node), mat(node), NN);
  const P = [];
  for (let j = 0; j < NN; j++) {
    const i = Math.floor(Math.random() * R), a = Math.random() * Math.PI * 2;
    const p = new THREE.Vector3(Math.cos(a) * radius[i], Math.sin(a) * radius[i], -i * 0.5);
    P.push({ p, i, a });
    nodes.setMatrixAt(j, m4.makeTranslation(p.x, p.y, p.z));
    nodes.setColorAt(j, j % 53 === 7 ? new THREE.Color(0.32, 1.25, 0.82) : new THREE.Color(1, 1, 1));
  }
  scene.add(nodes);
  const seg = [];
  for (const u of P) for (const v of P) if (v.i > u.i && v.i - u.i <= 2 && Math.abs(Math.atan2(Math.sin(v.a - u.a), Math.cos(v.a - u.a))) < 0.35) seg.push(...u.p.toArray(), ...v.p.toArray());
  const lat = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(seg, 3)),
    new THREE.LineBasicMaterial({ color: 0x5a3f9c, transparent: true, opacity: 0.45, blending: ADD, depthWrite: false }));
  scene.add(lat);
  const c = new THREE.Color();
  tick.push((t) => {
    const head = (t * 9) % 75;
    for (let i = 0; i < R; i++) {
      const d = i * 0.5 - head, b = 0.32 + 1.3 * Math.exp(-d * d * 0.6) + 0.5 * Math.exp(-((i * 0.5 - ((head + 37) % 75)) ** 2) * 0.6);
      rings.setColorAt(i, c.setRGB(b, b, b));
    }
    rings.instanceColor.needsUpdate = true;
    cam.position.set(Math.sin(t * 0.3) * 0.35, Math.cos(t * 0.23) * 0.25, 2 - ((t * 2.2) % 22));
    cam.lookAt(Math.sin(t * 0.3 + 0.6) * 0.5, 0, cam.position.z - 8);
  });
  lens(24);
  dust(300, [-2, -2, -40], [2, 2, 2], 0.02, 0.35);
}

async function viewBlueprint() {
  const [lap, bp] = await Promise.all([glb('laptop'), glb('blueprint')]);
  scene.add(lap);
  scene.fog = new THREE.Fog(0x0c0715, 9, 30);
  await screen(lap, 'Laptop_Screen', 'earningsync-desktop-hero', 2048);
  const solid = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), wire = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  lap.traverse((o) => {
    if (!o.material) return;
    if (/Wire/.test(o.name) || o.isLine) o.material = new THREE.LineBasicMaterial({ color: 0xb59cff, transparent: true, opacity: 0.9, blending: ADD, depthWrite: false, clippingPlanes: [wire] });
    else o.material.clippingPlanes = [solid];
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.6), new THREE.MeshBasicMaterial({ color: 0x8a5cf0, transparent: true, opacity: 0.07, blending: ADD, depthWrite: false, side: THREE.DoubleSide }));
  sheet.rotation.y = Math.PI / 2;
  sheet.position.y = 1;
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 2.6), new THREE.MeshBasicMaterial({ color: 0xd1c4e9, transparent: true, opacity: 0.8, blending: ADD, depthWrite: false, side: THREE.DoubleSide }));
  edge.position.y = 1;
  scene.add(sheet, edge);
  const panel = meshOf(bp, 'Blueprint_Panel');
  const cells = A.assets.blueprint.cells;
  for (let k = 0; k < 12; k++) {
    const p = panel.clone();
    const map = panel.material.map.clone();
    map.offset.fromArray(cells[k % 6].offset);
    p.material = new THREE.MeshBasicMaterial({ map, transparent: true, blending: ADD, depthWrite: false, side: THREE.DoubleSide, opacity: 0.85 });
    const a = -1.1 + (k / 11) * 2.2, r = 5 + (k % 3) * 1.2;
    p.position.set(Math.sin(a) * r, 1.4 + (k % 4) * 0.75, -Math.cos(a) * r * 0.55 - 1.5);
    p.lookAt(0, 1.2, 6);
    p.scale.setScalar(1 + (k % 3) * 0.2);
    scene.add(p);
    tick.push((t) => { p.position.y += Math.sin(t * 0.6 + k) * 0.0012; });
  }
  const grid = new THREE.GridHelper(40, 80, 0x3a2560, 0x3a2560);
  grid.material.transparent = true;
  grid.material.opacity = 0.35;
  grid.material.depthWrite = false;
  scene.add(grid);
  glow([0, 1.2, -3], 12, 6, 0.4);
  dust(300, [-7, 0, -6], [7, 5, 4], 0.025, 0.4);
  lens(50);
  cam.position.set(4.2, 3, 8.4);
  const tgt = new THREE.Vector3(0, 0.95, 0);
  tick.push((t) => {
    const x = -1.8 + 3.6 * (0.5 - 0.5 * Math.cos(t * 0.7));
    solid.constant = -x;
    wire.constant = x;
    sheet.position.x = edge.position.x = x;
    place(4.2, 3, 8.4, tgt);
  });
}

async function viewStudio() {
  const [desk, mon, lap, ph] = await Promise.all(['desk', 'monitor', 'laptop', 'phone'].map(glb));
  scene.add(desk);
  scene.fog = new THREE.Fog(0x0c0715, 16, 70);
  const L = A.assets.desk.layout;
  const shots = [['palmandplate-desktop-full', 1440], ['kaakbsemsom-desktop-hero', 2048], ['knightsgate-desktop-hero', 2048]];
  await Promise.all(L.monitors.map((m, i) => {
    const o = i ? mon.clone() : mon;
    o.position.fromArray(m.position);
    scene.add(o);
    return screen(o, 'Monitor_Screen', ...shots[i]);
  }));
  lap.position.fromArray(L.laptop.position);
  lap.rotation.fromArray(L.laptop.rotation);
  lap.traverse((o) => { if (/Wire/.test(o.name)) o.visible = false; });
  ph.position.fromArray(L.phone.position);
  ph.rotation.set(...L.phone.rotation, L.phone.order);
  scene.add(lap, ph);
  await Promise.all([screen(lap, 'Laptop_Screen', 'letterlock-desktop-hero', 2048), screen(ph, 'Phone_Screen', 'custompc-mobile-hero', 780)]);
  for (const x of [-15, -7, 1]) glow([x, 4, -5], 16, 9, 0.3);
  glow([11, 1, -2], 14, 6, 0.25);
  dust(500, [-24, 0, -8], [16, 9, 6], 0.05, 0.4);
  lens(35);
  const tgt = new THREE.Vector3(-8.5, 2.2, -1);
  tick.push((t) => place(-25 + Math.sin(t * 0.12) * 1.5, 3.2 + Math.sin(t * 0.17) * 0.2, 11, tgt));
}

async function viewDevices() {
  const [lap, ph, logo] = await Promise.all(['laptop', 'phone', 'logo'].map(glb));
  lap.position.set(-2.3, 0, 0.4);
  lap.rotation.y = 0.38;
  lap.traverse((o) => { if (/Wire/.test(o.name)) o.visible = false; });
  ph.position.set(2.5, 0.76, 0.9);
  ph.rotation.y = -0.42;
  logo.position.set(0.2, 3.4, -1.2);
  scene.add(lap, ph, logo);
  await Promise.all([screen(lap, 'Laptop_Screen', 'earningsync-desktop-hero', 2048), screen(ph, 'Phone_Screen', 'custompc-mobile-hero', 780)]);
  glow([0, 2.4, -4], 14, 8, 0.4);
  dust(250, [-6, 0, -4], [6, 6, 3], 0.025, 0.4);
  lens(50);
  const tgt = new THREE.Vector3(0, 1.75, 0);
  tick.push((t) => place(Math.sin(t * 0.2) * 1.6, 2.6, 10.5, tgt));
}

await { slab: viewSlab, tunnel: viewTunnel, blueprint: viewBlueprint, studio: viewStudio, devices: viewDevices }[VIEW]();

// ---- loop + stats ----
const stats = (window.__stats = { ready: false, view: VIEW, tier: TIER, fps: 0, frames: 0, tris: 0, calls: 0, glbKB: Math.round(glbBytes / 1024), loadMs: 0 });
const hud = document.getElementById('hud');
let samples = null, last = performance.now(), acc = 0, n = 0;
window.__sample = (ms = 3000) => new Promise((res) => {
  samples = [];
  setTimeout(() => {
    const s = samples.sort((a, b) => a - b), mean = s.reduce((x, y) => x + y, 0) / s.length;
    samples = null;
    res({ fps: Math.round(1000 / mean), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), worst: +s.at(-1).toFixed(1) });
  }, ms);
});
const clock = new THREE.Clock();
renderer.setAnimationLoop((now) => {
  const dt = now - last;
  last = now;
  if (samples) samples.push(dt);
  const t = clock.getElapsedTime();
  for (const s of scrollers) s.t.offset.y = s.max * (0.5 - 0.5 * Math.cos(t * 0.22 + s.phase));
  for (const f of tick) f(t);
  renderer.render(scene, cam);
  stats.frames++;
  stats.tris = renderer.info.render.triangles;
  stats.calls = renderer.info.render.calls;
  acc += dt; n++;
  if (acc > 1000) { stats.fps = Math.round((n * 1000) / acc); acc = n = 0; hud.textContent = `${VIEW} ${TIER} ${stats.fps} fps  ${stats.glbKB} KB glb  ${stats.tris} tris  ${stats.calls} calls`; }
  if (!stats.ready && stats.frames > 3) { stats.ready = true; stats.loadMs = Math.round(performance.now() - t0); }
});

// Rubric pixels: void / surface / light / mint / blue / blown shares, luminance p50 + p99 (sRGB luma).
window.__metrics = () => {
  const W = 320, H = Math.round((320 * innerHeight) / innerWidth);
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(renderer.domElement, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data;
  const k = { void: 0, surface: 0, light: 0, mint: 0, blue: 0, blown: 0 }, lum = [];
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    const L = 0.2126 * r + 0.7152 * gg + 0.0722 * b, s = mx - mn < 1e-6 ? 0 : (mx - mn) / (1 - Math.abs(mx + mn - 1));
    let h = 0;
    if (mx - mn > 1e-6) h = mx === r ? 60 * (((gg - b) / (mx - mn)) % 6) : mx === gg ? 60 * ((b - r) / (mx - mn) + 2) : 60 * ((r - gg) / (mx - mn) + 4);
    if (h < 0) h += 360;
    lum.push(L);
    if (mn > 0.94) k.blown++;
    if (h >= 130 && h <= 180 && s > 0.35 && L > 0.25) k.mint++;
    else if (h >= 195 && h <= 245 && s > 0.35 && L > 0.1) k.blue++;
    else if (L < 0.07) k.void++;
    else if (L < 0.3) k.surface++;
    else k.light++;
  }
  const N = lum.length;
  lum.sort((a, b) => a - b);
  const pct = Object.fromEntries(Object.entries(k).map(([a, v]) => [a, +((100 * v) / N).toFixed(1)]));
  const p50 = lum[Math.floor(N * 0.5)], p99 = lum[Math.floor(N * 0.99)];
  return { ...pct, p50: +p50.toFixed(3), p99: +p99.toFixed(3), hiOverMid: +(p99 / Math.max(p50, 0.02)).toFixed(1) };
};
