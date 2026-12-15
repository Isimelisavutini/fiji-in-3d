/*
  Sky, sun and light: a realistic Fiji atmospheric sky dome with procedural tropical cumulus clouds,
  solar halo, haze over the distance, sunlight with crisp shadows near the camera, skylight from
  above, and GPU-generated environment reflections (PMREM) on glass, cars, and Suva Harbour.
  The colours and strengths come from the look (styles/global.js and each place's style.js under
  Divisions/); setLook() changes them when the camera moves into a city with a different look.
*/
import * as THREE from '../shared/three.js';
import { GLOBAL_LOOK } from '../styles/global.js';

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

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);
    vec3 mid = mix(bottom, top, 0.52);
    vec3 col = mix(bottom, mid, smoothstep(0.0, 0.22, h));
    col = mix(col, top, smoothstep(0.18, 0.78, h));

    // Luminous tropical sun halo & warm horizon scatter
    float sunDot = max(dot(d, normalize(sunDir)), 0.0);
    col += sunColor * pow(sunDot, 10.0) * 0.22;
    col += sunColor * pow(sunDot, 180.0) * 0.95;

    // Soft drifting Pacific cumulus clouds
    if (d.y > 0.025) {
      vec2 uv = d.xz / (d.y + 0.19) * 1.25 + vec2(uTime * 0.005, uTime * 0.002);
      float c1 = fbm(uv);
      float c2 = fbm(uv * 2.15 + vec2(2.7, -1.5));
      float cloud = smoothstep(0.49, 0.80, c1 * 0.72 + c2 * 0.28);
      float fade = smoothstep(0.025, 0.16, d.y) * (1.0 - smoothstep(0.65, 0.96, d.y) * 0.45);
      vec3 cloudCol = mix(vec3(0.92, 0.95, 0.98), vec3(1.0, 0.99, 0.96) + sunColor * 0.12, pow(sunDot, 2.0));
      col = mix(col, cloudCol, cloud * fade * 0.76);
    }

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
    },
    vertexShader: DOME_VERT, fragmentShader: DOME_FRAG
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 36, 18), domeMat);
  dome.name = 'sky'; dome.renderOrder = -2; scene.add(dome);          // drawn before the sea (world/sea.js)

  const hemi = new THREE.HemisphereLight(); scene.add(hemi);
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = sun.shadow.camera; s.left = s.bottom = -220; s.right = s.top = 220; s.near = 10; s.far = 1400;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.45;
  scene.add(sun, sun.target);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const offset = new THREE.Vector3();

  // reflections: bake the cloud + sun sky dome into a GPU environment map (zero external downloads)
  let pmrem = null, env = null;
  function makeReflections(L) {
    if (env) { env.dispose(); env = null; }
    if (!L.reflections.on || !renderer.capabilities) { scene.environment = null; return; }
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

  let current = null;
  function setLook(L) {
    if (current === L) return; current = L;
    scene.background.set(L.sky.background);
    scene.fog.color.set(L.sky.fog.color); scene.fog.near = L.sky.fog.near; scene.fog.far = L.sky.fog.far;
    domeMat.uniforms.top.value.set(L.sky.dome.top); domeMat.uniforms.bottom.value.set(L.sky.dome.bottom);
    domeMat.uniforms.sunColor.value.set(L.sky.sun.color);
    hemi.color.set(L.sky.hemi.sky); hemi.groundColor.set(L.sky.hemi.ground); hemi.intensity = L.sky.hemi.intensity;
    sun.color.set(L.sky.sun.color); sun.intensity = L.sky.sun.intensity; offset.fromArray(L.sky.sun.offset);
    domeMat.uniforms.sunDir.value.copy(offset).normalize();
    renderer.toneMappingExposure = L.exposure;
    try { makeReflections(L); } catch (e) { scene.environment = null; console.warn('no sky reflections', e); }
  }
  setLook(look);

  return {
    dome, sun, setLook,
    tick(t) { domeMat.uniforms.uTime.value = t; },
    follow(target) {                                   // keep the shadowed area and the sky around the camera
      sun.position.copy(target).add(offset); sun.target.position.copy(target);
      dome.position.set(target.x, 0, target.z);
    }
  };
}
