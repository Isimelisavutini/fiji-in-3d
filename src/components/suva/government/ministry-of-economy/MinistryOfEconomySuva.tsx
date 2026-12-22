import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Ring, Text } from '@react-three/drei';
import { TeleportTarget } from '@react-three/xr';
import { gpsToSuvaWorld } from '../../SuvaCityHolidayInnMount';
import { LABEL_FONT } from '../../labelFont';

/**
 * Photo-based reconstruction of Ro Lalabalavu House, Ministry of Economy,
 * 370 Victoria Parade, Suva. Footprint dimensions and floor heights are
 * estimated from the supplied street photographs; not survey measurements.
 */
export const MINISTRY_OF_ECONOMY_SUVA_GPS = {
  lat: -18.14374,
  lon: 178.42285,
  // Local +Z faces the Victoria Parade frontage.
  headingRad: Math.PI / 2,
};

export interface MinistryTeleportAnchor {
  id: string;
  label: string;
  position: [number, number, number];
}

export const MINISTRY_TELEPORT_ANCHORS: MinistryTeleportAnchor[] = [
  { id: 'moe-front-gate', label: 'Victoria Parade Front Gate', position: [0, 0.08, 23] },
  { id: 'moe-main-entrance', label: 'Main Entrance & Canopy', position: [0, 0.08, 13.8] },
  { id: 'moe-side-approach', label: 'Side Building Approach', position: [-31, 0.08, 5] },
];

interface MinistryOfEconomySuvaProps {
  isDusk?: boolean;
  onTeleport?: (point: THREE.Vector3) => void;
  onSelectAnchor?: (worldPosition: [number, number, number], worldRotationY: number, id: string) => void;
  activeAnchorId?: string | null;
}

const WALL = '#c8cbd0';
const WALL_LIGHT = '#e5e7e9';
const CONCRETE = '#858b91';
const GLASS = '#102b3b';
const GLASS_LIT = '#f5c978';
const DARK = '#20272d';
const TEAL = '#087d8c';
const TRIM = '#f0f1ef';

function useMaterials(isDusk: boolean) {
  return useMemo(() => ({
    wall: new THREE.MeshStandardMaterial({ color: WALL, roughness: 0.78 }),
    lightWall: new THREE.MeshStandardMaterial({ color: WALL_LIGHT, roughness: 0.7 }),
    concrete: new THREE.MeshStandardMaterial({ color: CONCRETE, roughness: 0.86 }),
    glass: new THREE.MeshStandardMaterial({
      color: isDusk ? GLASS_LIT : GLASS,
      roughness: 0.2,
      metalness: 0.42,
      emissive: isDusk ? '#8b5b24' : '#000000',
      emissiveIntensity: isDusk ? 0.55 : 0,
    }),
    dark: new THREE.MeshStandardMaterial({ color: DARK, roughness: 0.72 }),
    teal: new THREE.MeshStandardMaterial({ color: TEAL, metalness: 0.35, roughness: 0.4 }),
    trim: new THREE.MeshStandardMaterial({ color: TRIM, roughness: 0.55 }),
    roof: new THREE.MeshStandardMaterial({ color: '#30383e', roughness: 0.72, metalness: 0.25 }),
  }), [isDusk]);
}

function Block({
  position, size, material, castShadow = true,
}: {
  position: [number, number, number];
  size: [number, number, number];
  material: THREE.Material;
  castShadow?: boolean;
}) {
  return (
    <mesh position={position} castShadow={castShadow} receiveShadow material={material}>
      <boxGeometry args={size} />
    </mesh>
  );
}

