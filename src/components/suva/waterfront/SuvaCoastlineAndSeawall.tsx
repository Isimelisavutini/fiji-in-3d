import React, { useMemo } from 'react';
import * as THREE from 'three';
import { TeleportTarget } from '@react-three/xr';
import { gpsToSuvaWorld } from '../SuvaCityHolidayInnMount';

/**
 * WGS84 coastal polyline for the Suva Peninsula shoreline and seawall, simplified to
 * 10 points from the OpenStreetMap coastline (Map data (c) OpenStreetMap contributors, ODbL).
 * Runs from Walu Bay south along Victoria Parade (past Holiday Inn Suva, the Grand Pacific
 * Hotel and Thurston Gardens), round Suva Point and north-east into Laucala Bay.
 * Land is on the left of the line when walking it in order; the harbour water shader relies on that.
 */
export interface CoastlineWaypoint {
  name: string;
  lat: number;
  lon: number;
  seawallType: 'vertical-concrete' | 'rock-revetment' | 'promenade-wall';
  crestHeightM: number;
  promenadeWidthM: number;
}

export const SUVA_COASTLINE_WAYPOINTS: CoastlineWaypoint[] = [
  {
    name: 'Walu Bay',
    lat: -18.13153,
    lon: 178.42473,
    seawallType: 'vertical-concrete',
    crestHeightM: 1.4,
    promenadeWidthM: 3.0,
  },
  {
    name: 'Kings Wharf South / Stinson Parade',
    lat: -18.13953,
    lon: 178.42218,
    seawallType: 'vertical-concrete',
    crestHeightM: 1.35,
    promenadeWidthM: 3.5,
  },
  {
    name: 'Civic Centre Reclaimed Foreshore',
    lat: -18.14376,
    lon: 178.4205,
    seawallType: 'vertical-concrete',
    crestHeightM: 1.3,
    promenadeWidthM: 3.5,
  },
  {
    name: 'Holiday Inn Suva Waterfront',
    lat: -18.14502,
    lon: 178.42229,
    seawallType: 'vertical-concrete',
    crestHeightM: 1.25,
    promenadeWidthM: 3.5,
  },
  {
    name: 'Grand Pacific Hotel Waterfront',
    lat: -18.14761,
    lon: 178.42191,
    seawallType: 'vertical-concrete',
    crestHeightM: 1.25,
    promenadeWidthM: 4.0,
  },
  {
    name: 'Thurston Gardens / Albert Park Foreshore',
    lat: -18.15066,
    lon: 178.42308,
    seawallType: 'promenade-wall',
    crestHeightM: 1.15,
    promenadeWidthM: 4.5,
  },
  {
    name: 'Nasese Sea Wall (Queen Elizabeth Drive)',
    lat: -18.15832,
    lon: 178.42405,
    seawallType: 'promenade-wall',
    crestHeightM: 1.2,
    promenadeWidthM: 4.5,
  },
  {
    name: 'Suva Point',
    lat: -18.16412,
    lon: 178.43467,
    seawallType: 'rock-revetment',
    crestHeightM: 1.3,
    promenadeWidthM: 4.0,
  },
  {
    name: 'Laucala Bay Foreshore',
    lat: -18.15668,
    lon: 178.44651,
    seawallType: 'promenade-wall',
    crestHeightM: 1.1,
    promenadeWidthM: 3.8,
  },
  {
    name: 'Laucala Bay North',
    lat: -18.14814,
    lon: 178.45548,
    seawallType: 'rock-revetment',
    crestHeightM: 1.1,
    promenadeWidthM: 3.8,
  },
];

interface SuvaCoastlineAndSeawallProps {
  isDusk?: boolean;
  onTeleport?: (pt: THREE.Vector3) => void;
}

/**
 * True-scale 3D Suva Peninsula Seawall, Paved Waterfront Promenade,
 * Armour-Rock Toe Revetment, and Solar Bollard Lighting (~3.8 km continuous run).
 */
