// Proof page for builder-B assets: ?scene=4..7&tier=desktop|mobile&t=0..1 (scene 7 crane progress).
// Loads public/3d/b/assets.json, places the suggested transforms, maps real screenshots on the screen meshes
// (flipY=false), adds runtime-only dressing (fog, foreground bokeh motes, pulses) and exposes window.__stats.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const q = new URLSearchParams(location.search);
const SCENE = +(q.get('scene') || 4);
const TIER = q.get('tier') || (innerWidth < 700 ? 'mobile' : 'desktop');
const T7 = +(q.get('t') ?? 0.55);
const NAME = { 4: 'phones', 5: 'graph', 6: 'ralhr', 7: 'system' }[SCENE];
const COPY = {
  4: ['left', 'Apps people keep open.', 'Real client apps, built and shipped by our team.'],
  5: ['left', 'Busywork, automated.', 'Messages, sheets and CRMs talking to each other.'],
  6: ['right', 'Payroll, done.', 'RAL HR runs payslips, WPS and leave for GCC teams.'],
  7: ['left', 'One system.', 'Every app, automation and screen, connected.'],
}[SCENE];
const copy = document.getElementById('copy');
copy.className = `copy ${COPY[0]}`;
copy.innerHTML = `<h2>${COPY[1]}</h2><p>${COPY[2]}</p>`;

const t0 = performance.now();
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, TIER === 'mobile' ? 2 : 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0c0715, 6, 26);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.05, 200);
const ktx2 = new KTX2Loader().setTranscoderPath('/3d/basis/').detectSupport(renderer);
const gltfLoader = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);
const texLoader = new THREE.TextureLoader();

const shotTex = (s, fit) => {
  const name = typeof s === 'string' ? s : s.shot.replace('shots/', '');
  const t = texLoader.load(`/shots/${TIER === 'mobile' ? name.replace(/-780$/, '-390').replace(/-2048$/, '-1024') : name}.webp`);
  t.flipY = false; // glTF UVs: v=0 at the top
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (fit?.repeat) { t.repeat.set(...fit.repeat); t.offset.set(...fit.offset); }
  return t;
};
const screenMat = (spec, k = 0) => {
  const shots = spec.shots || [spec];
  const shot = shots[k % shots.length];
  const m = new THREE.MeshBasicMaterial({ map: shotTex(shot, spec), fog: true });
  m.color.setRGB(...(spec.tint || (String(shot).startsWith('hr-') && spec.tintHr) || [0.9, 0.9, 0.92]));
  return m;
};
const place = (o, { pos = [0, 0, 0], rotY = 0, rotZ = 0, scale = 1 }) => {
  o.position.set(...pos); o.rotation.set(0, rotY, rotZ); o.scale.setScalar(scale); return o;
};
const softDot = () => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(209,196,233,0.9)'); r.addColorStop(0.35, 'rgba(180,80,255,0.35)'); r.addColorStop(1, 'rgba(180,80,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
};
const pulseTex = (base = '#0c3a2c') => {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128;
  const g = c.getContext('2d'); const r = g.createLinearGradient(0, 0, 0, 128);
  r.addColorStop(0, base); r.addColorStop(0.42, base); r.addColorStop(0.5, '#4af5c0'); r.addColorStop(0.58, base); r.addColorStop(1, base);
  g.fillStyle = r; g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
};

// Foreground motes (big, soft, out-of-focus) + far specks: depth layers 1 and 3 around the sharp subject.
function motes(n, near, far, size, opacity) {
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 10; p[i * 3 + 1] = (Math.random() - 0.5) * 6; p[i * 3 + 2] = -near - Math.random() * (far - near); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: softDot(), size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  camera.add(pts); return pts;
}
scene.add(camera);
motes(14, 0.6, 2.2, 0.35, 0.22);
motes(90, 9, 30, 0.12, 0.5);

