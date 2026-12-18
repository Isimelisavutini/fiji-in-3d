/*
  Sky, sun and light: realistic Fiji atmospheric sky, procedural tropical cumulus clouds,
  solar halo, distance haze, direct sunlight and city-specific reflections. Time controls
  blend the active area's lighting without rebuilding lights or regenerating reflections.
*/
import * as THREE from '../shared/three.js';
import { GLOBAL_LOOK, quality, shadowLight, fogDistance, onGraphicsChange } from './index.js';
import { clampTimeMinutes, timeOfDayProfile } from './time-of-day.js';

const DOME_VERT = `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DOME_FRAG = `
  uniform vec3 top;
  uniform vec3 bottom;
  uniform vec3 sunDir;
  uniform vec3 sunColor;
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }
  uniform float uNight;
  uniform float uOvercast;
  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);
    vec3 mid = mix(bottom, top, 0.52);
    vec3 col = mix(bottom, mid, smoothstep(0.0, 0.22, h));
    col = mix(col, top, smoothstep(0.18, 0.78, h));
    float sunDot = max(dot(d, normalize(sunDir)), 0.0);
    col += sunColor * pow(sunDot, 10.0) * 0.22;
    col += sunColor * pow(sunDot, 180.0) * 0.95;
    if (d.y > 0.025) {
      vec2 uv = d.xz / (d.y + 0.19) * 1.25 + vec2(uTime * 0.005, uTime * 0.002);
      float c1 = fbm(uv);
      float c2 = fbm(uv * 2.15 + vec2(2.7, -1.5));
      float cloud = smoothstep(0.49 - 0.22 * uOvercast, 0.80 - 0.1 * uOvercast, c1 * 0.72 + c2 * 0.28);   // rain: more cloud
      float fade = smoothstep(0.025, 0.16, d.y) * (1.0 - smoothstep(0.65, 0.96, d.y) * 0.45);
      vec3 cloudCol = mix(vec3(0.92, 0.95, 0.98), vec3(1.0, 0.99, 0.96) + sunColor * 0.12, pow(sunDot, 2.0));
      cloudCol = mix(cloudCol, vec3(0.62, 0.66, 0.7), uOvercast * 0.6);        // rain clouds are grey
      cloudCol *= mix(1.0, 0.13, uNight);                                     // at night clouds are dark shapes
      cloudCol += vec3(0.16, 0.09, 0.04) * uNight * (1.0 - smoothstep(0.0, 0.35, d.y));   // lit from below by the town
      col = mix(col, cloudCol, cloud * fade * 0.76);
    }
    col += vec3(0.20, 0.11, 0.04) * uNight * (1.0 - smoothstep(0.0, 0.12, h)) * 0.6;     // the town's glow on the horizon
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function buildSky(scene, renderer, look = GLOBAL_LOOK) {
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog('#ffffff', 1, 2);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color() },
      bottom: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(0.5, 0.7, 0.4).normalize() },
      sunColor: { value: new THREE.Color('#fff2d6') },
      uTime: { value: 0 },
      uNight: { value: 0 },
      uOvercast: { value: 0 },
    },
    vertexShader: DOME_VERT, fragmentShader: DOME_FRAG
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 36, 18), domeMat);
  dome.name = 'sky'; dome.renderOrder = -2; scene.add(dome);

  const hemi = new THREE.HemisphereLight(); scene.add(hemi);
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  shadowLight(sun);                                      // shadow detail follows the graphics quality (graphics/)
  const s = sun.shadow.camera; s.left = s.bottom = -220; s.right = s.top = 220; s.near = 10; s.far = 1400;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.45;
  scene.add(sun, sun.target);

  const offset = new THREE.Vector3();
  const baseSunOffset = new THREE.Vector3();
  const base = {
    background: new THREE.Color(), fog: new THREE.Color(), top: new THREE.Color(), bottom: new THREE.Color(),
    hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), sun: new THREE.Color(), sunAzimuth: 0,
    hemiIntensity: 1, sunIntensity: 1, exposure: 1
  };
  const warmTint = new THREE.Color('#ffb77f');
  const nightTint = new THREE.Color('#19294a');
  const scratch = new THREE.Color();
  let currentLook = null, minutes = 15 * 60, targetMinutes = minutes;

  // Keep one reflection bake per city style; time slider input never rebuilds PMREM.
  let pmrem = null, env = null;
  function makeReflections(L) {
    if (env) { env.dispose(); env = null; }
    if (!L.reflections.on || !quality().reflections || !renderer.capabilities) { scene.environment = null; return; }
    pmrem ||= new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    const m = domeMat.clone();
    m.uniforms.top.value.copy(domeMat.uniforms.top.value);
    m.uniforms.bottom.value.copy(domeMat.uniforms.bottom.value);
    m.uniforms.sunDir.value.copy(domeMat.uniforms.sunDir.value);
    m.uniforms.sunColor.value.copy(domeMat.uniforms.sunColor.value);
    m.uniforms.uTime.value = 0;
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), m));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(100, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: L.sky.hemi.ground }));
    ground.position.y = -10; envScene.add(ground);
    env = pmrem.fromScene(envScene, 0.018).texture;
    scene.environment = env; scene.environmentIntensity = L.reflections.intensity;
  }

  // weather (graphics/weather.js): rain greys the sky and light and pulls the haze in
  let overcast = 0, nightNow = 0;
  const greyDay = new THREE.Color('#9aa3ab'), greyNight = new THREE.Color('#1c2229');
  const fogBase = { near: 0, far: 0 };
  function blend(baseColor, warmAmount, nightAmount, target) {
    target.copy(baseColor).lerp(warmTint, warmAmount * (1 - overcast * 0.8)).lerp(nightTint, nightAmount);
    if (overcast) target.lerp(scratchGrey.copy(greyDay).lerp(greyNight, nightNow), overcast * 0.62);
    return target;
  }
  const scratchGrey = new THREE.Color();
  function applyTime(value) {
    const p = timeOfDayProfile(value);
    nightNow = p.night;
    domeMat.uniforms.uNight.value = p.night; domeMat.uniforms.uOvercast.value = overcast;
    scene.background.copy(blend(base.background, p.warmth * 0.72, p.night * 0.92, scratch));
    scene.fog.color.copy(blend(base.fog, p.warmth * 0.48, p.night * 0.84, scratch));
    domeMat.uniforms.top.value.copy(blend(base.top, p.warmth * 0.52, p.night * 0.92, scratch));
    domeMat.uniforms.bottom.value.copy(blend(base.bottom, p.warmth * 0.72, p.night * 0.82, scratch));
    hemi.color.copy(blend(base.hemiSky, p.warmth * 0.30, p.night * 0.70, scratch));
    hemi.groundColor.copy(blend(base.hemiGround, p.warmth * 0.12, p.night * 0.76, scratch));
    sun.color.copy(blend(base.sun, p.warmth * 0.76, p.night * 0.35, scratch));
    hemi.intensity = base.hemiIntensity * p.hemi;
    sun.intensity = base.sunIntensity * p.sun * (1 - 0.75 * overcast);
    hemi.intensity *= 1 - 0.2 * overcast;
    if (fogBase.far) { scene.fog.near = fogBase.near * (1 - 0.55 * overcast); scene.fog.far = fogBase.far * (1 - 0.45 * overcast); }
    renderer.toneMappingExposure = base.exposure * p.exposure;
    const length = baseSunOffset.length();
    const elevation = Math.max(-0.48, Math.min(0.99, p.elevation)) * length;
    const horizontal = Math.sqrt(Math.max(0, length * length - elevation * elevation));
    const azimuth = base.sunAzimuth + p.yaw;
    offset.set(Math.cos(azimuth) * horizontal, elevation, Math.sin(azimuth) * horizontal);
    domeMat.uniforms.sunDir.value.copy(offset).normalize();
    domeMat.uniforms.sunColor.value.copy(sun.color);
  }
  function setLook(L) {
    if (currentLook === L) return;
    currentLook = L;
    scene.background.set(L.sky.background);
    scene.fog.color.set(L.sky.fog.color);
    { const f = fogDistance(L.sky.fog.near, L.sky.fog.far); scene.fog.near = fogBase.near = f.near; scene.fog.far = fogBase.far = f.far; }   // further on higher quality
    domeMat.uniforms.top.value.set(L.sky.dome.top); domeMat.uniforms.bottom.value.set(L.sky.dome.bottom);
    hemi.color.set(L.sky.hemi.sky); hemi.groundColor.set(L.sky.hemi.ground); hemi.intensity = L.sky.hemi.intensity;
    sun.color.set(L.sky.sun.color); sun.intensity = L.sky.sun.intensity;
    base.background.copy(scene.background); base.fog.copy(scene.fog.color);
    base.top.copy(domeMat.uniforms.top.value); base.bottom.copy(domeMat.uniforms.bottom.value);
    base.hemiSky.copy(hemi.color); base.hemiGround.copy(hemi.groundColor); base.sun.copy(sun.color);
    baseSunOffset.fromArray(L.sky.sun.offset); base.sunAzimuth = Math.atan2(baseSunOffset.z, baseSunOffset.x);
    base.hemiIntensity = L.sky.hemi.intensity; base.sunIntensity = L.sky.sun.intensity; base.exposure = L.exposure;
    renderer.toneMappingExposure = L.exposure;
    applyTime(minutes);
    try { makeReflections(L); } catch (e) { scene.environment = null; console.warn('no sky reflections', e); }
  }
  // graphics quality changed: redo haze distance and reflections for the same look
  onGraphicsChange(() => { const L = currentLook; if (L) { currentLook = null; setLook(L); } });
  function setTimeOfDay(value, immediate = false) {
    targetMinutes = clampTimeMinutes(value);
    if (immediate) { minutes = targetMinutes; applyTime(minutes); }
  }
  function tick(dt, elapsed = 0) {
    domeMat.uniforms.uTime.value = elapsed;
    if (Math.abs(targetMinutes - minutes) < 0.25) return;
    minutes += (targetMinutes - minutes) * (1 - Math.exp(-Math.max(0, dt) * 5));
    if (Math.abs(targetMinutes - minutes) < 0.25) minutes = targetMinutes;
    applyTime(minutes);
  }

  setLook(look);
  return {
    dome, sun, setLook, setTimeOfDay, tick,
    get night() { return nightNow; },                                  // 0 by day, 1 at night (graphics/atmosphere.js)
    setOvercast(v) { overcast = Math.max(0, Math.min(1, v)); applyTime(minutes); },
    follow(target) { sun.position.copy(target).add(offset); sun.target.position.copy(target); dome.position.set(target.x, 0, target.z); }
  };
}
