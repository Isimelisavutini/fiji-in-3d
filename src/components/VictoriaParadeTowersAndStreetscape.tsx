import { useMemo } from 'react';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { createGlassCurtainWallTextures } from '../utils/proceduralTextures';
import { VictoriaParadeRoad } from './VictoriaParadeRoad';
import {
  VICTORIA_PARADE_CENTRELINE,
  VICTORIA_PARADE_TOWERS,
  VICTORIA_PARADE_TREES,
  VICTORIA_PARADE_WIDTH_M,
  type OsmTower,
} from '../data/victoriaParadeOsm';

/**
 * Victoria Parade streetscape for the Suva VR scene, from the Suva City realism upgrade package:
 * - the road itself (VictoriaParadeRoad),
 * - glass curtain-wall office towers. The package placed two invented towers about 1.3 km from the
 *   hotels; these are the real 10-storey OpenStreetMap office blocks on the harbour side of the road,
 *   north of Holiday Inn Suva, extruded from their OSM footprints (no names or logos),
 * - spreading flamboyant street trees on the OpenStreetMap tree points along the road,
 * - concrete power poles with street lights along the inland (east) footpath.
 */

const STOREY_M = 3.5;
const BAY_M = 3.6;

function towerGeometry(t: OsmTower) {
  const height = t.levels * STOREY_M;
  const pts = t.footprint;
  const closed = pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1] ? pts.slice(0, -1) : pts;

  // Walls: one quad per footprint edge, u = metres round the building / one facade tile, v = 0..1 up
  const bays = 8;
  const tileW = bays * BAY_M;
  const pos: number[] = [];
  const uv: number[] = [];
  let along = 0;
  for (let i = 0; i < closed.length; i++) {
    const [ax, az] = closed[i];
    const [bx, bz] = closed[(i + 1) % closed.length];
    const len = Math.hypot(bx - ax, bz - az);
    const u0 = along / tileW, u1 = (along + len) / tileW;
    pos.push(ax, 0, az, bx, 0, bz, bx, height, bz, ax, 0, az, bx, height, bz, ax, height, az);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
    along += len;
  }
  const walls = new THREE.BufferGeometry();
  walls.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  walls.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  walls.computeVertexNormals();

  // Roof: the footprint as a flat shape (shape y = -z so it lands right after rotating flat)
  const shape = new THREE.Shape(closed.map(([x, z]) => new THREE.Vector2(x, -z)));
  const roof = new THREE.ShapeGeometry(shape);
  roof.rotateX(-Math.PI / 2);
  roof.translate(0, height, 0);

  // Parapet: the walls again, 1 m tall, on top
  const parapet = walls.clone();
  parapet.scale(1, 1 / t.levels / STOREY_M, 1);
  parapet.translate(0, height, 0);

  return { walls, roof, parapet, height };
}

function OfficeTower({ tower, isDusk }: { tower: OsmTower; isDusk: boolean }) {
  const tex = useMemo(() => createGlassCurtainWallTextures(tower.levels, 8), [tower.levels]);
  const geo = useMemo(() => towerGeometry(tower), [tower]);
  return (
    <group name={tower.id}>
      <mesh geometry={geo.walls} castShadow receiveShadow>
        <meshPhysicalMaterial
          map={tex.map}
          roughnessMap={tex.roughnessMap}
          roughness={0.9}
          metalness={0.22}
          reflectivity={0.92}
          clearcoat={1.0}
          clearcoatRoughness={0.08}
          emissive={isDusk ? '#f59e0b' : '#000000'}
          emissiveIntensity={isDusk ? 0.25 : 0}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={geo.parapet} castShadow>
        <meshStandardMaterial color="#a8a29e" roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={geo.roof} receiveShadow>
        <meshStandardMaterial color="#8f8a83" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

const CANOPY: [number, number, number, number, number, string][] = [
  [0, 5.4, 0, 4.6, 1.35, '#2d6a2e'],
  [-2.2, 5.0, 1.2, 3.2, 1.15, '#357a36'],
  [2.3, 5.1, -0.9, 3.3, 1.15, '#255926'],
  [0.3, 5.2, -2.0, 3.0, 1.1, '#2f7030'],
];
const BRANCHES: [number, number, number, number][] = [
  [-1.4, 4.1, 0.8, 0.45],
  [1.5, 4.2, -0.6, -0.48],
  [0.2, 4.3, -1.4, 0.35],
];
const BLOSSOMS: [number, number, number, number][] = [
  [-1.6, 5.9, 1.1, 1.7],
  [1.8, 6.0, -0.5, 1.6],
  [0.1, 6.2, 0.2, 1.9],
  [-0.4, 5.8, -1.7, 1.5],
];

/** Flamboyant (Delonix regia): short trunk, spreading branches, wide umbrella canopy, red flowers. */
function FlamboyantTree({ position, scale, rotationY, hasBlossoms }: { position: [number, number, number]; scale: number; rotationY: number; hasBlossoms: boolean }) {
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 2.1, 0]} castShadow>
        <cylinderGeometry args={[0.26, 0.45, 4.2, 10]} />
        <meshStandardMaterial color="#4a3728" roughness={0.92} />
      </mesh>
      {BRANCHES.map(([bx, by, bz, tilt], i) => (
        <mesh key={i} position={[bx * 0.5, by, bz * 0.5]} rotation={[0, 0, tilt]} castShadow>
          <cylinderGeometry args={[0.14, 0.22, 2.6, 8]} />
          <meshStandardMaterial color="#4a3728" roughness={0.92} />
        </mesh>
      ))}
      {CANOPY.map(([cx, cy, cz, rx, ry, col], i) => (
        <mesh key={i} position={[cx, cy, cz]} scale={[rx, ry, rx]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={col} roughness={0.85} flatShading />
        </mesh>
      ))}
      {hasBlossoms &&
        BLOSSOMS.map(([fx, fy, fz, fr], i) => (
          <mesh key={i} position={[fx, fy, fz]} scale={[fr, fr * 0.45, fr]} castShadow>
            <dodecahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#dc2626" roughness={0.78} flatShading />
          </mesh>
        ))}
    </group>
  );
}

