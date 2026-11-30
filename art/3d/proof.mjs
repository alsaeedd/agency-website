// Proof scene: 3 baked GLBs (KTX2 + meshopt) on MeshBasicMaterial, plus cheap runtime dressing that
// survives weak GPUs: fresnel rim + light sweep overlay, fake floor reflection, floor glow, fog,
// backlight sprites, particles. Screens always get a real screenshot (or a branded fallback, never blank).
// ?tier=mobile loads the -mobile variants, ?dpr=1 caps the pixel ratio.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const q = new URLSearchParams(location.search);
const tier = q.get('tier') === 'mobile' ? '-mobile' : '';
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, Number(q.get('dpr') || 2)));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0c0715, 10, 24);
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 100);
const ktx2 = new KTX2Loader().setTranscoderPath('/3d/basis/').detectSupport(renderer);
const gltf = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder);

const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const radial = (stops) => canvasTex(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, w, w); });

// Screens: first URL that loads wins (public/shots/ is filled by the content track), else a branded card.
const fallbackShot = () => canvasTex(512, 1024, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, '#2b1b3d'); l.addColorStop(1, '#0c0715'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#a78bfa'; g.font = '700 120px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('RAL', w / 2, h / 2); });
async function shot(urls, aspect) {
  let t = null;
  for (const u of urls) { try { t = await new THREE.TextureLoader().loadAsync(u); break; } catch { /* try next */ } }
  t ||= fallbackShot();
  t.flipY = false; // glTF UVs have v=0 at the top
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const ia = t.image.width / t.image.height;
  if (ia < aspect) t.repeat.set(1, ia / aspect); else { t.repeat.set(aspect / ia, 1); t.offset.x = (1 - aspect / ia) / 2; }
  t.needsUpdate = true;
  return t;
}

// View-dependent rim + diagonal light sweep, additive over the baked colour (the "glass" read).
const rims = [];
const rimMat = (color, s, sweep = 0) => {
  const m = new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, s: { value: s }, sw: { value: sweep }, t: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mv = viewMatrix*w; vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 c; uniform float s; uniform float sw; uniform float t; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ float f = pow(1.-abs(dot(normalize(vN), normalize(vV))), 2.6); float band = sw*smoothstep(0.35, 0., abs(vW.x*0.55 + vW.y*0.8 - mod(t*1.6, 14.) + 5.)); gl_FragColor = vec4(c*(f*s + band), 1.); }',
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  rims.push(m);
  return m;
};

async function load(name, pos, rotY, { screen, rim = 0.35, sweep = 0, reflect = 0.3 } = {}) {
  const g = await gltf.loadAsync(`/3d/${name}${tier}.glb`);
  const tex = screen ? await shot(screen.urls, screen.aspect) : null;
  const meshes = [];
  g.scene.traverse((o) => o.isMesh && meshes.push(o));
  for (const o of meshes) {
    const isScreen = /Screen/.test(o.name);
    const map = isScreen ? tex : o.material.map;
    o.material.dispose();
    o.material = new THREE.MeshBasicMaterial({ map, color: map ? 0xffffff : 0x05030a });
  }
  g.scene.position.set(...pos);
  g.scene.rotation.y = rotY;
  scene.add(g.scene);
  if (reflect) { // mirrored copy under the floor; the floor's alpha gradient fades it out
    const r = g.scene.clone(true);
    r.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); Object.assign(o.material, { transparent: true, opacity: reflect, side: THREE.DoubleSide, depthWrite: false }); o.renderOrder = -2; } });
    r.scale.y = -1; r.position.y = -pos[1];
    scene.add(r);
  }
  for (const o of meshes) o.add(new THREE.Mesh(o.geometry, rimMat(/Screen/.test(o.name) ? 0xd1c4e9 : 0xb98cff, /Screen/.test(o.name) ? 0.12 : rim, sweep)));
  return g.scene;
}

