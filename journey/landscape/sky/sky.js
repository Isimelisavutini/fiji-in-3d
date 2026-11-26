/* Sky dome: horizon haze to zenith blue, with the sun's glow. */
import * as THREE from '../vendor/three.module.min.js';

export function buildSky(scene) {
  /* ---------- sky ---------- */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(12000, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: new THREE.Color('#4f8fc9') }, uHor: { value: new THREE.Color('#b9d7ea') }, uSun: { value: new THREE.Vector3(0, 0.3, -1) }, uSunCol: { value: new THREE.Color('#ffd9a0') } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 uTop, uHor, uSun, uSunCol; varying vec3 vD;
      void main(){ float y = max(vD.y, 0.0); vec3 c = mix(uHor, uTop, pow(smoothstep(0.0, 0.5, y), 0.8));
        float s = max(dot(normalize(vD), normalize(uSun)), 0.0); c += uSunCol * (pow(s, 900.0) * 1.6 + pow(s, 24.0) * 0.28);
        if (vD.y < 0.0) c = uHor;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  scene.add(sky);
  return sky;
}
