import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text, RoundedBox, Ring } from '@react-three/drei';
import { TeleportTarget } from '@react-three/xr';
import { gpsToSuvaWorld } from '../../SuvaCityHolidayInnMount';
import { LABEL_FONT } from '../../labelFont';

/**
 * Grand Pacific Hotel parcel anchor, taken from the hotel's OpenStreetMap outline,
 * about 155 m south of Holiday Inn Suva along Victoria Parade.
 * The earlier design value (-18.1371, 178.4274) was about 1.3 km north-east of the real site.
 */
export const GRAND_PACIFIC_HOTEL_GPS = {
  lat: -18.14702,
  lon: 178.42296,
  // Same orientation as Holiday Inn Suva: portico (+Z) faces Victoria Parade to the east, pool (-Z) the harbour.
  headingRad: Math.PI / 2,
};

export interface GphTeleportAnchor {
  id: string;
  label: string;
  localPosition: [number, number, number];
  localRotationY: number;
}

export const GPH_LOCAL_TELEPORT_ANCHORS: GphTeleportAnchor[] = [
  {
    id: 'gph-porte-cochere',
    label: 'GPH Heritage Portico Entrance',
    localPosition: [0, 0.03, 21.5],
    localRotationY: 0,
  },
  {
    id: 'gph-rotunda-lobby',
    label: 'GPH Grand Rotunda & Atrium',
    localPosition: [0, 0.05, 8.5],
    localRotationY: 0,
  },
  {
    id: 'gph-verandah-terrace',
    label: 'GPH Harbourfront Verandah',
    localPosition: [0, 0.05, -7.2],
    localRotationY: Math.PI,
  },
  {
    id: 'gph-poolside-lawn',
    label: 'GPH Waterfront Pool & Lawn',
    localPosition: [0, 0.03, -15.5],
    localRotationY: 0,
  },
];

interface GrandPacificHotelProps {
  isDusk?: boolean;
  onTeleport?: (pt: THREE.Vector3) => void;
  onSelectAnchor?: (worldPos: [number, number, number], worldRotY: number, id: string) => void;
  activeAnchorId?: string;
}

/**
 * 1914 Colonial-Revival Heritage Architecture of the Grand Pacific Hotel (GPH) Suva
 * Mounted on the adjacent Victoria Parade parcel immediately south of Holiday Inn Suva.
 * Features:
 * - Central symmetrical 2-story white colonnaded heritage pavilion with wrap-around verandahs
 * - Grand crowned central dome & parapet balustrade
 * - Victoria Parade classical porte-cochère carriage entrance (+Z)
 * - North & South modern luxury suite wings
 * - Harbourfront infinity pool, sun deck, and palm-lined seawall lawn (-Z)
 */
