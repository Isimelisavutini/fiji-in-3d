/*
  The 3D landscape: a planned road through a computer-generated Fiji. No real places or people. No buildings
  yet (see sites.js).

    Chapter 1: coral-sand coast track, coconut palms, reef and sea on the left
    Chapter 2: red-earth road inland, cane fields, rain trees, river, forested hills
    Chapter 3: sealed road climbing a headland to a lookout over the open ocean

  The camera uses the timeline's own projection (route/route.js), so milestone nodes, pins and cards
  sit on the road. People can turn the view to look around (look.js); the cards hide while it is turned. This file sets up the renderer and camera and follows the timeline's 'agf:move' event;
  each piece of the world is built in its own file:
    ground.js   shape of the land (pure maths)      terrain.js  land meshes and colours
    road.js     road surface and journey line       water.js    sea, reef and foam
    sky.js      sky dome                            moods.js    sun, light, haze, era moods
    plants.js   palms, shade trees, bushes, forest          noise.js    noise used to shape the land
    sites.js    where buildings stand, level pads   building-site.js  builds each site and its path
    look.js     drag, buttons and phone tilt to look around
    ticks.js    per-frame hooks for moving things on a site 
  If WebGL is not available this file stops early and the drawn scenery (scenery-2d.js) stays.
*/
import * as THREE from '../vendor/three.module.min.js';
import { FOCUS, FL, CAMH, K, lat, roadY, camU, eraPos } from '../../route/route.js';
import { emit } from '../../shared/mode.js';
import { zc } from '../ground/ground.js';
import { buildTerrain } from '../terrain/terrain.js';
import { buildRoad } from '../road/road.js';
import { buildWater } from '../water/water.js';
import { buildSky } from '../sky/sky.js';
import { buildLights, makeMoods } from '../moods/moods.js';
import { buildPlants } from '../plants/plants.js';
import { buildSites } from '../building-site/building-site.js';
import { makeLook } from '../look/look.js';
import { ticks } from '../ticks/ticks.js';

const stage = document.getElementById('stage');
const scene3 = document.getElementById('scene');
if (!stage || !scene3) throw new Error('no stage');

/* ---------- renderer ---------- */
const canvas = document.createElement('canvas');
canvas.id = 'land';
canvas.setAttribute('aria-hidden', 'true');
canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { throw new Error('WebGL unavailable, keeping the illustrated scene'); }
scene3.insertBefore(canvas, scene3.firstChild);
document.body.classList.add('land3d');

const small = Math.min(innerWidth, innerHeight) < 700;
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 14000);

/* ---------- the world, built in this order ---------- */
buildTerrain(scene, small);
buildRoad(scene);
const water = buildWater(scene);
const sky = buildSky(scene);
const { sun, hemi } = buildLights(scene, small);
buildPlants(scene, small);
buildSites(scene);
const { applyEra, mix } = makeMoods({ renderer, scene, sun, hemi, water, sky });

/* ---------- camera: the timeline's own projection ---------- */
let curT = 0, isStill = matchMedia('(prefers-reduced-motion: reduce)').matches, visible = true, dirty = true, running = false, turning = false;
const clock = new THREE.Clock();
const look = makeLook(stage, () => { dirty = true; wake(); });
function size() {
  const vw = stage.clientWidth, vh = stage.clientHeight; if (!vw || !vh) return;
  renderer.setSize(vw, vh, false);
  // focal length 900 px with the horizon 36% down the screen: an off-centre frustum
  const fullH = vh * 1.28;
  camera.fov = 2 * Math.atan(fullH / 2 / FL) * 180 / Math.PI; camera.aspect = vw / fullH;
  camera.setViewOffset(vw, fullH, 0, fullH / 2 - vh * 0.36, vw, vh);
  camera.updateProjectionMatrix(); dirty = true;
}
function frame() {
  const cx = lat(curT + FOCUS * 0.5) * K, cu = camU(curT), cy = roadY(cu) + CAMH * K;
  camera.position.set(cx, cy, zc(cu));
  camera.lookAt(cx, cy, zc(cu) - 100);
  const v = look.view(isStill); turning = v.moving;
  if (v.yaw) camera.rotateY(v.yaw);
  if (v.pitch) camera.rotateX(v.pitch);
  sky.position.copy(camera.position);
  sun.position.copy(camera.position).addScaledVector(mix.sunDir, 300); sun.target.position.set(cx, roadY(cu), zc(cu) - 70);
  water.material.uniforms.uTime.value = isStill ? 0 : clock.getElapsedTime();
  { const tt = isStill ? 0 : clock.getElapsedTime(); for (const fn of ticks) fn(tt, isStill, camera); }
  renderer.render(scene, camera); dirty = false;
}
function loop() { if (!visible) { running = false; return; } if (!isStill || dirty || turning) frame(); if (isStill && !turning) { running = false; return; } requestAnimationFrame(loop); }
function wake() { if (!running && visible) { running = true; requestAnimationFrame(loop); } }
new ResizeObserver(size).observe(stage);
new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(); }).observe(stage);

/* follow the timeline */
function update(t, still) {
  if (Math.abs(t - curT) > 0.01) look.travelled(!!still);
  curT = t; isStill = !!still;
  const f = t < eraPos[1] - 0.5 ? 0 : t < eraPos[1] + 0.5 ? (t - eraPos[1] + 0.5) : t < eraPos[2] - 0.5 ? 1 : t < eraPos[2] + 0.5 ? 1 + (t - eraPos[2] + 0.5) : 2;
  applyEra(Math.min(2, Math.max(0, f))); dirty = true; wake();
}
window.addEventListener('agf:move', e => update(e.detail.t, e.detail.still));

/* review helper: draw the scene at stop position t and return it as an image */
window.AGLand = { look, snapshot(t, yaw = 0, pitch = 0) { look.reset(); update(t, true); look.reset(yaw, pitch); frame(); return canvas.toDataURL('image/jpeg', 0.75); } };

size(); applyEra(0); frame();
emit('agf:landready');