const anim = [];
let camPath = null;
async function build() {
  const meta = (await (await fetch('/3d/b/assets.json')).json()).scenes[NAME];
  const gltf = await gltfLoader.loadAsync('/' + meta.files[TIER].file);
  const byName = (n) => gltf.scene.getObjectByName(n);
  const group = (names) => { const g = new THREE.Group(); for (const n of names) { const o = byName(n); if (o) g.add(o.clone()); } return g; };

  if (NAME === 'phones') {
    const spec = meta.screens.S4_P0_Screen;
    meta.transforms.forEach((tr, k) => {
      const m = `S4_P${k % 4}`; // four models in turn
      const g = group([m, `${m}_Screen`, `${m}_Cam`, `${m}_Dot`]);
      g.getObjectByName(`${m}_Screen`).material = screenMat(spec, k);
      const dot = g.getObjectByName(`${m}_Dot`);
      dot.material = dot.material.clone();
      anim.push((t) => dot.material.color.setScalar(0.6 + 0.4 * Math.sin(t * 3 + k)).multiply(new THREE.Color(0x4af5c0)));
      scene.add(place(g, tr));
    });
    camera.fov = meta.camera.fovDeg; camPath = (t) => { camera.position.set(...meta.camera.pos).add(new THREE.Vector3(Math.sin(t * 0.3) * 0.15, 0, 0)); camera.lookAt(...meta.camera.lookAt); };
  }
  if (NAME === 'graph') {
    const pulse = pulseTex();
    anim.push((t) => { pulse.offset.y = -t * 0.35; });
    const coreMat = new THREE.MeshBasicMaterial({ map: pulse, fog: true });
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x8a6fd6, transparent: true, opacity: 0.16, depthWrite: false, fog: true });
    const nodes = meta.nodes.map((n) => n.pos.map(Number));
    meta.nodes.forEach((n) => {
      const g = group(['S5_Node', `S5_Glyph_${n.glyph}`]);
      g.position.set(...n.pos); scene.add(g); // nodes face +Z, toward the camera riding down -Z
    });
    const up = new THREE.Vector3(0, 1, 0);
    for (const [a, b] of meta.edges) {
      const A = new THREE.Vector3(...nodes[a]); const d = new THREE.Vector3(...nodes[b]).sub(A);
      for (const [n, mat] of [['S5_Tube', glassMat], ['S5_TubeCore', coreMat]]) {
        const o = byName(n).clone(); o.material = mat;
        o.position.copy(A); o.quaternion.setFromUnitVectors(up, d.clone().normalize()); o.scale.set(1, d.length(), 1); scene.add(o);
      }
    }
    camera.fov = 53;
    const pts = nodes.map((p) => new THREE.Vector3(p[0] + 0.9, p[1] + 0.5, p[2] + 2.6));
    const curve = new THREE.CatmullRomCurve3(pts);
    camPath = (t) => { const u = (t * 0.012) % 0.5; camera.position.copy(curve.getPoint(u)); camera.lookAt(curve.getPoint(Math.min(u + 0.08, 1)).add(new THREE.Vector3(-0.9, -0.5, -2.6))); };
  }
  if (NAME === 'ralhr') {
    const desk = group(['S6_Desk', 'S6_Monitor_Screen']);
    desk.getObjectByName('S6_Monitor_Screen').material = screenMat(meta.screens.S6_Monitor_Screen);
    scene.add(place(desk, meta.transforms.desk));
    const cardSpec = meta.screens.S6_Card_Screen;
    const cardShot = screenMat(cardSpec);
    meta.transforms.cards.forEach((tr, k) => {
      const g = group(['S6_Card', 'S6_Card_Screen']);
      g.getObjectByName('S6_Card_Screen').material = cardShot;
      const base = tr.pos[1];
      anim.push((t) => { g.position.y = base + 0.04 * Math.sin(t * 0.8 + k); });
      scene.add(place(g, tr));
    });
    camera.fov = 36; camPath = (t) => { camera.position.set(0.2 + Math.sin(t * 0.25) * 0.15, 0.35, 4.6); camera.lookAt(0.15, 0.05, -0.6); };
  }
  if (NAME === 'system') {
    const root = gltf.scene;
    for (const [n, spec] of Object.entries(meta.screens)) { const o = root.getObjectByName(n); if (o) o.material = screenMat(spec); }
    const path = root.getObjectByName('S7_Path');
    const pulse = pulseTex('#5b3f9e'); pulse.repeat.set(1, 6);
    path.material = new THREE.MeshBasicMaterial({ map: pulse, fog: false });
    anim.push((t) => { pulse.offset.y = -t * 0.08; });
    scene.add(root);
    scene.fog = new THREE.Fog(0x0c0715, 14, 40);
    const c = meta.camera; camera.fov = c.fovDeg;
    const A = new THREE.Vector3(...c.from.pos); const B = new THREE.Vector3(...c.to.pos);
    camPath = (t) => { camera.position.lerpVectors(A, B, T7); camera.position.x += Math.sin(t * 0.2) * 0.1; camera.lookAt(0, 0, 0); };
  }
  camera.updateProjectionMatrix();
}

const stats = (window.__stats = { ready: false, frames: 0, fps: 0, loadMs: 0, bytes: 0, tris: 0, calls: 0 });
build().then(() => {
  stats.loadMs = Math.round(performance.now() - t0);
  stats.bytes = performance.getEntriesByType('resource').filter((r) => /\.glb|\/shots\//.test(r.name)).reduce((s, r) => s + (r.transferSize || r.encodedBodySize || 0), 0);
  stats.ready = true;
}).catch((e) => { stats.error = String(e); console.error(e); });

let last = performance.now(); let acc = 0; let n = 0;
renderer.setAnimationLoop((now) => {
  const t = now / 1000;
  if (camPath) camPath(t);
  for (const f of anim) f(t);
  renderer.render(scene, camera);
  stats.frames++; n++; acc += now - last; last = now;
  if (acc > 1000) { stats.fps = Math.round((n * 1000) / acc); acc = 0; n = 0; }
  stats.tris = renderer.info.render.triangles; stats.calls = renderer.info.render.calls;
  document.getElementById('hud').textContent = `scene ${SCENE} ${TIER} | ${stats.fps} fps | ${(stats.bytes / 1024).toFixed(0)} KB | ${stats.tris} tris | ${stats.calls} calls`;
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
