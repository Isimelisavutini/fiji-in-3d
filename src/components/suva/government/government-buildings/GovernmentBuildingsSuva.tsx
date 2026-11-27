import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Text, RoundedBox, Ring } from '@react-three/drei';
import { TeleportTarget } from '@react-three/xr';
import { gpsToSuvaWorld } from '../../SuvaCityHolidayInnMount';
import { LABEL_FONT } from '../../labelFont';

/**
 * Government Buildings anchor, taken from the building's OpenStreetMap outline (the large 2-level
 * government building between Victoria Parade and Gladstone Road, north of Albert Park).
 * The anchor sits just inside the Victoria Parade facade so the forecourt and gates reach the road.
 * The design value (-18.14586, 178.42442) was the building's centre, about 55 m further east.
 */
export const GOVERNMENT_BUILDINGS_SUVA_GPS = {
  lat: -18.14557,
  lon: 178.42393,
  // The front (+Z: forecourt, clock tower, gates) faces west onto Victoria Parade.
  headingRad: -Math.PI / 2,
};

export interface GovBuildingTeleportAnchor {
  id: string;
  label: string;
  localPosition: [number, number, number];
  localRotationY: number;
}

export const GOV_BUILDING_TELEPORT_ANCHORS: GovBuildingTeleportAnchor[] = [
  { id: 'gov-ceremonial-gates', label: 'Victoria Parade Gates', localPosition: [0, 0.03, 38.5], localRotationY: 0 },
  { id: 'gov-clock-tower-portico', label: 'Clock Tower Portico & Forecourt', localPosition: [0, 0.04, 21.5], localRotationY: 0 },
  { id: 'gov-parliament-chamber', label: 'Parliament of Fiji Chamber', localPosition: [0, 0.06, 2.0], localRotationY: 0 },
  { id: 'gov-high-court-wing', label: 'High Court Colonnade', localPosition: [-28.0, 0.04, 14.0], localRotationY: Math.PI / 4 },
];

interface GovernmentBuildingsSuvaProps {
  isDusk?: boolean;
  onTeleport?: (pt: THREE.Vector3) => void;
  onSelectAnchor?: (worldPos: [number, number, number], worldRotY: number, id: string) => void;
  activeAnchorId?: string;
}

const lit = (isDusk: boolean, day: string, night: string, glow: string, k: number) => ({
  color: isDusk ? night : day,
  emissive: isDusk ? glow : '#000000',
  emissiveIntensity: isDusk ? k : 0,
});

/**
 * Government Buildings, Suva: the long white stone block on Victoria Parade with its central clock
 * tower and green dome, home of the Parliament of Fiji and the High Court.
 * Guessed: the proportions, column spacing, red roofs, forecourt, gates and the two plinths.
 */
