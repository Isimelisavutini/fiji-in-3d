/*
  Atmosphere: what changes with the time of day and the weather, for the whole game.

    Night    windows light up (a random mix of lit and dark, floor by floor), glass glows warm, signs and lamps
             glow brighter, street lights line the main roads with pools of light on the tarmac, and the glow
             (graphics/post.js) gets stronger.
    Wet      the roads go dark and shiny and mirror the sky and lights.
    Rain     wet roads, a grey sky and closer haze (graphics/sky.js), and rain falling around the camera.

  createAtmosphere({ scene, camera, sky, post }) -> {
    streetLights(network, ground)   lamps along an area's main roads (main.js, per area)
    tick(dt)                  every frame
  }
  wetSurface(material)          a road surface that gets dark and shiny when wet (map/roads.js)
  litWindows(material, '#hex')  window bands of that colour light up at night (map/buildings.js)
*/
import * as THREE from '../shared/three.js';
import { allMaterials } from './materials.js';
import { quality, onGraphicsChange } from './index.js';
import { getWeather, onWeatherChange } from './weather.js';

const NIGHT = { value: 0 };                       // one shared uniform for every patched material
const WARM = new THREE.Color('#ffc979');
const LAMP = new THREE.Color('#ffd9a0');
/* road surfaces that get wet, registered as map/roads.js makes them */
const SURFACES = [];
export function wetSurface(material) {
  SURFACES.push({ m: material, color: material.color.clone(), roughness: material.roughness, metalness: material.metalness, env: material.envMapIntensity ?? 1, done: -1 });
  return material;
}
const MAIN = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);

/* window bands drawn as a vertex colour (the plain city blocks): lit at night, about 55% of them */
export function litWindows(material, glassHex) {
  const glass = new THREE.Color(glassHex);         // linear, as vertex colours are
  material.onBeforeCompile = shader => {
    shader.uniforms.uNight = NIGHT;
    shader.uniforms.uGlass = { value: new THREE.Vector3(glass.r, glass.g, glass.b) };
    shader.uniforms.uWarm = { value: new THREE.Vector3(WARM.r, WARM.g, WARM.b) };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;\nuniform float uNight;\nuniform vec3 uGlass;\nuniform vec3 uWarm;\nfloat vcHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef USE_COLOR
        if (uNight > 0.01 && distance(vColor.rgb, uGlass) < 0.03) {
          // one random choice per window cell (3 m wide, one storey high): lit or dark, and how warm
          vec3 cell = floor(vec3(vWorldPos.x / 3.0, vWorldPos.y / 3.2, vWorldPos.z / 3.0));
          float h = vcHash(cell);
          float lit = step(0.45, h);
          totalEmissiveRadiance += uWarm * lit * (0.55 + 0.6 * fract(h * 7.0)) * uNight;
        }
        #endif`);
  };
  material.customProgramCacheKey = () => 'vc-lit-windows';
  material.needsUpdate = true;
  return material;
}