// Stage: floor that fades reflections, violet glow pool, backlight sprites, dust particles.
const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(12,7,21,0.5)'], [0.12, 'rgba(12,7,21,0.82)'], [0.3, 'rgba(12,7,21,1)'], [1, 'rgba(12,7,21,1)']]), transparent: true, depthWrite: false }));
floor.rotation.x = -Math.PI / 2; floor.renderOrder = -1; scene.add(floor);
const pool = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(180,80,255,0.45)'], [0.5, 'rgba(120,60,200,0.12)'], [1, 'rgba(0,0,0,0)']]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
pool.rotation.x = -Math.PI / 2; pool.position.set(0.6, 0.004, 0.2); scene.add(pool);
const glow = (c, x, y, z, sx, sy) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial([[0, c], [1, 'rgba(0,0,0,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.set(sx, sy, 1); scene.add(s); };
glow('rgba(180,80,255,0.55)', 0.2, 2.9, -2.2, 9, 4.5);
glow('rgba(167,139,250,0.28)', 0.6, 1.2, -3.5, 16, 9);
const N = tier ? 350 : 900, pp = new Float32Array(N * 3), pc = new Float32Array(N * 3);
const pal = [new THREE.Color(0xd1c4e9), new THREE.Color(0xb450ff), new THREE.Color(0xa78bfa), new THREE.Color(0x4af5c0)];
for (let i = 0; i < N; i++) {
  pp.set([(Math.random() - 0.5) * 18, Math.random() * 7, (Math.random() - 0.5) * 12 - 2], i * 3);
  const c = pal[i % 23 === 0 ? 3 : i % 3]; pc.set([c.r, c.g, c.b], i * 3);
}
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
const dust = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.045, map: radial([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]), vertexColors: true, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
scene.add(dust);

const t0 = performance.now();
const [laptop] = await Promise.all([
  load('laptop', [-0.35, 0, 0], 0.14, { rim: 0.3, screen: { urls: ['/shots/aljawhara-desktop-hero-2048.webp', '/assets/work/palmnplate-800.webp'], aspect: 2.8 / 1.75 } }),
  load('phone', [2.3, 0.78, 0.95], -0.42, { rim: 0.45, screen: { urls: ['/shots/aljawhara-mobile-hero-390.webp', '/assets/work/letterlock-800.webp'], aspect: 0.69 / 1.47 } }),
  load('logo', [0.1, 2.95, -0.9], 0, { rim: 1.1, sweep: 0.55, reflect: 0.12 }),
]);
const lid = laptop.getObjectByName('Laptop_Lid');
const lidOpen = lid.rotation.x;

// GPU memory estimate: transcoded mip chains + vertex/index buffers actually uploaded.
function gpuBytes() {
  let tex = 0, geo = 0; const seen = new Set();
  scene.traverse((o) => {
    if (!o.isMesh && !o.isPoints) return;
    const g = o.geometry;
    if (!seen.has(g)) { seen.add(g); for (const a of Object.values(g.attributes)) geo += a.array.byteLength; if (g.index) geo += g.index.array.byteLength; }
    const m = o.material.map;
    if (m && !seen.has(m)) { seen.add(m); tex += m.isCompressedTexture ? m.mipmaps.reduce((s, x) => s + x.data.byteLength, 0) : m.image.width * m.image.height * 4 * 1.33; }
  });
  return { tex, geo };
}
const net = () => performance.getEntriesByType('resource').filter((e) => /\.glb|basis_transcoder|\.webp|\.png/.test(e.name))
  .reduce((s, e) => s + (e.encodedBodySize || e.transferSize || 0), 0);

const hud = document.getElementById('hud');
const stats = (window.__stats = { ready: false, fps: 0, frames: 0, cpuMs: 0, loadMs: Math.round(performance.now() - t0) });
let frames = 0, last = performance.now(), cpu = 0;
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  const a = Math.sin(t * 0.3) * 0.6;
  camera.position.set(Math.sin(a) * 8.4 + 0.3, 2.35 + Math.sin(t * 0.45) * 0.25, Math.cos(a) * 8.4);
  camera.lookAt(0.35, 1.25, 0);
  lid.rotation.x = lidOpen + (Math.sin(t * 0.7) * 0.5 + 0.5) * 0.22;
  dust.rotation.y = t * 0.015;
  for (const m of rims) m.uniforms.t.value = t;
  const c0 = performance.now();
  renderer.render(scene, camera);
  cpu += performance.now() - c0;
  frames++; stats.frames++;
  const now = performance.now();
  if (now - last >= 1000) {
    const { tex, geo } = gpuBytes();
    Object.assign(stats, {
      ready: true, fps: Math.round((frames * 1000) / (now - last)), cpuMs: +(cpu / frames).toFixed(2),
      gpuMB: +((tex + geo) / 1048576).toFixed(2), texMB: +(tex / 1048576).toFixed(2), geoMB: +(geo / 1048576).toFixed(2),
      netKB: Math.round(net() / 1024), tris: renderer.info.render.triangles, calls: renderer.info.render.calls, tier: tier || '-desktop',
    });
    hud.textContent = `${stats.fps} fps  ${stats.cpuMs} ms cpu/frame\nGPU ~${stats.gpuMB} MB (tex ${stats.texMB}, geo ${stats.geoMB})\n`
      + `net ${stats.netKB} KB  tris ${stats.tris}  calls ${stats.calls}  tier ${stats.tier.slice(1)}  load ${stats.loadMs} ms`;
    frames = 0; cpu = 0; last = now;
  }
});
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