export function GovernmentBuildingsSuva({
  isDusk = false,
  onTeleport,
  onSelectAnchor,
  activeAnchorId,
}: GovernmentBuildingsSuvaProps) {
  const worldPosition = useMemo(() => {
    const [x, , z] = gpsToSuvaWorld(GOVERNMENT_BUILDINGS_SUVA_GPS.lat, GOVERNMENT_BUILDINGS_SUVA_GPS.lon);
    return [x, 0.02, z] as [number, number, number];
  }, []);

  const pulseRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const s = 1 + Math.sin(clock.getElapsedTime() * 3.0) * 0.08;
    pulseRef.current.children.forEach((c) => c.scale.set(s, s, 1));
  });

  const handlePadClick = (anchor: GovBuildingTeleportAnchor) => {
    if (!onSelectAnchor) return;
    const h = GOVERNMENT_BUILDINGS_SUVA_GPS.headingRad;
    const cosH = Math.cos(h), sinH = Math.sin(h);
    const wx = worldPosition[0] + anchor.localPosition[0] * cosH + anchor.localPosition[2] * sinH;
    const wz = worldPosition[2] - anchor.localPosition[0] * sinH + anchor.localPosition[2] * cosH;
    onSelectAnchor([wx, anchor.localPosition[1] + 0.02, wz], anchor.localRotationY + h, anchor.id);
  };

  const lawn = (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 2]} receiveShadow>
      <planeGeometry args={[116, 86]} />
      <meshStandardMaterial color={isDusk ? '#153419' : '#2c6b31'} roughness={0.9} />
    </mesh>
  );

  return (
    <group
      name="landmark-government-buildings-suva"
      position={worldPosition}
      rotation={[0, GOVERNMENT_BUILDINGS_SUVA_GPS.headingRad, 0]}
    >
      {onTeleport ? <TeleportTarget onTeleport={onTeleport}>{lawn}</TeleportTarget> : lawn}

      {/* forecourt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 29.5]} receiveShadow>
        <planeGeometry args={[68, 24]} />
        <meshStandardMaterial color="#d6d3d1" roughness={0.8} />
      </mesh>

      {/* boundary wall and gate piers on Victoria Parade */}
      <group position={[0, 0, 41.5]}>
        {[-32, 32].map((xWall, idx) => (
          <mesh key={idx} position={[xWall, 0.65, 0]} castShadow>
            <boxGeometry args={[44, 1.3, 0.45]} />
            <meshStandardMaterial color="#f5f3ee" roughness={0.75} />
          </mesh>
        ))}
        {[-8.5, 8.5].map((xPier, idx) => (
          <mesh key={idx} position={[xPier, 1.45, 0]} castShadow>
            <boxGeometry args={[1.1, 2.9, 1.1]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.6} />
          </mesh>
        ))}
      </group>

      {/* a stone obelisk in the forecourt */}
      <group position={[0, 0, 32.0]}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.6, 0.7, 3.6]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
        </mesh>
        <mesh position={[0, 2.6, 0]} castShadow>
          <boxGeometry args={[1.15, 4.1, 1.15]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.55} />
        </mesh>
        <mesh position={[0, 5.1, 0]} castShadow>
          <coneGeometry args={[0.82, 1.1, 4]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.55} />
        </mesh>
      </group>

      {/* two bronze figures on plinths either side */}
      {[-12.5, 12.5].map((x, sIdx) => (
        <group key={sIdx} position={[x, 0, 31.5]}>
          <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.1, 1.8, 2.1]} />
            <meshStandardMaterial color="#d6d3d1" roughness={0.65} />
          </mesh>
          <mesh position={[0, 2.75, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.42, 1.9, 12]} />
            <meshStandardMaterial color="#3f2e21" metalness={0.65} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* the main block */}
      <group position={[0, 0, 6.0]}>
        <mesh position={[0, 6.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[86, 13.2, 18.5]} />
          <meshStandardMaterial color="#f5f1e6" roughness={0.72} />
        </mesh>
        <pointLight position={[0, 4.5, 2]} color="#fde68a" intensity={isDusk ? 10 : 3.5} distance={24} />
        {[0.15, 4.5, 8.85].map((yDeck, idx) => (
          <mesh key={idx} position={[0, yDeck, 0]} castShadow receiveShadow>
            <boxGeometry args={[88.4, 0.35, 22.4]} />
            <meshStandardMaterial color="#faf8f5" roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 14.8, 0]} castShadow>
          <boxGeometry args={[89.2, 3.2, 23.2]} />
          <meshStandardMaterial color="#9a3412" roughness={0.68} />
        </mesh>
        <mesh position={[0, 16.5, 0]} castShadow>
          <boxGeometry args={[68.0, 0.6, 4.0]} />
          <meshStandardMaterial color="#7c2d12" roughness={0.68} />
        </mesh>
        {Array.from({ length: 21 }).map((_, cIdx) => (
          <mesh key={cIdx} position={[-40.0 + cIdx * 4.0, 6.6, 10.6]} castShadow>
            <boxGeometry args={[0.62, 13.0, 0.72]} />
            <meshStandardMaterial color="#faf8f5" roughness={0.48} />
          </mesh>
        ))}
        {Array.from({ length: 18 }).map((_, wIdx) => {
          const x = -34.0 + wIdx * 4.0;
          if (Math.abs(x) < 6.5) return null;
          return (
            <group key={wIdx}>
              {[2.3, 6.6, 10.9].map((yWin, fIdx) => (
                <mesh key={fIdx} position={[x, yWin, 9.32]}>
                  <boxGeometry args={[1.65, 2.4, 0.12]} />
                  <meshStandardMaterial {...lit(isDusk, '#1e293b', '#fcd34d', '#f59e0b', 0.75)} />
                </mesh>
              ))}
            </group>
          );
        })}

        {/* the clock tower over the front door, with the name board */}
        <group position={[0, 0, 9.2]}>
          <mesh position={[0, 9.2, 1.4]} castShadow receiveShadow>
            <boxGeometry args={[12.8, 18.4, 6.2]} />
            <meshStandardMaterial color="#f8f5ec" roughness={0.62} />
          </mesh>
          <mesh position={[0, 2.8, 4.55]}>
            <boxGeometry args={[5.4, 5.4, 0.25]} />
            <meshStandardMaterial {...lit(isDusk, '#0f172a', '#fde68a', '#f59e0b', 0.8)} />
          </mesh>
          <RoundedBox args={[8.6, 0.9, 0.3]} radius={0.08} position={[0, 6.4, 4.55]}>
            <meshStandardMaterial color="#1e293b" roughness={0.4} />
          </RoundedBox>
          <Text font={LABEL_FONT} position={[0, 6.4, 4.74]} fontSize={0.44} color="#fbbf24" anchorX="center" anchorY="middle">
            GOVERNMENT BUILDINGS
          </Text>
          <mesh position={[0, 21.8, 1.4]} castShadow>
            <boxGeometry args={[8.4, 6.8, 6.2]} />
            <meshStandardMaterial color="#faf8f5" roughness={0.55} />
          </mesh>
          {([
            { pos: [0, 22.2, 4.56], rot: [0, 0, 0] },
            { pos: [0, 22.2, -1.76], rot: [0, Math.PI, 0] },
            { pos: [-4.26, 22.2, 1.4], rot: [0, -Math.PI / 2, 0] },
            { pos: [4.26, 22.2, 1.4], rot: [0, Math.PI / 2, 0] },
          ] as { pos: [number, number, number]; rot: [number, number, number] }[]).map((face, fIdx) => (
            <group key={fIdx} position={face.pos} rotation={face.rot}>
              <mesh>
                <circleGeometry args={[2.05, 32]} />
                <meshStandardMaterial color="#ffffff" emissive={isDusk ? '#fef08a' : '#e2e8f0'} emissiveIntensity={isDusk ? 1.15 : 0.25} />
              </mesh>
              <mesh position={[0, 0.45, 0.03]}>
                <boxGeometry args={[0.12, 1.15, 0.04]} />
                <meshStandardMaterial color="#0f172a" />
              </mesh>
              <mesh position={[0.38, 0, 0.03]} rotation={[0, 0, Math.PI / 2]}>
                <boxGeometry args={[0.12, 0.85, 0.04]} />
                <meshStandardMaterial color="#0f172a" />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 26.5, 1.4]} castShadow>
            <cylinderGeometry args={[3.3, 3.6, 2.6, 8]} />
            <meshStandardMaterial color="#faf8f5" roughness={0.5} />
          </mesh>
          <mesh position={[0, 27.8, 1.4]} castShadow>
            <sphereGeometry args={[3.35, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#0f766e" roughness={0.38} metalness={0.35} />
          </mesh>
          <mesh position={[0, 32.4, 1.4]}>
            <cylinderGeometry args={[0.06, 0.1, 3.6, 8]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.6} />
          </mesh>
        </group>
      </group>

      {/* the two rear wings */}
      {[-36.5, 36.5].map((xWing, wIdx) => (
        <group key={wIdx} position={[xWing, 0, -14.5]}>
          <mesh position={[0, 5.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[15.5, 10.4, 26.0]} />
            <meshStandardMaterial color="#f5f1e6" roughness={0.72} />
          </mesh>
          <mesh position={[0, 11.6, 0]} castShadow>
            <boxGeometry args={[16.8, 2.4, 27.4]} />
            <meshStandardMaterial color="#9a3412" roughness={0.68} />
          </mesh>
        </group>
      ))}

      {/* teleport pads */}
      <group ref={pulseRef}>
        {GOV_BUILDING_TELEPORT_ANCHORS.map((anchor) => {
          const isActive = activeAnchorId === anchor.id;
          return (
            <group
              key={anchor.id}
              position={[anchor.localPosition[0], anchor.localPosition[1] + 0.04, anchor.localPosition[2]]}
              onClick={(e) => { e.stopPropagation(); handlePadClick(anchor); }}
            >
              <Ring args={[0.48, 0.72, 32]} rotation={[-Math.PI / 2, 0, 0]}>
                <meshStandardMaterial
                  color={isActive ? '#38bdf8' : '#0284c7'}
                  emissive={isActive ? '#38bdf8' : '#0369a1'}
                  emissiveIntensity={isActive ? 1.4 : 0.65}
                  side={THREE.DoubleSide}
                />
              </Ring>
              <Text font={LABEL_FONT} position={[0, 0.5, 0]} fontSize={0.25} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="#0f172a">
                {anchor.label}
              </Text>
            </group>
          );
        })}
      </group>
    </group>
  );
}
