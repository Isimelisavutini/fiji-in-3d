/*
  Sky, sun and light: a sky gradient dome, haze over the distance, sunlight with shadows near the
  camera, skylight from above, and (when the look asks for it) sky reflections on shiny things.
  The colours and strengths come from the look (styles/global.js and each place's style.js under divisions/); setLook()
  changes them when the camera moves into a city with a different look.
*/
import * as THREE from '../shared/three.js';
import { GLOBAL_LOOK } from '../styles/global.js';

const DOME_VERT = 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const DOME_FRAG = 'uniform vec3 top; uniform vec3 bottom; varying float h; void main(){ gl_FragColor = vec4(mix(bottom, top, smoothstep(0.0, 0.5, h)), 1.0); }';

export function buildSky(scene, renderer, look = GLOBAL_LOOK) {
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog('#ffffff', 1, 2);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
    vertexShader: DOME_VERT, fragmentShader: DOME_FRAG
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 24, 12), domeMat);
  dome.name = 'sky'; dome.renderOrder = -2; scene.add(dome);          // drawn before the sea (world/sea.js)

  const hemi = new THREE.HemisphereLight(); scene.add(hemi);
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = sun.shadow.camera; s.left = s.bottom = -260; s.right = s.top = 260; s.near = 10; s.far = 1400;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const offset = new THREE.Vector3();

  // reflections: the same gradient sky, blurred into an environment map on the GPU (nothing downloaded)
  let pmrem = null, env = null;
  function makeReflections(L) {
    if (env) { env.dispose(); env = null; }
    if (!L.reflections.on || !renderer.capabilities) { scene.environment = null; return; }
    pmrem ||= new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    const m = domeMat.clone(); m.uniforms.top.value.copy(domeMat.uniforms.top.value); m.uniforms.bottom.value.copy(domeMat.uniforms.bottom.value);
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), m));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(100, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: L.sky.hemi.ground }));
    ground.position.y = -10; envScene.add(ground);
    env = pmrem.fromScene(envScene, 0.02).texture;
    scene.environment = env; scene.environmentIntensity = L.reflections.intensity;
  }

  let current = null;
  function setLook(L) {
    if (current === L) return; current = L;
    scene.background.set(L.sky.background);
    scene.fog.color.set(L.sky.fog.color); scene.fog.near = L.sky.fog.near; scene.fog.far = L.sky.fog.far;
    domeMat.uniforms.top.value.set(L.sky.dome.top); domeMat.uniforms.bottom.value.set(L.sky.dome.bottom);
    hemi.color.set(L.sky.hemi.sky); hemi.groundColor.set(L.sky.hemi.ground); hemi.intensity = L.sky.hemi.intensity;
    sun.color.set(L.sky.sun.color); sun.intensity = L.sky.sun.intensity; offset.fromArray(L.sky.sun.offset);
    renderer.toneMappingExposure = L.exposure;
    try { makeReflections(L); } catch (e) { scene.environment = null; console.warn('no sky reflections', e); }
  }
  setLook(look);

  return {
    dome, sun, setLook,
    follow(target) {                                   // keep the shadowed area and the sky around the camera
      sun.position.copy(target).add(offset); sun.target.position.copy(target);
      dome.position.set(target.x, 0, target.z);
    }
  };
}
