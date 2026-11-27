import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SUVA_COASTLINE_WAYPOINTS } from './SuvaCoastlineAndSeawall';
import { gpsToSuvaWorld } from '../SuvaCityHolidayInnMount';

interface SuvaPeninsulaHarbourWaterProps {
  isDusk: boolean;
}

/**
 * Synchronized directly with the exact 10 GPS waypoints in SUVA_COASTLINE_WAYPOINTS
 * from SuvaCoastlineAndSeawall.tsx so surf foam breaks flush against the concrete seawall.
 */
export function SuvaPeninsulaHarbourWater({
  isDusk,
}: SuvaPeninsulaHarbourWaterProps) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const coastPoints = useMemo(() => {
    return SUVA_COASTLINE_WAYPOINTS.map((wp) => {
      const [x, , z] = gpsToSuvaWorld(wp.lat, wp.lon);
      return new THREE.Vector2(x, z);
    });
  }, []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color('#0ea5e9') },
      uMidColor: { value: new THREE.Color('#0284c7') },
      uDeepColor: { value: new THREE.Color('#03395e') },
      uSunColor: { value: new THREE.Color('#fffbeb') },
      uSunDir: { value: new THREE.Vector3(-0.45, 0.62, -0.64).normalize() },
      uCoastPoints: { value: coastPoints },
    }),
    [coastPoints]
  );

  useEffect(() => {
    if (!materialRef.current) return;
    materialRef.current.uniforms.uShallowColor.value.set(
      isDusk ? '#0f2942' : '#0ea5e9'
    );
    materialRef.current.uniforms.uMidColor.value.set(
      isDusk ? '#081b33' : '#0284c7'
    );
    materialRef.current.uniforms.uDeepColor.value.set(
      isDusk ? '#020617' : '#03395e'
    );
    materialRef.current.uniforms.uSunColor.value.set(
      isDusk ? '#fb923c' : '#fffbeb'
    );
  }, [isDusk]);

  useFrame((_, delta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value += delta;
    }
  });

  return (
    <mesh
      name="suva-peninsula-harbour-water"
      rotation={[-Math.PI / 2, 0, 0]}
      // Centred on the peninsula in the Albert Park frame: covers Suva Harbour, Suva Point and Laucala Bay
      position={[1000, -0.22, 650]}
      receiveShadow
    >
      <planeGeometry args={[3600, 3800, 240, 240]} />
      <shaderMaterial
        ref={materialRef}
        uniforms={uniforms}
        transparent
        vertexShader={`
          uniform float uTime;
          varying vec3 vWorldPos;

          void main() {
            vec3 pos = position;

            float swell1 = sin(pos.x * 0.045 + pos.y * 0.02 + uTime * 1.15) * 0.12;
            float swell2 = cos(pos.y * 0.065 - pos.x * 0.03 + uTime * 0.95) * 0.09;
            float chop   = sin((pos.x - pos.y) * 0.28 + uTime * 2.1) * 0.035;
            pos.z += swell1 + swell2 + chop;

            vec4 worldPos = modelMatrix * vec4(pos, 1.0);
            vWorldPos = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `}
        fragmentShader={`
          uniform float uTime;
          uniform vec3 uShallowColor;
          uniform vec3 uMidColor;
          uniform vec3 uDeepColor;
          uniform vec3 uSunColor;
          uniform vec3 uSunDir;
          uniform vec2 uCoastPoints[10];

          varying vec3 vWorldPos;

          float sdSegment(vec2 p, vec2 a, vec2 b) {
            vec2 pa = p - a;
            vec2 ba = b - a;
            float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
            return length(pa - ba * h);
          }

          // Exact signed distance to the 9 seawall segments connecting uCoastPoints[0..9]
          // Negative = inland of seawall; Positive = seaward in Suva Harbour / Laucala Bay
          float sdSuvaCoastline(vec2 p) {
            float minDist = 1e9;
            float sideSign = 1.0;

            for (int i = 0; i < 9; i++) {
              vec2 a = uCoastPoints[i];
              vec2 b = uCoastPoints[i + 1];
              float d = sdSegment(p, a, b);

              if (d < minDist) {
                minDist = d;
                // Along the southbound-to-eastbound seawall polyline (Walu Bay -> Suva Point -> Laucala Bay),
                // local inland normal (+Z in SuvaCoastlineAndSeawall.tsx) is to the left of (b - a) in XZ:
                // cross2D(b - a, p - a) = (b.x - a.x)*(p.y - a.y) - (b.y - a.y)*(p.x - a.x)
                // Because Three.js +Z points South (downward in 2D XZ), cross2D < 0 is inland (+Z local)
                // and cross2D > 0 is seaward (-Z local).
                vec2 ab = b - a;
                vec2 ap = p - a;
                float crossVal = ab.x * ap.y - ab.y * ap.x;
                sideSign = crossVal < 0.0 ? -1.0 : 1.0;
              }
            }

            // Peninsula interior polygon fill check so deep inland areas are cleanly discarded
            bool insidePeninsula = false;
            int j = 9;
            for (int i = 0; i < 10; i++) {
              vec2 pi = uCoastPoints[i];
              vec2 pj = uCoastPoints[j];
              if (((pi.y > p.y) != (pj.y > p.y)) &&
                  (p.x < (pj.x - pi.x) * (p.y - pi.y) / (pj.y - pi.y + 1e-6) + pi.x)) {
                insidePeninsula = !insidePeninsula;
              }
              j = i;
            }

            if (insidePeninsula) {
              return -minDist;
            }
            return sideSign * minDist;
          }

          void main() {
            float coastDist = sdSuvaCoastline(vWorldPos.xz);
            // Seawall footing extends 0.36m inland from centerline; discard behind the concrete wall
            if (coastDist < -0.35) discard;

            // Depth-based coastal colour ramp (shallow reef -> harbour channel -> deep ocean)

            float shallowFactor = clamp(coastDist / 65.0, 0.0, 1.0);
            float deepFactor    = clamp((coastDist - 65.0) / 280.0, 0.0, 1.0);
            vec3 waterCol = mix(uShallowColor, uMidColor, shallowFactor);
            waterCol      = mix(waterCol, uDeepColor, deepFactor);
            // Procedural multi-scale wave normals
            float nx = cos(vWorldPos.x * 0.85 + uTime * 2.0) * 0.13
                     + sin(vWorldPos.z * 1.35 - uTime * 1.6) * 0.09
                     + cos((vWorldPos.x + vWorldPos.z) * 2.8 + uTime * 2.6) * 0.04;
            float nz = sin(vWorldPos.z * 0.95 + uTime * 1.8) * 0.13
                     + cos(vWorldPos.x * 1.45 - uTime * 2.1) * 0.09
                     + sin((vWorldPos.x - vWorldPos.z) * 2.6 - uTime * 2.4) * 0.04;
            vec3 normal = normalize(vec3(nx, 1.0, nz));
            // Fresnel sky reflection & sun glint across Suva Harbour
            vec3 viewDir = normalize(cameraPosition - vWorldPos);
            float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.6);
            vec3 halfVec = normalize(uSunDir + viewDir);
            float spec = pow(max(dot(normal, halfVec), 0.0), 110.0);

            waterCol = mix(waterCol, uSunColor * 0.65, fresnel * 0.36);
            waterCol += uSunColor * spec * 0.85;
            // Surf foam breaking directly against the concrete seawall & basalt toe (0.0m to 4.5m offshore)
            float wallContact = 1.0 - smoothstep(-0.35, 1.15, coastDist);
            float surfZone    = 1.0 - smoothstep(0.0, 4.8, coastDist);
            float surfWave    = sin(coastDist * 2.4 - uTime * 3.2 + sin(vWorldPos.x * 0.18 + vWorldPos.z * 0.18) * 2.2) * 0.5 + 0.5;
            float foamMask    = clamp(wallContact * 0.85 + smoothstep(0.42, 0.86, surfZone * (0.55 + 0.45 * surfWave)) * 0.75, 0.0, 1.0);
            waterCol = mix(waterCol, vec3(0.95, 0.98, 1.0), foamMask * 0.82);

            gl_FragColor = vec4(waterCol, 1.0);
          }
        `}
      />
    </mesh>
  );
}