function WindowGrid({
  width, floors, bays, z, baseY, materials, vertical = false,
}: {
  width: number; floors: number; bays: number; z: number; baseY: number;
  materials: ReturnType<typeof useMaterials>; vertical?: boolean;
}) {
  const spacing = width / bays;
  return (
    <group>
      {Array.from({ length: floors }, (_, floor) =>
        Array.from({ length: bays }, (_, bay) => {
          const x = -width / 2 + spacing * (bay + 0.5);
          const y = baseY + floor * 3.55 + 1.95;
          return (
            <group key={`${floor}-${bay}`} position={[x, y, z]}>
              <Block position={[0, 0, 0]} size={[spacing * 0.72, 2.25, 0.12]} material={materials.dark} />
              <Block position={[0, 0.02, 0.085]} size={[spacing * 0.62, 2.02, 0.045]} material={materials.glass} castShadow={false} />
              <Block position={[-spacing * 0.34, 0, 0.12]} size={[0.11, 2.28, 0.16]} material={materials.trim} />
              <Block position={[spacing * 0.34, 0, 0.12]} size={[0.11, 2.28, 0.16]} material={materials.trim} />
              <Block position={[0, -1.2, 0.13]} size={[spacing * 0.77, 0.13, 0.2]} material={materials.trim} />
              {vertical && <Block position={[0, 0, -0.06]} size={[0.07, 2.2, 0.08]} material={materials.trim} />}
            </group>
          );
        })
      )}
    </group>
  );
}

function CurvedStairLanding({ y, materials }: { y: number; materials: ReturnType<typeof useMaterials> }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const r = 3.65;
    shape.moveTo(0, -r);
    shape.absarc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);
    shape.lineTo(0, -r);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.38, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.07, bevelThickness: 0.06 });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  const rail = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = -Math.PI / 2 + (Math.PI * i) / 24;
      pts.push(new THREE.Vector3(3.25 * Math.cos(a), 1.12, 3.25 * Math.sin(a)));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.09, 8, false);
  }, []);

  return (
    <group position={[0, y, 0]}>
      <mesh geometry={geometry} material={materials.dark} castShadow receiveShadow />
      <mesh geometry={rail} material={materials.dark} castShadow />
      {Array.from({ length: 9 }, (_, i) => {
        const a = -Math.PI / 2 + (Math.PI * i) / 8;
        return (
          <Block
            key={i}
            position={[3.22 * Math.cos(a), 0.55, 3.22 * Math.sin(a)]}
            size={[0.09, 1.1, 0.09]}
            material={materials.dark}
          />
        );
      })}
      <Block position={[0.12, 0.05, 0]} size={[0.42, 0.48, 0.48]} material={materials.concrete} />
    </group>
  );
}

function SpiralStairTower({ materials, floors }: { materials: ReturnType<typeof useMaterials>; floors: number }) {
  const height = floors * 3.55 + 2.8;
  return (
    <group name="ministry-spiral-stair-tower" position={[25.4, 0, 0]}>
      <Block position={[0, height / 2, 0]} size={[8.6, height, 10.8]} material={materials.wall} />
      <Block position={[0, height / 2, 5.46]} size={[8.9, height + 0.2, 0.3]} material={materials.lightWall} />
      {Array.from({ length: floors }, (_, i) => (
        <CurvedStairLanding key={i} y={2.2 + i * 3.55} materials={materials} />
      ))}
      <Block position={[0, height + 0.28, 0]} size={[11.8, 0.5, 14.2]} material={materials.roof} />
      <Block position={[0, height + 0.62, 0]} size={[10.8, 0.18, 13.2]} material={materials.trim} />
    </group>
  );
}