/* a soft round pool of light, drawn on the road under each street light */
function poolTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,220,160,1)'); grad.addColorStop(0.35, 'rgba(255,205,140,0.55)'); grad.addColorStop(1, 'rgba(255,190,120,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createAtmosphere({ scene, camera, sky, post }) {
  let wet = getWeather().wet, wetNow = wet, rainOn = getWeather().rain;
  let lastNight = -1, lastWet = -1, since = 0;

  /* ---------- street lights ---------- */
  const poleMat = new THREE.MeshStandardMaterial({ color: '#6f767d', roughness: 0.6, metalness: 0.5 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#2e3338', emissive: LAMP, emissiveIntensity: 0.1, roughness: 0.5 });
  const poolMat = new THREE.MeshBasicMaterial({ map: typeof document !== 'undefined' ? poolTexture() : null, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, toneMapped: false });
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 8, 6); poleGeo.translate(0, 4, 0);
  const armGeo = new THREE.BoxGeometry(0.08, 0.08, 2); armGeo.translate(0, 7.9, 1);
  const headGeo = new THREE.BoxGeometry(0.34, 0.14, 0.7); headGeo.translate(0, 7.82, 2);
  const poolGeo = new THREE.PlaneGeometry(1, 1); poolGeo.rotateX(-Math.PI / 2);
  const lightGroups = [];

  function streetLights(network, ground, { spacing = 36 } = {}) {
    const spots = [];
    for (const r of network) {
      if (!MAIN.has(r.type) || r.P.length < 2) continue;
      const hw = (r.width || 7) / 2;
      let carry = spacing / 2;
      for (let i = 1; i < r.P.length; i++) {
        const a = r.P[i - 1], b = r.P[i], L = Math.hypot(b.x - a.x, b.z - a.z);
        if (L < 0.01) continue;
        const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L;
        for (let d = carry; d < L; d += spacing) {
          // the pole stands on the left verge (as traffic keeps left), its arm reaching over the road
          const x = a.x + dx * d, z = a.z + dz * d, px = x + dz * (hw + 0.9), pz = z - dx * (hw + 0.9);
          spots.push({ px, pz, x: x + dz * (hw - 1.1), z: z - dx * (hw - 1.1), yaw: Math.atan2(-dz, dx) });
        }
        carry = (carry - L) % spacing; if (carry < 0) carry += spacing;
      }
    }
    if (!spots.length) return null;
    const n = spots.length, group = new THREE.Group(); group.name = 'street-lights';
    const pole = new THREE.InstancedMesh(poleGeo, poleMat, n), arm = new THREE.InstancedMesh(armGeo, poleMat, n), head = new THREE.InstancedMesh(headGeo, headMat, n);
    const pool = new THREE.InstancedMesh(poolGeo, poolMat, n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1);
    spots.forEach((s, i) => {
      const g = ground(s.px, s.pz);
      q.setFromAxisAngle(up, s.yaw);
      m.compose(v.set(s.px, g, s.pz), q, s1);
      pole.setMatrixAt(i, m); arm.setMatrixAt(i, m); head.setMatrixAt(i, m);
      m.compose(v.set(s.x, ground(s.x, s.z) + 0.12, s.z), q, v.clone().set(17, 1, 17));
      pool.setMatrixAt(i, m);
    });
    for (const o of [pole, arm, head]) { o.castShadow = false; o.receiveShadow = true; }
    pool.renderOrder = 2;
    group.add(pole, arm, head, pool);
    scene.add(group); lightGroups.push({ group, pool, spots, ground, stretched: -1 });
    return group;
  }

  /* ---------- rain ---------- */
  let rain = null;
  function buildRain() {
    if (rain) { scene.remove(rain); rain.geometry.dispose(); rain = null; }
    const count = { low: 1500, medium: 3000, high: 6000, ultra: 9000 }[quality().level];
    const pos = new Float32Array(count * 6), seed = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { seed[i * 3] = Math.random() * 90 - 45; seed[i * 3 + 1] = Math.random() * 40; seed[i * 3 + 2] = Math.random() * 90 - 45; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#b8cde0', transparent: true, opacity: 0.38, depthWrite: false }));
    rain.frustumCulled = false; rain.userData.seed = seed; rain.visible = rainOn; rain.name = 'rain';
    scene.add(rain);
  }
  function moveRain(dt) {
    if (!rain || !rain.visible) return;
    const seed = rain.userData.seed, pos = rain.geometry.attributes.position.array, c = camera.position;
    for (let i = 0, n = seed.length / 3; i < n; i++) {
      let y = seed[i * 3 + 1] - dt * 24; if (y < 0) y += 40; seed[i * 3 + 1] = y;
      const x = c.x + seed[i * 3], z = c.z + seed[i * 3 + 2], yy = c.y - 18 + y;
      pos[i * 6] = x; pos[i * 6 + 1] = yy; pos[i * 6 + 2] = z;
      pos[i * 6 + 3] = x + 0.12; pos[i * 6 + 4] = yy + 0.9; pos[i * 6 + 5] = z + 0.05;   // a streak, leaning with a light wind
    }
    rain.geometry.attributes.position.needsUpdate = true;
  }

  /* ---------- weather ---------- */
  function applyWeather(w) {
    wet = w.wet; rainOn = !!w.rain;
    if (rainOn && !rain) buildRain();
    if (rain) rain.visible = rainOn;
    sky.setOvercast(w.overcast);
  }
  onWeatherChange(applyWeather);
  onGraphicsChange(() => { if (rain) buildRain(); });
  if (typeof document !== 'undefined') applyWeather(getWeather());


  /* on wet roads each pool of light stretches along the road towards you, like a lamp's reflection in wet tarmac */
  const pm = new THREE.Matrix4(), pq = new THREE.Quaternion(), pv = new THREE.Vector3(), ps = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0);
  function stretchPools(g, w) {
    if (Math.abs(g.stretched - w) < 0.05) return;
    g.stretched = w;
    g.spots.forEach((s, i) => {
      pq.setFromAxisAngle(yAxis, s.yaw);
      pm.compose(pv.set(s.x, g.ground(s.x, s.z) + 0.12, s.z), pq, ps.set(17 + 30 * w, 1, 17 - 6 * w));
      g.pool.setMatrixAt(i, pm);
    });
    g.pool.instanceMatrix.needsUpdate = true;
  }
  const tmp = new THREE.Color();
  function tick(dt) {
    const night = sky.night;
    wetNow += (wet - wetNow) * Math.min(1, dt * 1.5);                 // roads dry and wet over a couple of seconds
    since += dt;
    if (Math.abs(night - lastNight) > 0.003 || since > 2) {           // every 2 s too, for areas that load in later
      since = 0;
      lastNight = night;
      NIGHT.value = night;
      headMat.emissiveIntensity = 0.1 + 3.2 * night;
      poolMat.opacity = (0.55 + 0.35 * wetNow) * night;
      for (const g of lightGroups) g.pool.visible = night > 0.03;
      for (const m of allMaterials()) {
        if (m.userData.finish === 'glass') { m.emissive.copy(WARM); m.emissiveIntensity = 0.32 * night; }
        else if (m.userData.finish === 'emissive') m.emissiveIntensity = 0.6 + 1.6 * night;
      }
      post && post.setNight(night);
      lastWet = -1;                                                    // road reflections follow the night too
    }
    const wetChanged = Math.abs(wetNow - lastWet) > 0.003;
    if (wetChanged) lastWet = wetNow;
    {
      for (const r of SURFACES) {
        if (!wetChanged && r.done === lastWet) continue;     // new areas' roads catch up; others only when it changes
        r.done = lastWet;
        r.m.color.copy(r.color).lerp(tmp.copy(r.color).multiplyScalar(0.45), wetNow);   // wet tarmac is darker
        r.m.roughness = r.roughness + (0.14 - r.roughness) * wetNow;                     // and smooth enough to mirror lights
        r.m.metalness = r.metalness + (0.25 - r.metalness) * wetNow;
        r.m.envMapIntensity = r.env * (1 - 0.7 * sky.night) + 0.8 * wetNow * (1 - 0.8 * sky.night);   // no bright daytime sky mirrored at night
      }
      if (wetChanged) { for (const g of lightGroups) stretchPools(g, wetNow); poolMat.opacity = (0.55 + 0.35 * wetNow) * sky.night; }
    }
    moveRain(dt);
  }

  return { streetLights, tick, get wet() { return wetNow; } };
}
