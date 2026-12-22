import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { TeleportTarget } from '@react-three/xr';
import { mappedBuildingHeight } from '../../../../city/map/mapped-building-heights.js';
import { gpsToSuvaWorld } from '../SuvaCityHolidayInnMount';

export interface OsmRoad {
  t: string;
  w: number;
  p: number[];
  n?: string;
  l?: number;
  o?: number;
}

export interface OsmBuilding {
  h?: number;
  p: number[];
  k?: string;
  z?: string;
  l?: number;
  n?: string;
  v?: string;
}

export interface PlaceMapJson {
  id?: string;
  origin: [number, number];
  centre?: { x: number; z: number };
  bounds?: [number, number, number, number];
  roads: OsmRoad[];
  buildings: OsmBuilding[];
  trees?: number[];
  businesses?: { n: string; k: string; x: number; z: number }[];
}

interface SuvaOsmCityLayerProps {
  isDusk: boolean;
  onTeleport?: (pt: THREE.Vector3) => void;
  /** Place map URL, defaults to Suva map.json */
  mapUrl?: string;
  /** Radius in meters around place origin to render */
  maxRadiusM?: number;
  /** Whether to exclude Suva waterfront hero building footprints */
  excludeSuvaWaterfrontHeroes?: boolean;
}

const DRIVE_TYPES = new Set([
  'trunk', 'trunk_link', 'primary', 'primary_link', 'secondary', 'tertiary',
  'unclassified', 'residential', 'living_street', 'service', 'busway',
]);

const BUILDING_PALETTE: Record<string, [string, string]> = {
  t: ['#f4f2ec', '#c9c4b8'],
  g: ['#d9d3c3', '#9e998e'],
  o: ['#dfe0da', '#9e998e'],
  c: ['#ecdcb6', '#9e998e'],
  i: ['#bcc2c4', '#8d969b'],
  a: ['#ebe3d3', '#9e998e'],
  r: ['#ede4cf', '#7d6a5e'],
  default: ['#e3dccb', '#8d969b'],
};

const HERO_EXCLUSION_ZONES = [
  { x: -370, z: 412, r: 42 }, // Holiday Inn Suva
  { x: -374, z: 569, r: 45 }, // Grand Pacific Hotel
  { x: -272, z: 408, r: 58 }, // Government Buildings
  { x: -386.12, z: 204.83, r: 48 }, // Ministry of Economy / Ro Lalabalavu House
];

function isInsideHeroZone(x: number, z: number): boolean {
  return HERO_EXCLUSION_ZONES.some((zone) => Math.hypot(x - zone.x, z - zone.z) < zone.r);
}

function estimateHeight(b: OsmBuilding, area: number, placeId?: string): number {
  const mapped = mappedBuildingHeight(b, placeId);
  if (mapped !== null) return mapped;
  if (b.l && b.l > 0) return b.l * 3.5 + 1.5;
  if (b.k === 'i' || b.z === 'i') return 7.5;
  if (b.k === 't') return 18.0;
  if (b.k === 'g' || b.k === 'o') return area > 700 ? 16.0 : 7.8;
  if (b.z === 'c' || b.k === 'c') return area > 1100 ? 15.0 : area > 160 ? 7.8 : 4.4;
  return area > 260 ? 7.6 : 4.2;
}