export function SuvaCoastlineAndSeawall({
  isDusk = false,
  onTeleport,
}: SuvaCoastlineAndSeawallProps) {
  const segments = useMemo(() => {
    const worldPts = SUVA_COASTLINE_WAYPOINTS.map((wp) => {
      const [x, , z] = gpsToSuvaWorld(wp.lat, wp.lon);
      return {
        ...wp,
        vec: new THREE.Vector3(x, 0, z),
      };
    });

    const list: {
      id: string;
      mid: THREE.Vector3;
      length: number;
      angleY: number;
      crestHeightM: number;
      promenadeWidthM: number;
      seawallType: CoastlineWaypoint['seawallType'];
    }[] = [];

    for (let i = 0; i < worldPts.length - 1; i++) {
      const a = worldPts[i];
      const b = worldPts[i + 1];
      const delta = new THREE.Vector3().subVectors(b.vec, a.vec);
      const length = delta.length();
      const mid = new THREE.Vector3().addVectors(a.vec, b.vec).multiplyScalar(0.5);
      // Orient box local X along the segment, turned so local +Z (promenade, verge) is the land side
      // (left of travel) and local -Z (riprap) faces the sea.
      const angleY = -Math.atan2(delta.z, delta.x) + Math.PI;

      list.push({
        id: `seawall-seg-${i}`,
        mid,
        length,
        angleY,
        crestHeightM: (a.crestHeightM + b.crestHeightM) * 0.5,
        promenadeWidthM: (a.promenadeWidthM + b.promenadeWidthM) * 0.5,
        seawallType: a.seawallType,
      });
    }

    return list;
  }, []);

  return (
    <group name="suva-peninsula-coastline-and-seawall">
      {segments.map((seg) => {
        const bollardCount = Math.max(2, Math.floor(seg.length / 28));

        return (
          <group
            key={seg.id}
            position={[seg.mid.x, 0, seg.mid.z]}
            rotation={[0, seg.angleY, 0]}
          >
            {/* 1. Primary Reinforced Concrete Seawall & Cap Coping */}
            <mesh
              position={[0, seg.crestHeightM * 0.5 - 0.25, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[seg.length + 0.4, seg.crestHeightM + 0.5, 0.72]} />
              <meshStandardMaterial color="#8c96a3" roughness={0.88} />
            </mesh>

            {/* Precast Concrete Seawall Coping Lip (Sitting / Leaning Ledge) */}
            <mesh position={[0, seg.crestHeightM - 0.18, 0]} castShadow receiveShadow>
              <boxGeometry args={[seg.length + 0.45, 0.16, 0.92]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.72} />
            </mesh>

            {/* 2. Seaward Basalt Riprap / Armour-Rock Toe Revetment */}
            <mesh
              position={[0, 0.08, -0.78]}
              rotation={[0.42, 0, 0]}
              receiveShadow
            >
              <boxGeometry
                args={[
                  seg.length + 0.3,
                  seg.seawallType === 'rock-revetment' ? 0.95 : 0.65,
                  seg.seawallType === 'rock-revetment' ? 1.85 : 1.15,
                ]}
              />
              <meshStandardMaterial color="#475569" roughness={0.96} />
            </mesh>

            {/* 3. Paved Waterfront Pedestrian & Jogging Promenade (Inland Side +Z) */}
            {onTeleport ? (
              <TeleportTarget onTeleport={onTeleport}>
                <mesh
                  rotation={[-Math.PI / 2, 0, 0]}
                  position={[0, 0.03, seg.promenadeWidthM * 0.5 + 0.36]}
                  receiveShadow
                >
                  <planeGeometry args={[seg.length + 0.3, seg.promenadeWidthM]} />
                  <meshStandardMaterial color="#d6d3d1" roughness={0.82} />
                </mesh>
              </TeleportTarget>
            ) : (
              <mesh
                rotation={[-Math.PI / 2, 0, 0]}
                position={[0, 0.03, seg.promenadeWidthM * 0.5 + 0.36]}
                receiveShadow
              >
                <planeGeometry args={[seg.length + 0.3, seg.promenadeWidthM]} />
                <meshStandardMaterial color="#d6d3d1" roughness={0.82} />
              </mesh>
            )}

            {/* 4. Coastal Grassy Verge Buffer Between Promenade & Road */}
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[0, 0.02, seg.promenadeWidthM + 2.1]}
              receiveShadow
            >
              <planeGeometry args={[seg.length + 0.3, 3.4]} />
              <meshStandardMaterial
                color={isDusk ? '#16361a' : '#2e6f32'}
                roughness={0.92}
              />
            </mesh>

            {/* 5. Waterfront Promenade Lighting Bollards */}
            {Array.from({ length: bollardCount }).map((_, bIdx) => {
              const xOffset =
                -seg.length * 0.5 + ((bIdx + 0.5) / bollardCount) * seg.length;
              return (
                <group key={bIdx} position={[xOffset, 0, 0.68]}>
                  <mesh position={[0, 0.55, 0]} castShadow>
                    <cylinderGeometry args={[0.09, 0.11, 1.1, 10]} />
                    <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4} />
                  </mesh>
                  <mesh position={[0, 1.02, 0]}>
                    <cylinderGeometry args={[0.095, 0.095, 0.14, 10]} />
                    <meshStandardMaterial
                      color={isDusk ? '#fef08a' : '#e2e8f0'}
                      emissive={isDusk ? '#facc15' : '#000000'}
                      emissiveIntensity={isDusk ? 1.5 : 0}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}