function EntranceCanopy({ materials }: { materials: ReturnType<typeof useMaterials> }) {
  return (
    <group name="ministry-main-entrance" position={[0, 0, 11.2]}>
      <Block position={[0, 4.9, 1.25]} size={[38, 0.85, 7.2]} material={materials.dark} />
      <Block position={[0, 5.37, 1.25]} size={[38.6, 0.16, 7.7]} material={materials.teal} />
      <Block position={[0, 2.15, 4.82]} size={[23, 4.25, 0.18]} material={materials.glass} castShadow={false} />
      {[-11, -5.5, 0, 5.5, 11].map((x) => (
        <Block key={x} position={[x, 2.15, 4.94]} size={[0.16, 4.3, 0.28]} material={materials.dark} />
      ))}
      {[-16, 16].map((x) => (
        <Block key={x} position={[x, 2.5, 1.2]} size={[0.42, 5, 0.42]} material={materials.concrete} />
      ))}
      <Block position={[0, 6.05, 4.99]} size={[11.8, 1.1, 0.35]} material={materials.trim} />
      <Text
        font={LABEL_FONT}
        position={[0, 6.05, 5.2]}
        fontSize={0.65}
        color="#17212a"
        anchorX="center"
        anchorY="middle"
        maxWidth={11}
      >
        MINISTRY OF ECONOMY
      </Text>
      <Block position={[0, 0.18, 5.4]} size={[24, 0.36, 8.5]} material={materials.concrete} />
      {Array.from({ length: 5 }, (_, i) => (
        <Block key={i} position={[0, 0.1 + i * 0.1, 9.8 + i * 0.28]} size={[17, 0.18, 0.3]} material={materials.trim} />
      ))}
    </group>
  );
}

function SideWing({ materials }: { materials: ReturnType<typeof useMaterials> }) {
  const floors = 5;
  const width = 30;
  return (
    <group name="ministry-adjoining-office-wing" position={[-39, 0, -1.5]}>
      <Block position={[0, 9.1, 0]} size={[width, 18.2, 16]} material={materials.concrete} />
      <WindowGrid width={width - 1} floors={floors} bays={7} z={8.12} baseY={0.3} materials={materials} />
      {Array.from({ length: floors }, (_, i) => (
        <Block key={i} position={[0, 0.35 + i * 3.55, 8.35]} size={[width + 1.4, 0.18, 0.7]} material={materials.trim} />
      ))}
      <Block position={[0, 18.5, 0]} size={[width + 2, 0.55, 17.2]} material={materials.roof} />
    </group>
  );
}

function LandscapeAndBoundary({ materials }: { materials: ReturnType<typeof useMaterials> }) {
  return (
    <group name="ministry-landscape">
      {[-28, -17, 18, 31].map((x, i) => (
        <group key={i} position={[x, 0, 19.8]}>
          <Block position={[0, 0.38, 0]} size={[5.8, 0.76, 1.6]} material={materials.concrete} />
          <Block position={[0, 0.82, 0]} size={[5.5, 0.22, 1.35]} material={materials.teal} />
          <mesh position={[0, 1.15, 0]} castShadow>
            <sphereGeometry args={[1.0, 10, 8]} />
            <meshStandardMaterial color={i % 2 ? '#2e713d' : '#3d8745'} roughness={0.9} />
          </mesh>
        </group>
      ))}
      <Block position={[0, 0.62, 25.3]} size={[69, 1.2, 0.55]} material={materials.concrete} />
      {Array.from({ length: 36 }, (_, i) => (
        <Block key={i} position={[-34 + i * 1.95, 0.9, 25.3]} size={[0.08, 1.0, 0.12]} material={materials.teal} />
      ))}
      {[-34, 0, 34].map((x) => (
        <Block key={x} position={[x, 1.25, 25.3]} size={[0.7, 2.5, 0.7]} material={materials.lightWall} />
      ))}
    </group>
  );
}

