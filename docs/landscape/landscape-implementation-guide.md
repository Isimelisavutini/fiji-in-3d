# Virtual City — Realistic Landscape Implementation Guide

This guide provides modular, production-ready Three.js / WebGL code snippets to implement the realism upgrades outlined in `docs/README.md`. You can adapt these directly into vanilla Three.js or React Three Fiber (R3F).

---

## 1. Renderer, Atmosphere & Tropical Lighting

Proper tone mapping, hemisphere bounce light, and aerial perspective fog immediately remove the flat "CG look."

```javascript
// src/landscape/atmosphere.js
import * as THREE from 'three';

export function setupRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  // Filmic tone mapping prevents bright tropical skies from clipping harshly
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  return renderer;
}

export function setupAtmosphere(scene) {
  // Exponential fog creates realistic Pacific island distance haze
  const fogColor = new THREE.Color('#b9d7ea');
  scene.fog = new THREE.FogExp2(fogColor, 0.0022);
  scene.background = fogColor;

  // Warm tropical sun
  const sunLight = new THREE.DirectionalLight('#fff2d6', 2.4);
  sunLight.position.set(120, 95, 80);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 450;
  const d = 140;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Cool sky fill + warm jungle ground bounce
  const hemiLight = new THREE.HemisphereLight('#8ec5fc', '#2c4a2e', 0.85);
  scene.add(hemiLight);

  return { sunLight, hemiLight };
}
```

---

## 2. Slope & Elevation Blended Fiji Terrain

This custom `ShaderMaterial` blends coral sand, dense tropical rainforest, and exposed dark volcanic basalt rock automatically based on vertex height and surface slope.

> **Tip:** Replace `heightmapTexture` with a real DEM heightmap of Viti Levu or Suva Peninsula (exported from OpenTopography / Tangram Heightmapper as a grayscale PNG).

