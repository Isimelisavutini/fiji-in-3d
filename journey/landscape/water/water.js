/* Water: reef turquoise in the shallows, deep Pacific blue offshore, shoreline foam and sun glints. */
import * as THREE from '../vendor/three.module.min.js';
import { ground, SEA, xc, MPS } from '../ground/ground.js';
import { zoneA, zoneB } from '../../route/route.js';

export function buildWater(scene) {
  /* ---------- water ---------- */
  const HX0 = -2200, HX1 = 2200, HZ0 = 600, HZ1 = -3800, HW = 384, HH = 384;
  const hdata = new Uint8Array(HW * HH * 4);
  for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) {
    const x = HX0 + (i + 0.5) / HW * (HX1 - HX0), z = HZ0 - (j + 0.5) / HH * (HZ0 - HZ1);
    const v = Math.max(0, Math.min(255, Math.round((ground(x, z) + 16) / 20 * 255)));  // -16..4 m
    const u = -z / MPS, rv = zoneA(u) * (1 - zoneB(u)) * Math.exp(-Math.pow((x - xc(u) - 40) / 26, 2));   // green channel: how much this is the river
    const k = (j * HW + i) * 4; hdata[k] = v; hdata[k + 1] = Math.round(rv * 255); hdata[k + 2] = v; hdata[k + 3] = 255;
  }
  const htex = new THREE.DataTexture(hdata, HW, HH, THREE.RGBAFormat);
  htex.magFilter = htex.minFilter = THREE.LinearFilter; htex.needsUpdate = true;
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(30000, 30000, 1, 1).rotateX(-Math.PI / 2).translate(0, SEA, -3000),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 }, uH: { value: htex }, uBox: { value: new THREE.Vector4(HX0, HZ0, HX1 - HX0, HZ0 - HZ1) },
        uSun: { value: new THREE.Vector3(1, 1, 1).normalize() }, uSunCol: { value: new THREE.Color('#fff2d6') },
        uShallow: { value: new THREE.Color('#38c9b8') }, uMid: { value: new THREE.Color('#1592a8') }, uDeep: { value: new THREE.Color('#0b3358') }, uFoam: { value: new THREE.Color('#f4fbff') }, uRivS: { value: new THREE.Color('#6f7f52') }, uRivD: { value: new THREE.Color('#2c4636') },
        uFog: { value: new THREE.Color('#b9d7ea') }, uFogD: { value: 0.0004 }
      },
      vertexShader: 'varying vec3 vW; varying float vDepth; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mv = viewMatrix * w; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `
        uniform float uTime; uniform sampler2D uH; uniform vec4 uBox; uniform vec3 uSun, uSunCol, uShallow, uMid, uDeep, uFoam, uFog, uRivS, uRivD; uniform float uFogD;
        varying vec3 vW; varying float vDepth;
        vec2 boxUV(vec2 p){ return vec2((p.x - uBox.x) / uBox.z, (uBox.y - p.y) / uBox.w); }
        float bed(vec2 p){ vec2 uv = boxUV(p); if (uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0) return -16.0; return texture2D(uH, uv).r * 20.0 - 16.0; }
        float riv(vec2 p){ vec2 uv = boxUV(p); if (uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0) return 0.0; return texture2D(uH, uv).g; }
        void main(){
          float depth = ${SEA.toFixed(1)} - bed(vW.xz);
          vec3 col = mix(uShallow, uMid, smoothstep(0.3, 2.5, depth));
          col = mix(col, uDeep, smoothstep(2.5, 10.0, depth));
          float f = sin(vW.x * 0.9 + uTime * 2.2) * 0.12 + sin(vW.z * 0.7 - uTime * 1.7) * 0.12;
          float rv = riv(vW.xz);
          // the river: olive-green, darker where deep, with no surf at its banks
          col = mix(col, mix(uRivS, uRivD, smoothstep(0.2, 1.6, depth)), rv);
          float foam = smoothstep(0.5, 0.1, depth + f * (1.0 - smoothstep(150.0, 600.0, vDepth))) * smoothstep(-0.2, 0.1, depth);
          col = mix(col, uFoam, foam * 0.85 * (1.0 - rv * 0.92));
          // the sea: soft swell bands far out; the river: slow streaks running downstream
          col *= 1.0 + (sin(vW.x * 0.045 + vW.z * 0.03 + uTime * 0.6) * 0.035) * smoothstep(3.0, 9.0, depth) * (1.0 - rv);
          col += vec3(0.05) * rv * smoothstep(0.55, 1.0, sin(vW.z * 0.35 + uTime * 1.4 + sin(vW.x * 0.6) * 1.5)) * smoothstep(0.3, 1.0, depth);
          vec3 V = normalize(cameraPosition - vW);
          float rip = (1.0 - smoothstep(120.0, 700.0, vDepth)) * (1.0 - rv * 0.6);   // fine ripples only up close: no shimmer far out
          vec3 N = normalize(vec3((sin(vW.x*0.31+uTime*1.3)*0.05 + sin(vW.z*1.3+uTime*1.9)*0.03) * rip, 1.0, (cos(vW.z*0.37+uTime*1.1)*0.05 + cos(vW.x*1.1+uTime*1.6)*0.03) * rip));
          col = mix(col, uFog, pow(1.0 - max(dot(N, V), 0.0), 5.0) * 0.28);
          col += uSunCol * pow(max(dot(N, normalize(uSun + V)), 0.0), 160.0) * 1.4;
          float fogF = 1.0 - exp(-uFogD * uFogD * vDepth * vDepth);
          col = mix(col, uFog, clamp(fogF, 0.0, 1.0));
          gl_FragColor = vec4(col, mix(mix(0.7, 0.9, rv), 0.96, smoothstep(0.2, 3.0, depth)));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
  );
  scene.add(water);
  return water;
}