/** Concrete power pole with two crossarms and a street light reaching over the road (to the west). */
function PowerPole({ position, isDusk }: { position: [number, number, number]; isDusk: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 4.8, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.16, 9.6, 10]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.85} />
      </mesh>
      {[8.8, 7.9].map((cy, i) => (
        <mesh key={i} position={[0, cy, 0]} castShadow>
          <boxGeometry args={[0.12, 0.12, 2.1]} />
          <meshStandardMaterial color="#64748b" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[-1.1, 7.2, 0]} rotation={[0, 0, 0.2]}>
        <boxGeometry args={[2.2, 0.08, 0.08]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[-2.1, 6.95, 0]}>
        <boxGeometry args={[0.5, 0.12, 0.25]} />
        <meshStandardMaterial
          color="#e2e8f0"
          emissive={isDusk ? '#fef08a' : '#000000'}
          emissiveIntensity={isDusk ? 2.2 : 0}
        />
      </mesh>
      {isDusk && <pointLight position={[-2.1, 6.8, 0]} color="#fef08a" intensity={40} distance={18} decay={2} />}
    </group>
  );
}

/** Points every `spacing` metres along a polyline, pushed `offset` metres to its right. */
function pointsAlong(line: [number, number][], spacing: number, offset: number, from: number, to: number) {
  const out: [number, number][] = [];
  let along = 0;
  let next = from;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i];
    const len = Math.hypot(bx - ax, bz - az);
    const dx = (bx - ax) / len, dz = (bz - az) / len;
    while (next <= along + len && next <= to) {
      const t = next - along;
      out.push([ax + dx * t - dz * offset, az + dz * t + dx * offset]);
      next += spacing;
    }
    along += len;
  }
  return out;
}

export function VictoriaParadeTowersAndStreetscape({ isDusk = false }: { isDusk?: boolean }) {
  const half = VICTORIA_PARADE_WIDTH_M / 2;

  // Poles on the inland (east) footpath: east is to the left of the OSM direction (north to south)
  const poles = useMemo(() => pointsAlong(VICTORIA_PARADE_CENTRELINE, 42, -(half + 0.7), 280, 800), [half]);

  const trees = useMemo(
    () =>
      VICTORIA_PARADE_TREES.map(([x, z], i) => ({
        position: [x, 0, z] as [number, number, number],
        // Steady variation from the index, so the street looks the same on every load
        scale: 0.85 + ((i * 37) % 10) / 40,
        rotationY: (i * 1.7) % (Math.PI * 2),
        hasBlossoms: i % 3 !== 2,
      })),
    []
  );

  const labelAt = useMemo(() => {
    const [x, z] = pointsAlong(VICTORIA_PARADE_CENTRELINE, 1000, 0, 470, 470)[0];
    return [x, 9, z] as [number, number, number];
  }, []);

  return (
    <group name="victoria-parade-towers-and-streetscape">
      <VictoriaParadeRoad />

      {VICTORIA_PARADE_TOWERS.map((t) => (
        <OfficeTower key={t.id} tower={t} isDusk={isDusk} />
      ))}

      {trees.map((t, i) => (
        <FlamboyantTree key={i} {...t} />
      ))}

      {poles.map(([x, z], i) => (
        <PowerPole key={i} position={[x, 0, z]} isDusk={isDusk} />
      ))}

      {/* Fixed-size street sign; zIndexRange keeps it under the top-left panel (z-index 60) */}
      <Html position={labelAt} center zIndexRange={[50, 0]}>
        <div className="suva-street-sign-badge">Victoria Parade</div>
      </Html>
    </group>
  );
}