export function SuvaOsmCityLayer({
  isDusk,
  onTeleport,
  mapUrl = '/Divisions/central/city/suva/map.json',
  maxRadiusM = 2600,
  excludeSuvaWaterfrontHeroes = true,
}: SuvaOsmCityLayerProps) {
  const [mapData, setMapData] = useState<PlaceMapJson | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setMapData(null);
    fetch(mapUrl, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: PlaceMapJson) => {
        if (!controller.signal.aborted) setMapData(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) console.warn(`SuvaOsmCityLayer: Could not load ${mapUrl}:`, err);
      });
    return () => {
      controller.abort();
    };
  }, [mapUrl]);

  const { roadGeometry, buildingGeometry, palmMatrices } = useMemo(() => {
    if (!mapData) {
      return { roadGeometry: null, buildingGeometry: null, palmMatrices: [] as THREE.Matrix4[] };
    }

    const [offsetX, , offsetZ] = gpsToSuvaWorld(mapData.origin[0], mapData.origin[1]);

    const { bounds } = mapData;
    const centre = mapData.centre ?? (bounds
      ? { x: (bounds[0] + bounds[2]) / 2, z: (bounds[1] + bounds[3]) / 2 }
      : { x: 0, z: 0 });
    const inRange = (x: number, z: number) => Math.hypot(x - centre.x, z - centre.z) <= maxRadiusM;

    // 1. Merged Road Network Ribbon Geometry
    const roadPos: number[] = [];
    const roadIdx: number[] = [];
    let vCount = 0;

    for (const road of mapData.roads) {
      if (!DRIVE_TYPES.has(road.t) || road.p.length < 4) continue;
      const hw = (road.l ? Math.max(road.w, road.l * 3.1 + 1) : road.w) * 0.5;
      const y = road.t === 'service' ? 0.025 : 0.035;

      for (let i = 0; i < road.p.length - 2; i += 2) {
        const ax = road.p[i] + offsetX;
        const az = road.p[i + 1] + offsetZ;
        const bx = road.p[i + 2] + offsetX;
        const bz = road.p[i + 3] + offsetZ;

        if (!inRange((road.p[i] + road.p[i + 2]) / 2, (road.p[i + 1] + road.p[i + 3]) / 2)) continue;

        const dx = bx - ax;
        const dz = bz - az;
        const len = Math.hypot(dx, dz);
        if (len < 0.05) continue;

        const nx = (dz / len) * hw;
        const nz = (-dx / len) * hw;

        roadPos.push(
          ax + nx, y, az + nz,
          ax - nx, y, az - nz,
          bx + nx, y, bz + nz,
          bx - nx, y, bz - nz
        );
        roadIdx.push(vCount, vCount + 2, vCount + 1, vCount + 1, vCount + 2, vCount + 3);
        vCount += 4;
      }
    }

    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
    rGeo.setIndex(roadIdx);
    rGeo.computeVertexNormals();

    // 2. Merged Building Footprints Geometry
    const bPos: number[] = [];
    const bCol: number[] = [];
    const wallColor = new THREE.Color();
    const roofColor = new THREE.Color();

    for (const b of mapData.buildings) {
      if (b.v || b.p.length < 6) continue;

      const pts: THREE.Vector2[] = [];
      let cx = 0;
      let cz = 0;
      let rawCx = 0;
      let rawCz = 0;

      for (let i = 0; i < b.p.length; i += 2) {
        const wx = b.p[i] + offsetX;
        const wz = b.p[i + 1] + offsetZ;
        pts.push(new THREE.Vector2(wx, wz));
        cx += wx;
        cz += wz;
        rawCx += b.p[i];
        rawCz += b.p[i + 1];
      }
      cx /= pts.length;
      cz /= pts.length;
      rawCx /= pts.length;
      rawCz /= pts.length;

      if (!inRange(rawCx, rawCz)) continue;
      if (excludeSuvaWaterfrontHeroes && isInsideHeroZone(cx, cz)) continue;

      let area2 = 0;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        area2 += pts[j].x * pts[i].y - pts[i].x * pts[j].y;
      }
      const area = Math.abs(area2) * 0.5;
      if (area < 12) continue;

      const h = estimateHeight(b, area, mapData.id);
      const [wHex, rHex] = BUILDING_PALETTE[b.k || b.z || 'default'] || BUILDING_PALETTE.default;
      wallColor.set(wHex);
      roofColor.set(rHex);

      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const c = pts[(i + 1) % pts.length];
        bPos.push(
          a.x, 0, a.y,
          c.x, 0, c.y,
          c.x, h, c.y,
          a.x, 0, a.y,
          c.x, h, c.y,
          a.x, h, a.y
        );
        for (let k = 0; k < 6; k++) {
          bCol.push(wallColor.r * 0.92, wallColor.g * 0.92, wallColor.b * 0.92);
        }
      }

      const tris = THREE.ShapeUtils.triangulateShape(pts, []);
      for (const [i0, i1, i2] of tris) {
        bPos.push(
          pts[i0].x, h, pts[i0].y,
          pts[i1].x, h, pts[i1].y,
          pts[i2].x, h, pts[i2].y
        );
        for (let k = 0; k < 3; k++) {
          bCol.push(roofColor.r, roofColor.g, roofColor.b);
        }
      }
    }

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
    bGeo.setAttribute('color', new THREE.Float32BufferAttribute(bCol, 3));
    bGeo.computeVertexNormals();

    // 3. GPU-Instanced Mapped OSM Trees
    const matrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    const trees = mapData.trees || [];
    for (let i = 0; i < trees.length; i += 2) {
      if (!inRange(trees[i], trees[i + 1])) continue;
      const tx = trees[i] + offsetX;
      const tz = trees[i + 1] + offsetZ;
      const s = 0.85 + ((i * 7) % 10) * 0.03;
      dummy.position.set(tx, 0, tz);
      dummy.rotation.set(0, (i * 1.37) % (Math.PI * 2), 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
    }

    return { roadGeometry: rGeo, buildingGeometry: bGeo, palmMatrices: matrices };
  }, [mapData, maxRadiusM, excludeSuvaWaterfrontHeroes]);

  useEffect(() => () => {
    roadGeometry?.dispose();
    buildingGeometry?.dispose();
  }, [roadGeometry, buildingGeometry]);

  const trunkRef = React.useRef<THREE.InstancedMesh>(null);
  const crownRef = React.useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!trunkRef.current || !crownRef.current || palmMatrices.length === 0) return;
    palmMatrices.forEach((mat, idx) => {
      trunkRef.current!.setMatrixAt(idx, mat);
      crownRef.current!.setMatrixAt(idx, mat);
    });
    trunkRef.current.instanceMatrix.needsUpdate = true;
    crownRef.current.instanceMatrix.needsUpdate = true;
  }, [palmMatrices]);

  if (!roadGeometry || !buildingGeometry) return null;

  const roadMesh = (
    <mesh geometry={roadGeometry} receiveShadow name="suva-osm-roads">
      <meshStandardMaterial
        color={isDusk ? '#1e293b' : '#334155'}
        roughness={0.92}
        side={THREE.DoubleSide}
        polygonOffset
        polygonOffsetFactor={-2}
      />
    </mesh>
  );

  return (
    <group name="suva-osm-city-layer">
      {onTeleport ? (
        <TeleportTarget onTeleport={onTeleport}>{roadMesh}</TeleportTarget>
      ) : (
        roadMesh
      )}

      <mesh geometry={buildingGeometry} castShadow receiveShadow name="suva-osm-buildings">
        <meshStandardMaterial
          vertexColors
          roughness={0.85}
          side={THREE.DoubleSide}
          emissive={isDusk ? '#332611' : '#000000'}
          emissiveIntensity={isDusk ? 0.35 : 0}
        />
      </mesh>

      {palmMatrices.length > 0 && (
        <group name="suva-osm-instanced-trees">
          <instancedMesh ref={trunkRef} args={[undefined, undefined, palmMatrices.length]} castShadow>
            <cylinderGeometry args={[0.16, 0.28, 7.5, 7]} onUpdate={(geometry) => { if (!geometry.userData.raised) { geometry.translate(0, 3.75, 0); geometry.userData.raised = true; } }} />
            <meshStandardMaterial color="#6b4f35" roughness={0.9} />
          </instancedMesh>
          <instancedMesh ref={crownRef} args={[undefined, undefined, palmMatrices.length]} castShadow>
            <dodecahedronGeometry args={[2.4, 1]} onUpdate={(geometry) => { if (!geometry.userData.raised) { geometry.translate(0, 7.5, 0); geometry.userData.raised = true; } }} />
            <meshStandardMaterial color={isDusk ? '#1a3c22' : '#2d6a36'} roughness={0.82} />
          </instancedMesh>
        </group>
      )}
    </group>
  );
}
