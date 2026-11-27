/*
  Sky, sun and light for a bright tropical day: a sky gradient dome, haze over the distance, warm
  sunlight with shadows near the camera, and blue skylight from above.
*/
import * as THREE from '../shared/three.js';

export function buildSky(scene, renderer) {
  scene.background = new THREE.Color('#9fd3ee');
  scene.fog = new THREE.Fog('#bfe0ef', 1100, 6500);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9000, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#3f8fd2') }, bottom: { value: new THREE.Color('#d6eef7') } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying float h; void main(){ gl_FragColor = vec4(mix(bottom, top, smoothstep(0.0, 0.5, h)), 1.0); }'
  }));
  dome.name = 'sky'; dome.renderOrder = -2; scene.add(dome);          // drawn before the sea (world/sea.js)

  const hemi = new THREE.HemisphereLight('#cfe8ff', '#6d7f4a', 1.1); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const s = sun.shadow.camera; s.left = s.bottom = -260; s.right = s.top = 260; s.near = 10; s.far = 1400;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const offset = new THREE.Vector3(-420, 620, 260);   // afternoon sun in the north-west (southern hemisphere)

  return {
    dome, sun,
    follow(target) {                                   // keep the shadowed area and the sky around the camera
      sun.position.copy(target).add(offset); sun.target.position.copy(target);
      dome.position.set(target.x, 0, target.z);
    }
  };
}
