import { useMemo } from 'react';
import * as THREE from 'three';
import { createSidewalkAndGroundTextures, createVictoriaParadeRoadTextures } from '../utils/proceduralTextures';
import { VICTORIA_PARADE_CENTRELINE, VICTORIA_PARADE_LANES, VICTORIA_PARADE_WIDTH_M } from '../data/victoriaParadeOsm';

/**
 * A flat strip that follows a polyline, from `left` to `right` metres across it (positive is to the
 * right of the direction of travel along the points). u runs 0..1 across, v is metres along / `tileLength`.
 */
export function ribbonGeometry(points: [number, number][], left: number, right: number, y: number, tileLength: number) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let along = 0;
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i];
    if (i > 0) along += Math.hypot(x - points[i - 1][0], z - points[i - 1][1]);
    // Average direction of the segments either side, so the strip has mitred joints
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len; dz /= len;
    const rx = -dz, rz = dx; // right-hand normal in x-east / z-south
    pos.push(x + rx * left, y, z + rz * left, x + rx * right, y, z + rz * right);
    uv.push(0, along / tileLength, 1, along / tileLength);
    if (i > 0) {
      const k = i * 2;
      idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // Winding can come out facing down for some directions; force normals up for a flat strip
  const n = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return geo;
}

/**
 * Victoria Parade on its real OpenStreetMap centreline past Holiday Inn Suva and the Grand Pacific
 * Hotel, with the procedural asphalt (left-hand traffic wear, OSM lane count) and concrete footpaths.
 */
export function VictoriaParadeRoad() {
  const width = VICTORIA_PARADE_WIDTH_M;
  const half = width / 2;
  const footpath = 3;

  const road = useMemo(() => {
    const tex = createVictoriaParadeRoadTextures(Math.max(1, Math.round(VICTORIA_PARADE_LANES / 2)), 1);
    return { tex, geo: ribbonGeometry(VICTORIA_PARADE_CENTRELINE, -half, half, 0.03, width) };
  }, [half, width]);

  const paths = useMemo(() => {
    const tex = createSidewalkAndGroundTextures(1, 1);
    return {
      tex,
      left: ribbonGeometry(VICTORIA_PARADE_CENTRELINE, -half - footpath, -half, 0.08, 4),
      right: ribbonGeometry(VICTORIA_PARADE_CENTRELINE, half, half + footpath, 0.08, 4),
    };
  }, [half]);

  return (
    <group name="victoria-parade-road">
      <mesh geometry={road.geo} receiveShadow>
        <meshStandardMaterial
          map={road.tex.map}
          bumpMap={road.tex.bumpMap}
          bumpScale={0.6}
          roughness={0.92}
          metalness={0}
          side={THREE.DoubleSide}
        />
      </mesh>
      {[paths.left, paths.right].map((geo, i) => (
        <mesh key={i} geometry={geo} receiveShadow>
          <meshStandardMaterial
            map={paths.tex.map}
            bumpMap={paths.tex.bumpMap}
            bumpScale={0.4}
            roughness={0.86}
            metalness={0.02}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}