export function GrandPacificHotel({
  isDusk = false,
  onTeleport,
  onSelectAnchor,
  activeAnchorId,
}: GrandPacificHotelProps) {
  const worldPosition = useMemo(() => {
    const [x, , z] = gpsToSuvaWorld(
      GRAND_PACIFIC_HOTEL_GPS.lat,
      GRAND_PACIFIC_HOTEL_GPS.lon
    );
    return [x, 0.02, z] as [number, number, number];
  }, []);

  const pulseRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const s = 1 + Math.sin(clock.getElapsedTime() * 3.0) * 0.08;
    pulseRef.current.children.forEach((c) => c.scale.set(s, s, 1));
  });

  const handlePadClick = (anchor: GphTeleportAnchor) => {
    if (!onSelectAnchor) return;
    const h = GRAND_PACIFIC_HOTEL_GPS.headingRad;
    const cosH = Math.cos(h);
    const sinH = Math.sin(h);
    const wx =
      worldPosition[0] + anchor.localPosition[0] * cosH + anchor.localPosition[2] * sinH;
    const wz =
      worldPosition[2] - anchor.localPosition[0] * sinH + anchor.localPosition[2] * cosH;
    onSelectAnchor([wx, anchor.localPosition[1] + 0.02, wz], anchor.localRotationY + h, anchor.id);
  };

  return (
    <group
      name="landmark-grand-pacific-hotel-suva"
      position={worldPosition}
      rotation={[0, GRAND_PACIFIC_HOTEL_GPS.headingRad, 0]}
    >
      {/* ====================================================================
          1. EXACT PARCEL GROUNDS (64m along Victoria Parade x 48m to seawall)
         ==================================================================== */}
      {onTeleport ? (
        <TeleportTarget onTeleport={onTeleport}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 2]} receiveShadow>
            <planeGeometry args={[64, 48]} />
            <meshStandardMaterial color={isDusk ? '#153419' : '#2b6b30'} roughness={0.9} />
          </mesh>
        </TeleportTarget>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 2]} receiveShadow>
          <planeGeometry args={[64, 48]} />
          <meshStandardMaterial color={isDusk ? '#153419' : '#2b6b30'} roughness={0.9} />
        </mesh>
      )}

      {/* Victoria Parade Sweeping Carriage Driveway (+Z side) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 20.2]} receiveShadow>
        <planeGeometry args={[26, 10.5]} />
        <meshStandardMaterial color="#d6d3d1" roughness={0.78} />
      </mesh>

      {/* ====================================================================
          2. CENTRAL 1914 HERITAGE COLONNADED MAIN BUILDING (32m x 16m, 2 Stories)
         ==================================================================== */}
      <group position={[0, 0, 5.5]}>
        {/* Inner Heritage Core Structure */}
        <mesh position={[0, 4.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[28.5, 8.8, 12.2]} />
          <meshStandardMaterial color="#faf8f5" roughness={0.65} />
        </mesh>

        {/* Warm Interior Atrium Glow */}
        <pointLight
          position={[0, 3.2, 0]}
          color="#fde68a"
          intensity={isDusk ? 9 : 3}
          distance={18}
        />

        {/* Ground & Upper Wrap-Around Verandah Decks */}
        {[0.12, 4.45].map((ySlab, idx) => (
          <mesh key={idx} position={[0, ySlab, 0]} castShadow receiveShadow>
            <boxGeometry args={[33.2, 0.32, 16.8]} />
            <meshStandardMaterial color="#ffffff" roughness={0.45} />
          </mesh>
        ))}

        {/* Roofline Cornice & Classical Parapet Balustrade */}
        <mesh position={[0, 8.95, 0]} castShadow receiveShadow>
          <boxGeometry args={[33.6, 0.48, 17.2]} />
          <meshStandardMaterial color="#ffffff" roughness={0.4} />
        </mesh>
        <mesh position={[0, 9.65, 0]} castShadow>
          <boxGeometry args={[33.0, 0.92, 16.6]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
        </mesh>

        {/* Classical Doric Columns Along Front (+Z) & Harbour (-Z) Verandahs */}
        {Array.from({ length: 11 }).map((_, cIdx) => {
          const x = -15.0 + cIdx * 3.0;
          return (
            <group key={cIdx}>
              {/* Front Verandah Columns (Ground + 2nd Floor) */}
              <mesh position={[x, 4.45, 7.9]} castShadow>
                <cylinderGeometry args={[0.24, 0.28, 8.7, 14]} />
                <meshStandardMaterial color="#ffffff" roughness={0.4} />
              </mesh>
              {/* Harbour Verandah Columns (Ground + 2nd Floor) */}
              <mesh position={[x, 4.45, -7.9]} castShadow>
                <cylinderGeometry args={[0.24, 0.28, 8.7, 14]} />
                <meshStandardMaterial color="#ffffff" roughness={0.4} />
              </mesh>
            </group>
          );
        })}

        {/* Upper Floor Verandah White Railings */}
        {[7.95, -7.95].map((zRail, rIdx) => (
          <mesh key={rIdx} position={[0, 5.1, zRail]}>
            <boxGeometry args={[32.8, 0.95, 0.14]} />
            <meshStandardMaterial color="#ffffff" roughness={0.4} />
          </mesh>
        ))}

        {/* Illuminated Arched French Doors & Heritage Windows */}
        {Array.from({ length: 9 }).map((_, wIdx) => {
          const x = -12.0 + wIdx * 3.0;
          return (
            <group key={wIdx}>
              {[2.1, 6.4].map((yWin, fIdx) => (
                <React.Fragment key={fIdx}>
                  <mesh position={[x, yWin, 6.14]}>
                    <boxGeometry args={[1.45, 2.5, 0.1]} />
                    <meshStandardMaterial
                      color={isDusk ? '#fcd34d' : '#1e293b'}
                      emissive={isDusk ? '#f59e0b' : '#000000'}
                      emissiveIntensity={isDusk ? 0.85 : 0}
                    />
                  </mesh>
                  <mesh position={[x, yWin, -6.14]}>
                    <boxGeometry args={[1.45, 2.5, 0.1]} />
                    <meshStandardMaterial
                      color={isDusk ? '#fcd34d' : '#1e293b'}
                      emissive={isDusk ? '#f59e0b' : '#000000'}
                      emissiveIntensity={isDusk ? 0.85 : 0}
                    />
                  </mesh>
                </React.Fragment>
              ))}
            </group>
          );
        })}

        {/* Grand Central Heritage Dome & Cupola */}
        <group position={[0, 10.1, 0]}>
          {/* Octagonal/Cylindrical Drum */}
          <mesh position={[0, 1.1, 0]} castShadow>
            <cylinderGeometry args={[3.4, 3.6, 2.2, 24]} />
            <meshStandardMaterial color="#ffffff" roughness={0.45} />
          </mesh>
          {/* Copper-Patina / Slate Dome */}
          <mesh position={[0, 2.2, 0]} castShadow>
            <sphereGeometry args={[3.45, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.35} />
          </mesh>
          {/* Cupola Lantern & Finial */}
          <mesh position={[0, 5.85, 0]} castShadow>
            <cylinderGeometry args={[0.55, 0.65, 1.1, 12]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive={isDusk ? '#fef08a' : '#000000'}
              emissiveIntensity={isDusk ? 0.9 : 0}
            />
          </mesh>
        </group>

        {/* Classical Victoria Parade Porte-Cochere Carriage Portico (+Z) */}
        <group position={[0, 0, 10.6]}>
          <mesh position={[0, 4.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[8.8, 0.55, 5.2]} />
            <meshStandardMaterial color="#ffffff" roughness={0.4} />
          </mesh>
          {/* Pediment & Gold-Leaf "GRAND PACIFIC HOTEL" Facade Sign */}
          <RoundedBox args={[7.4, 0.82, 0.25]} radius={0.08} position={[0, 5.1, 2.5]}>
            <meshStandardMaterial color="#1e293b" roughness={0.4} />
          </RoundedBox>
          <Text font={LABEL_FONT}
            position={[0, 5.1, 2.65]}
            fontSize={0.44}
            color="#fbbf24"
            anchorX="center"
            anchorY="middle"
          >
            GRAND PACIFIC HOTEL
          </Text>

          {/* Four Portico Pillars */}
          {[
            [-3.8, 2.1],
            [3.8, 2.1],
            [-3.8, -1.8],
            [3.8, -1.8],
          ].map(([px, pz], pIdx) => (
            <mesh key={pIdx} position={[px, 2.2, pz]} castShadow>
              <cylinderGeometry args={[0.28, 0.32, 4.4, 16]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
          ))}
        </group>
      </group>

      {/* ====================================================================
          3. NORTH & SOUTH SYMMETRICAL ACCOMMODATION WINGS (3 STORIES)
         ==================================================================== */}
      {[-22.5, 22.5].map((xWing, wIdx) => (
        <group key={wIdx} position={[xWing, 0, 4.0]}>
          <mesh position={[0, 5.1, 0]} castShadow receiveShadow>
            <boxGeometry args={[10.5, 10.2, 18.0]} />
            <meshStandardMaterial color="#f5f3ef" roughness={0.7} />
          </mesh>
          {/* Hipped Slate Roof */}
          <mesh position={[0, 11.1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[10.8, 2.4, 4]} />
            <meshStandardMaterial color="#334155" roughness={0.6} />
          </mesh>
          {/* Harbour-Facing Recessed Room Balconies (-Z) */}
          {[1.8, 5.1, 8.4].map((yLvl, fIdx) => (
            <group key={fIdx} position={[0, yLvl, -9.05]}>
              <mesh position={[0, 0.25, 0.08]}>
                <boxGeometry args={[8.4, 2.1, 0.12]} />
                <meshStandardMaterial
                  color={isDusk ? '#fcd34d' : '#1e293b'}
                  emissive={isDusk ? '#f59e0b' : '#000000'}
                  emissiveIntensity={isDusk ? 0.7 : 0}
                />
              </mesh>
              <mesh position={[0, -0.75, -0.25]}>
                <boxGeometry args={[8.8, 0.95, 0.12]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* ====================================================================
          4. HARBOURFRONT INFINITY SWIMMING POOL & SUN TERRACE (-Z)
         ==================================================================== */}
      <group position={[0, 0, -11.8]}>
        {/* Travertine Pool Deck */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
          <planeGeometry args={[22.0, 11.5]} />
          <meshStandardMaterial color="#ebe3d5" roughness={0.72} />
        </mesh>
        {/* Rectangular Infinity Pool Overlooking Suva Harbour */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, -0.6]}>
          <planeGeometry args={[15.5, 6.2]} />
          <meshStandardMaterial
            color="#06b6d4"
            emissive={isDusk ? '#0891b2' : '#000000'}
            emissiveIntensity={isDusk ? 0.75 : 0}
            roughness={0.1}
          />
        </mesh>
      </group>

      {/* ====================================================================
          5. INTERACTIVE WEBXR TELEPORTATION ANCHORS
         ==================================================================== */}
      <group ref={pulseRef}>
        {GPH_LOCAL_TELEPORT_ANCHORS.map((anchor) => {
          const isActive = activeAnchorId === anchor.id;
          return (
            <group
              key={anchor.id}
              position={[
                anchor.localPosition[0],
                anchor.localPosition[1] + 0.04,
                anchor.localPosition[2],
              ]}
              onClick={(e) => {
                e.stopPropagation();
                handlePadClick(anchor);
              }}
            >
              <Ring args={[0.45, 0.68, 32]} rotation={[-Math.PI / 2, 0, 0]}>
                <meshStandardMaterial
                  color={isActive ? '#fbbf24' : '#f59e0b'}
                  emissive={isActive ? '#f59e0b' : '#d97706'}
                  emissiveIntensity={isActive ? 1.4 : 0.65}
                  side={THREE.DoubleSide}
                />
              </Ring>
              <Text font={LABEL_FONT}
                position={[0, 0.48, 0]}
                fontSize={0.24}
                color="#ffffff"
                anchorX="center"
                anchorY="middle"
                outlineWidth={0.02}
                outlineColor="#0f172a"
              >
                {anchor.label}
              </Text>
            </group>
          );
        })}
      </group>
    </group>
  );
}