export function MinistryOfEconomySuva({
  isDusk = false,
  onTeleport,
  onSelectAnchor,
  activeAnchorId,
}: MinistryOfEconomySuvaProps) {
  const worldPosition = useMemo(() => {
    const [x, , z] = gpsToSuvaWorld(
      MINISTRY_OF_ECONOMY_SUVA_GPS.lat,
      MINISTRY_OF_ECONOMY_SUVA_GPS.lon
    );
    return [x, 0.03, z] as [number, number, number];
  }, []);

  const materials = useMaterials(isDusk);
  const pulseRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const pulse = 1 + Math.sin(clock.getElapsedTime() * 2.8) * 0.07;
    pulseRef.current.children.forEach((child) => child.scale.set(pulse, pulse, 1));
  });

  const handleAnchor = (anchor: MinistryTeleportAnchor) => {
    if (!onSelectAnchor) return;
    const h = MINISTRY_OF_ECONOMY_SUVA_GPS.headingRad;
    const cos = Math.cos(h), sin = Math.sin(h);
    const [lx, ly, lz] = anchor.position;
    const wx = worldPosition[0] + lx * cos + lz * sin;
    const wz = worldPosition[2] - lx * sin + lz * cos;
    onSelectAnchor([wx, ly + 0.03, wz], h, anchor.id);
  };

  const ground = (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4, 0.015, 3]} receiveShadow>
      <planeGeometry args={[76, 52]} />
      <meshStandardMaterial color={isDusk ? '#344c35' : '#63834a'} roughness={1} />
    </mesh>
  );

  return (
    <group
      name="landmark-ministry-of-economy-suva"
      position={worldPosition}
      rotation={[0, MINISTRY_OF_ECONOMY_SUVA_GPS.headingRad, 0]}
    >
      {onTeleport ? <TeleportTarget onTeleport={onTeleport}>{ground}</TeleportTarget> : ground}
      <group name="ministry-main-tower">
        <Block position={[0, 15.3, 0]} size={[54, 30.6, 21.5]} material={materials.wall} />
        <Block position={[0, 0.35, 0]} size={[55.4, 0.7, 22.4]} material={materials.concrete} />
        <WindowGrid width={48} floors={8} bays={12} z={10.82} baseY={0.45} materials={materials} />
        <WindowGrid width={48} floors={8} bays={12} z={-10.82} baseY={0.45} materials={materials} />
        <group position={[27.05, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <WindowGrid width={20.5} floors={8} bays={5} z={0} baseY={0.45} materials={materials} vertical />
        </group>
        <group position={[-27.05, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <WindowGrid width={20.5} floors={8} bays={5} z={0} baseY={0.45} materials={materials} vertical />
        </group>
        {Array.from({ length: 8 }, (_, i) => (
          <Block key={i} position={[0, 0.55 + i * 3.55, 0]} size={[55.4, 0.2, 22.2]} material={materials.lightWall} />
        ))}
        {Array.from({ length: 13 }, (_, i) => (
          <Block key={i} position={[-24 + i * 4, 15.4, 10.95]} size={[0.24, 29.8, 0.42]} material={materials.concrete} />
        ))}
        <Block position={[0, 30.9, 0]} size={[58.2, 0.55, 25.2]} material={materials.roof} />
        <Block position={[0, 31.22, 0]} size={[56.8, 0.18, 23.8]} material={materials.trim} />
        <Block position={[0, 31.55, 0]} size={[53.5, 0.24, 21.5]} material={materials.dark} />
        <SpiralStairTower materials={materials} floors={8} />
        <EntranceCanopy materials={materials} />
      </group>
      <SideWing materials={materials} />
      <LandscapeAndBoundary materials={materials} />

      <group ref={pulseRef} name="ministry-teleport-anchors">
        {MINISTRY_TELEPORT_ANCHORS.map((anchor) => (
          <group
            key={anchor.id}
            position={[anchor.position[0], anchor.position[1] + 0.05, anchor.position[2]]}
            onClick={(event) => {
              event.stopPropagation();
              handleAnchor(anchor);
            }}
          >
            <Ring args={[0.52, 0.76, 32]} rotation={[-Math.PI / 2, 0, 0]}>
              <meshStandardMaterial
                color={activeAnchorId === anchor.id ? '#38bdf8' : '#0ea5e9'}
                emissive={activeAnchorId === anchor.id ? '#38bdf8' : '#0369a1'}
                emissiveIntensity={activeAnchorId === anchor.id ? 1.5 : 0.7}
                side={THREE.DoubleSide}
              />
            </Ring>
            <Text
              font={LABEL_FONT}
              position={[0, 0.65, 0]}
              fontSize={0.28}
              color="#ffffff"
              anchorX="center"
              anchorY="middle"
              outlineWidth={0.025}
              outlineColor="#0f172a"
            >
              {anchor.label}
            </Text>
          </group>
        ))}
      </group>
    </group>
  );
}

export default MinistryOfEconomySuva;