```javascript
// src/landscape/fijiTerrain.js
import * as THREE from 'three';

export function createFijiTerrain(heightmapTexture) {
  const geometry = new THREE.PlaneGeometry(400, 400, 256, 256);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uHeightMap: { value: heightmapTexture },
      uMaxHeight: { value: 42.0 },
      uSunDirection: { value: new THREE.Vector3(120, 95, 80).normalize() },
      uFogColor: { value: new THREE.Color('#b9d7ea') },
      uFogDensity: { value: 0.0022 },
      // Fiji Biome Palette
      uSandColor: { value: new THREE.Color('#d8c69e') },
      uJungleLow: { value: new THREE.Color('#274c2b') },
      uJungleHigh: { value: new THREE.Color('#1a3820') },
      uVolcanicRock: { value: new THREE.Color('#3b3a39') },
    },
    vertexShader: /* glsl */ `
      uniform sampler2D uHeightMap;
      uniform float uMaxHeight;

      varying float vElevation;
      varying vec3 vWorldNormal;
      varying float vFogDepth;

      void main() {
        vec2 uvPos = uv;
        float h = texture2D(uHeightMap, uvPos).r * uMaxHeight;

        // Approximate normal from heightmap neighbors for accurate slope shading
        float eps = 1.0 / 256.0;
        float hL = texture2D(uHeightMap, uvPos + vec2(-eps, 0.0)).r * uMaxHeight;
        float hR = texture2D(uHeightMap, uvPos + vec2(eps, 0.0)).r * uMaxHeight;
        float hD = texture2D(uHeightMap, uvPos + vec2(0.0, -eps)).r * uMaxHeight;
        float hU = texture2D(uHeightMap, uvPos + vec2(0.0, eps)).r * uMaxHeight;

        vec3 computedNormal = normalize(vec3(hL - hR, 2.0, hD - hU));

        vec3 displaced = position + vec3(0.0, h, 0.0);
        vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
        vec4 mvPosition = viewMatrix * worldPosition;

        vElevation = h;
        vWorldNormal = normalize(mat3(modelMatrix) * computedNormal);
        vFogDepth = -mvPosition.z;

        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDirection;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform vec3 uSandColor;
      uniform vec3 uJungleLow;
      uniform vec3 uJungleHigh;
      uniform vec3 uVolcanicRock;

      varying float vElevation;
      varying vec3 vWorldNormal;
      varying float vFogDepth;

      void main() {
        vec3 normal = normalize(vWorldNormal);
        float slope = 1.0 - max(normal.y, 0.0); // 0 = flat, 1 = vertical cliff

        // 1. Blend sand to lowland jungle by elevation
        float sandToJungle = smoothstep(1.2, 4.5, vElevation);
        vec3 baseColor = mix(uSandColor, uJungleLow, sandToJungle);

        // 2. Darken canopy at higher volcanic altitudes
        float highlandFactor = smoothstep(12.0, 32.0, vElevation);
        baseColor = mix(baseColor, uJungleHigh, highlandFactor);

        // 3. Expose dark basalt rock on steep ridges/cliffs
        float rockFactor = smoothstep(0.28, 0.55, slope);
        baseColor = mix(baseColor, uVolcanicRock, rockFactor);

        // Simple directional + ambient hemisphere lighting
        float diff = max(dot(normal, uSunDirection), 0.0);
        vec3 ambient = vec3(0.32, 0.38, 0.42);
        vec3 litColor = baseColor * (ambient + diff * 0.95);

        // Exponential distance fog (matches THREE.FogExp2)
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        vec3 finalColor = mix(litColor, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(finalColor, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}
```

---

## 3. Tropical Reef-to-Ocean Water Shader

Captures Fiji's signature coastal transition: shallow turquoise coral reefs, animated shoreline foam, and deep Pacific blue offshore with sun specular glints.

```javascript
// src/landscape/tropicalWater.js
import * as THREE from 'three';

export function createTropicalWater(heightmapTexture) {
  const geometry = new THREE.PlaneGeometry(800, 800, 128, 128);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uHeightMap: { value: heightmapTexture },
      uSunDirection: { value: new THREE.Vector3(120, 95, 80).normalize() },
      uShallowColor: { value: new THREE.Color('#2ec4b6') }, // Reef turquoise
      uDeepColor: { value: new THREE.Color('#0a2e52') },    // Deep Pacific navy
      uFoamColor: { value: new THREE.Color('#f4fbff') },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        vec3 pos = position;

        // Subtle multi-directional ocean swell
        float wave = sin(pos.x * 0.08 + uTime * 1.1) * 0.14
                   + cos(pos.z * 0.06 + uTime * 0.85) * 0.12;
        pos.y += wave;

        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform sampler2D uHeightMap;
      uniform vec3 uSunDirection;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uFoamColor;

      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        // Sample terrain elevation under water to estimate reef depth
        float terrainH = texture2D(uHeightMap, vUv).r;
        float depthFactor = smoothstep(0.05, 0.0, terrainH);

        vec3 waterColor = mix(uShallowColor, uDeepColor, depthFactor);

        // Animated shoreline foam ring where water meets coast
        float foamWave = sin(vWorldPos.x * 0.35 + uTime * 2.2) * 0.008;
        float foamMask = smoothstep(0.025, 0.045, terrainH + foamWave);
        waterColor = mix(waterColor, uFoamColor, foamMask * 0.85);

        // Specular sun glint on ripples
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 rippleNormal = normalize(vec3(
          sin(vWorldPos.x * 0.7 + uTime * 1.8) * 0.06,
          1.0,
          cos(vWorldPos.z * 0.7 + uTime * 1.5) * 0.06
        ));
        vec3 halfDir = normalize(uSunDirection + viewDir);
        float spec = pow(max(dot(rippleNormal, halfDir), 0.0), 96.0);
        waterColor += vec3(1.0, 0.96, 0.88) * spec * 0.7;

        gl_FragColor = vec4(waterColor, 0.92);
      }
    `,
  });

  const waterMesh = new THREE.Mesh(geometry, material);
  waterMesh.position.y = 1.6; // Sea level offset
  return waterMesh;
}
```

---

## 4. GPU-Instanced Coastal Palms & Canopy

Rendering hundreds of individual trees destroys web performance. Use `THREE.InstancedMesh` to scatter hundreds of palms along coastal elevations with a single draw call.

```javascript
// src/landscape/vegetation.js
import * as THREE from 'three';

export function createInstancedFlora(treeGeometry, treeMaterial, placements) {
  const count = placements.length;
  const instancedMesh = new THREE.InstancedMesh(treeGeometry, treeMaterial, count);
  instancedMesh.castShadow = true;
  instancedMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();

  placements.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    // Natural random yaw and subtle coastal wind tilt
    dummy.rotation.set(
      (Math.random() - 0.5) * 0.12,
      Math.random() * Math.PI * 2,
      (Math.random() - 0.5) * 0.12
    );
    const scale = 0.75 + Math.random() * 0.55;
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    instancedMesh.setMatrixAt(i, dummy.matrix);
  });

  instancedMesh.instanceMatrix.needsUpdate = true;
  return instancedMesh;
}
```

---

## 5. Era-Based Mood Controller (1926 → 2026)

Smoothly interpolates sunlight angle, warmth, and atmospheric fog as the user scrolls through the stops.

```javascript
// src/landscape/eraController.js
import * as THREE from 'three';

export const ERA_PRESETS = {
  1926: {
    sunColor: new THREE.Color('#ffbe76'),
    sunIntensity: 1.9,
    sunPos: new THREE.Vector3(160, 42, 90), // Warm golden hour arrival
    fogColor: new THREE.Color('#e6c9a8'),
    fogDensity: 0.0028,
  },
  1979: {
    sunColor: new THREE.Color('#fff1d0'),
    sunIntensity: 2.3,
    sunPos: new THREE.Vector3(110, 105, 70), // Clear tropical morning
    fogColor: new THREE.Color('#b9d7ea'),
    fogDensity: 0.0021,
  },
  2026: {
    sunColor: new THREE.Color('#fff6e5'),
    sunIntensity: 2.6,
    sunPos: new THREE.Vector3(75, 130, 85), // Vibrant high centennial daylight
    fogColor: new THREE.Color('#a8d8f0'),
    fogDensity: 0.0017,
  },
};

export function applyEraTransition({ scene, sunLight, terrainMaterial, fromEra, toEra, t }) {
  const a = ERA_PRESETS[fromEra];
  const b = ERA_PRESETS[toEra];
  if (!a || !b) return;

  const clampedT = THREE.MathUtils.clamp(t, 0, 1);

  sunLight.color.lerpColors(a.sunColor, b.sunColor, clampedT);
  sunLight.intensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, clampedT);
  sunLight.position.lerpVectors(a.sunPos, b.sunPos, clampedT);

  scene.fog.color.lerpColors(a.fogColor, b.fogColor, clampedT);
  scene.background.copy(scene.fog.color);
  scene.fog.density = THREE.MathUtils.lerp(a.fogDensity, b.fogDensity, clampedT);

  // Keep custom terrain shader uniforms synced with era lighting
  if (terrainMaterial?.uniforms) {
    terrainMaterial.uniforms.uSunDirection.value.copy(sunLight.position).normalize();
    terrainMaterial.uniforms.uFogColor.value.copy(scene.fog.color);
    terrainMaterial.uniforms.uFogDensity.value = scene.fog.density;
  }
}
```

---

## 6. Animation Loop Hook & Performance Guardrails

```javascript
// In your main render loop:
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();

  // Animate ocean swells and shoreline foam
  waterMesh.material.uniforms.uTime.value = elapsed;

  renderer.render(scene, camera);
}
```

### Quick Performance Checklist
1. **Heightmap Resolution:** Use a `512x512` or `1024x1024` compressed PNG for terrain displacement—higher resolutions rarely add visible detail on web.
2. **Texture Compression:** Convert all diffuse/normal textures to `.webp` or `.ktx2` before shipping.
3. **Mobile Fallback:** If `window.innerWidth < 768`, reduce terrain geometry segments from `256x256` to `128x128` and halve the instanced tree count.