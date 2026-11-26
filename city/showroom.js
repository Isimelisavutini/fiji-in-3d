/*
  The model showroom: every model in buildings/, characters/, vehicles/ and trees/ laid out in a row
  with its name, so each one can be checked on its own. The characters walk on the spot.
*/
import * as THREE from './shared/three.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { ALL_BUILDINGS } from './buildings/index.js';
import { ALL_CHARACTERS } from './characters/index.js';
import { VEHICLES } from './vehicles/index.js';
import { TREES } from './trees/index.js';
import { PROPS } from './props/index.js';

const SETS = { buildings: ALL_BUILDINGS, characters: ALL_CHARACTERS, vehicles: VEHICLES, trees: TREES, props: PROPS };
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('view'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#dfeaf0');
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true;
scene.add(new THREE.HemisphereLight('#ffffff', '#88a070', 1.2));
const sun = new THREE.DirectionalLight('#fff4e0', 2.2); sun.position.set(-60, 120, 80); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, far: 600 });
scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b9c99a' }));
ground.receiveShadow = true; scene.add(ground);

function label(text) {
  const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '600 40px system-ui'; const w = x.measureText(text).width + 40;
  c.width = w; c.height = 64; x.font = '600 40px system-ui'; x.fillStyle = '#0c5394'; x.fillRect(0, 0, w, 64); x.fillStyle = '#fff'; x.fillText(text, 20, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); s.userData.aspect = w / 64; return s;
}

let shown = new THREE.Group(); scene.add(shown);
let walkers = [];
function show(name) {
  scene.remove(shown); shown = new THREE.Group(); scene.add(shown); walkers = [];
  let x = 0; const list = SETS[name];
  for (const m of list) {
    const g = m.build({ seed: 3 });
    const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3());
    const gap = Math.max(size.x, 1) + (name === 'characters' ? 0.8 : 4);
    g.position.x = x + gap / 2; shown.add(g);
    const s = label(m.meta.name), h = Math.max(0.35, size.y * 0.14);
    s.scale.set(h * s.userData.aspect, h, 1); s.position.set(g.position.x, size.y + h, 0); shown.add(s);
    if (g.userData.walk) walkers.push(g);
    x += gap;
  }
  shown.position.x = -x / 2;
  const span = Math.max(x, 10);
  camera.position.set(0, span * 0.2, span * 0.62); controls.target.set(0, span * 0.05, 0); controls.update();
  document.querySelectorAll('#bar button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.set === name)));
}
document.querySelectorAll('#bar button').forEach(b => b.onclick = () => show(b.dataset.set));
const start = new URLSearchParams(location.search).get('set');
show(SETS[start] ? start : 'buildings');

function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => { const t = clock.getElapsedTime(); for (const w of walkers) w.userData.walk(t, 1); controls.update(); renderer.render(scene, camera); window.__ready = true; });
