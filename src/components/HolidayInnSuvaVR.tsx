import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Text, RoundedBox, Ring } from '@react-three/drei';
import { XROrigin, TeleportTarget, useXRInputSourceState } from '@react-three/xr';
import { LABEL_FONT } from './labelFont';
import { createHolidayInnRoofTextures } from '../utils/proceduralTextures';

export type CameraMode =
  | 'aerial'
  | 'entrance'
  | 'harbour'
  | 'courtyard'
  | 'walkthrough';

export interface TeleportAnchor {
  id: string;
  label: string;
  position: [number, number, number];
  rotationY: number;
}

export const TELEPORT_ANCHORS: TeleportAnchor[] = [
  { id: 'porte-cochere', label: 'Victoria Parade Entrance', position: [0, 0, 18.8], rotationY: 0 },
  { id: 'lobby-center', label: 'Main Lobby & Reception', position: [0, 0.03, 12.6], rotationY: 0 },
  { id: 'pool-deck', label: 'Courtyard Pool Deck', position: [-1.8, 0.02, -1.2], rotationY: Math.PI },
  { id: 'seawall-bure', label: 'Suva Harbour Seawall', position: [0, 0, -12.4], rotationY: 0 },
  { id: 'sirocco-terrace', label: 'Sirocco Dining Terrace', position: [-6.5, 0.02, 5.2], rotationY: -Math.PI / 6 },
  { id: 'upper-balcony', label: '2nd Floor Harbour View', position: [-11.2, 3.25, -12.6], rotationY: 0 },
];

export const CAMERA_PRESETS: Record<
  CameraMode,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  aerial: { pos: [-26, 28, 34], target: [0, 2, -2] },
  entrance: { pos: [0, 3.6, 27], target: [0, 2.8, 12] },
  harbour: { pos: [0, 8, -32], target: [0, 2.5, -4] },
  courtyard: { pos: [-8, 6.5, -14], target: [2, 2, 4] },
  walkthrough: { pos: [0, 1.75, 19.5], target: [0, 1.75, 10] },
};

// The compound's own small harbour plane was replaced by SuvaPeninsulaHarbourWater, which covers
// the whole peninsula and stops at the seawall.

export function CoconutPalms() {
  const groupRef = useRef<THREE.Group>(null);
  const palmPositions: [number, number, number, number][] = useMemo(
    () => [
      [-15.5, 0, -12.6, 1.05], [-10.2, 0, -12.8, 0.92], [-4.2, 0, -12.5, 1.12],
      [1.8, 0, -12.7, 0.98], [7.6, 0, -12.5, 1.08], [13.4, 0, -12.8, 0.95],
      [17.5, 0, -12.4, 1.02], [8.2, 0, -4.5, 0.9], [-8.5, 0, -6.2, 0.94],
      [-15.8, 0, 18.2, 1.0], [15.8, 0, 18.2, 1.04],
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    groupRef.current.children.forEach((palm, i) => {
      palm.rotation.z = Math.sin(t * 1.1 + i * 0.9) * 0.025;
      palm.rotation.x = Math.cos(t * 0.9 + i * 1.2) * 0.02;
    });
  });

  return (
    <group ref={groupRef}>
      {palmPositions.map(([x, y, z, scale], idx) => (
        <group key={idx} position={[x, y, z]} scale={[scale, scale, scale]} rotation={[0, idx * 1.1, 0]}>
          {[0, 1, 2, 3, 4, 5].map((seg) => (
            <mesh key={seg} position={[Math.sin(seg * 0.16) * 0.22, seg * 1.05 + 0.5, 0]} rotation={[0, 0, -seg * 0.035]} castShadow>
              <cylinderGeometry args={[0.16 - seg * 0.012, 0.2 - seg * 0.012, 1.12, 8]} />
              <meshStandardMaterial color="#5c3a21" roughness={0.9} />
            </mesh>
          ))}
          <group position={[0.38, 6.2, 0]}>
            {Array.from({ length: 9 }).map((_, fIdx) => {
              const angle = (fIdx / 9) * Math.PI * 2;
              const tilt = fIdx % 2 === 0 ? 0.58 : 0.85;
              return (
                <group key={fIdx} rotation={[0, angle, 0]}>
                  <mesh position={[1.35, -0.25, 0]} rotation={[0, 0, -tilt]} castShadow>
                    <boxGeometry args={[2.8, 0.05, 0.62]} />
                    <meshStandardMaterial color={fIdx % 2 === 0 ? '#15803d' : '#166534'} roughness={0.75} />
                  </mesh>
                </group>
              );
            })}
          </group>
        </group>
      ))}
    </group>
  );
}

// One set of roof textures shared by every Holiday Inn roof; one tile covers about 7.5 m of roof
let roofTextures: ReturnType<typeof createHolidayInnRoofTextures> | null = null;
function holidayInnRoofTextures() {
  if (!roofTextures) {
    roofTextures = createHolidayInnRoofTextures(1, 1);
  }
  return roofTextures;
}

/** Roof UVs per triangle: v runs down the slope so the courses lie parallel to the eaves. */
function roofUVs(tris: number[]) {
  const uv: number[] = [];
  const TILE = 7.5;
  for (let t = 0; t < tris.length; t += 9) {
    const ax = tris[t], az = tris[t + 2], bx = tris[t + 3], bz = tris[t + 5], cx = tris[t + 6], cz = tris[t + 8];
    const ay = tris[t + 1], by = tris[t + 4], cy = tris[t + 7];
    // Face normal's horizontal part says which way the slope falls
    const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
    const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const facesZ = Math.abs(nz) >= Math.abs(nx);
    for (const [x, z] of [[ax, az], [bx, bz], [cx, cz]]) {
      uv.push(facesZ ? x / TILE : z / TILE, facesZ ? z / TILE : x / TILE);
    }
  }
  return uv;
}

export function HipRoof({ width, depth, height, position }: { width: number; depth: number; height: number; position: [number, number, number] }) {
  const roofGeo = useMemo(() => {
    const hw = width / 2, hd = depth / 2;
    const ridgeHalf = Math.max(0, (Math.max(width, depth) - Math.min(width, depth)) / 2);
    const alongX = width >= depth;
    const r1 = alongX ? [-ridgeHalf, height, 0] : [0, height, -ridgeHalf];
    const r2 = alongX ? [ridgeHalf, height, 0] : [0, height, ridgeHalf];
    const cFL = [-hw, 0, hd], cFR = [hw, 0, hd], cBR = [hw, 0, -hd], cBL = [-hw, 0, -hd];
    const tris = alongX
      ? [...cFL, ...cFR, ...r2, ...cFL, ...r2, ...r1, ...cFR, ...cBR, ...r2, ...cBR, ...cBL, ...r1, ...cBR, ...r1, ...r2, ...cBL, ...cFL, ...r1]
      : [...cFL, ...cFR, ...r2, ...cFR, ...cBR, ...r1, ...cFR, ...r1, ...r2, ...cBR, ...cBL, ...r1, ...cBL, ...cFL, ...r2, ...cBL, ...r2, ...r1];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(roofUVs(tris), 2));
    geo.computeVertexNormals();
    return geo;
  }, [width, depth, height]);
  const roofTex = useMemo(() => holidayInnRoofTextures(), []);

  return (
    <group position={position}>
      <mesh geometry={roofGeo} castShadow receiveShadow>
        <meshStandardMaterial map={roofTex.map} bumpMap={roofTex.bumpMap} bumpScale={1.2} roughness={0.62} metalness={0.25} />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[width + 0.16, 0.22, depth + 0.16]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
    </group>
  );
}

export function GuestroomWing({ position, isDusk, onTeleport }: { position: [number, number, number]; isDusk: boolean; onTeleport: (pt: THREE.Vector3) => void }) {
  const bays = 8, wingLength = 22, baySpacing = wingLength / bays;
  return (
    <group position={position}>
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 6.4, wingLength]} />
        <meshStandardMaterial color="#f4f1ea" roughness={0.75} />
      </mesh>
      <TeleportTarget onTeleport={onTeleport}>
        <mesh position={[0, 3.2, 0]}>
          <boxGeometry args={[6.9, 0.24, wingLength + 0.4]} />
          <meshStandardMaterial color="#ffffff" roughness={0.45} />
        </mesh>
      </TeleportTarget>
      <HipRoof width={7.4} depth={wingLength + 1.0} height={2.5} position={[0, 6.5, 0]} />
      {[0, 1].map((floor) =>
        Array.from({ length: bays }).map((_, b) => {
          const z = -wingLength / 2 + baySpacing * (b + 0.5);
          const y = floor * 3.15 + 1.45;
          return (
            <group key={`${floor}-${b}`} position={[0, y, z]}>
              <mesh position={[0, 0, -baySpacing / 2 + 0.08]}>
                <boxGeometry args={[6.95, 2.8, 0.14]} />
                <meshStandardMaterial color="#e7e3d8" />
              </mesh>
              <mesh position={[0, 0.1, 0]}>
                <boxGeometry args={[6.46, 2.2, baySpacing - 0.35]} />
                <meshStandardMaterial color={isDusk ? '#fbbf24' : '#1e293b'} emissive={isDusk ? '#f59e0b' : '#000000'} emissiveIntensity={isDusk ? 0.75 : 0} roughness={0.2} />
              </mesh>
              {[-3.38, 3.38].map((xSide, sIdx) => (
                <mesh key={sIdx} position={[xSide, -0.82, 0]} castShadow>
                  <boxGeometry args={[0.12, 1.05, baySpacing - 0.18]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.4} />
                </mesh>
              ))}
            </group>
          );
        })
      )}
    </group>
  );
}

export function FrontLobbyAndEntrance({ isDusk, onTeleport }: { isDusk: boolean; onTeleport: (pt: THREE.Vector3) => void }) {
  return (
    <group position={[0, 0, 12.5]}>
      <mesh position={[-8.8, 1.65, 0]} castShadow receiveShadow><boxGeometry args={[11.2, 3.3, 6.8]} /><meshStandardMaterial color="#f4f1ea" roughness={0.75} /></mesh>
      <mesh position={[8.8, 1.65, 0]} castShadow receiveShadow><boxGeometry args={[11.2, 3.3, 6.8]} /><meshStandardMaterial color="#f4f1ea" roughness={0.75} /></mesh>
      <mesh position={[0, 4.95, 0]} castShadow receiveShadow><boxGeometry args={[28.8, 3.3, 6.8]} /><meshStandardMaterial color="#f4f1ea" roughness={0.75} /></mesh>
      {Array.from({ length: 10 }).map((_, idx) => (
        <mesh key={idx} position={[-11.5 + idx * 2.55, 5.0, 3.44]}>
          <boxGeometry args={[1.65, 1.85, 0.1]} />
          <meshStandardMaterial color={isDusk ? '#fde68a' : '#334155'} emissive={isDusk ? '#f59e0b' : '#000000'} emissiveIntensity={isDusk ? 0.65 : 0} roughness={0.3} />
        </mesh>
      ))}
      <HipRoof width={29.8} depth={7.8} height={2.7} position={[0, 6.65, 0]} />
      <group position={[0, 3.35, 5.2]}>
        <mesh castShadow receiveShadow><boxGeometry args={[13.6, 0.72, 4.2]} /><meshStandardMaterial color="#cbd5e1" roughness={0.45} /></mesh>
        {/* Name only: no brand badge or logo (project rule) */}
        <Text font={LABEL_FONT} position={[0, 0.02, 2.15]} fontSize={0.68} color="#ffffff" anchorX="center" anchorY="middle">
          Holiday Inn
          <meshStandardMaterial color="#ffffff" emissive="#86efac" emissiveIntensity={isDusk ? 1.1 : 0.25} />
        </Text>
        {[-5.6, 5.6].map((xPillar, idx) => (
          <mesh key={idx} position={[xPillar, -1.75, 1.3]} castShadow><cylinderGeometry args={[0.24, 0.26, 3.35, 16]} /><meshStandardMaterial color="#e2e8f0" roughness={0.5} /></mesh>
        ))}
        {[-3.4, 3.4].map((xTotem, idx) => (
          <group key={idx} position={[xTotem, -2.05, 1.5]}>
            <mesh castShadow><cylinderGeometry args={[0.28, 0.3, 2.6, 16]} /><meshStandardMaterial color="#065f46" emissive="#10b981" emissiveIntensity={isDusk ? 1.4 : 0.55} roughness={0.4} /></mesh>
            <pointLight color="#34d399" intensity={isDusk ? 3.5 : 0.8} distance={6} />
          </group>
        ))}
      </group>
      <group position={[0, 0, 0]}>
        <TeleportTarget onTeleport={onTeleport}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
            <planeGeometry args={[6.4, 6.8]} />
            <meshStandardMaterial color="#e7dcc8" roughness={0.22} metalness={0.1} />
          </mesh>
        </TeleportTarget>
        <pointLight position={[0, 2.95, 0]} color="#fde68a" intensity={6} distance={12} />
        <group position={[-2.15, 0, -0.3]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow><boxGeometry args={[1.1, 1.1, 3.2]} /><meshStandardMaterial color="#5c3317" roughness={0.45} /></mesh>
          <mesh position={[0.05, 1.13, 0]}><boxGeometry args={[1.25, 0.1, 3.35]} /><meshStandardMaterial color="#f8fafc" roughness={0.25} /></mesh>
          <mesh position={[-0.95, 1.75, 0]}><boxGeometry args={[0.08, 2.2, 2.8]} /><meshStandardMaterial color="#d6b88d" roughness={0.85} /></mesh>
        </group>
        <group position={[2.0, 0, -0.4]}>
          <RoundedBox args={[1.8, 0.48, 0.85]} radius={0.08} position={[0, 0.24, -1.0]} castShadow><meshStandardMaterial color="#0f766e" roughness={0.7} /></RoundedBox>
          <RoundedBox args={[1.8, 0.48, 0.85]} radius={0.08} position={[0, 0.24, 1.0]} castShadow><meshStandardMaterial color="#0f766e" roughness={0.7} /></RoundedBox>
          <mesh position={[0, 0.22, 0]} castShadow><boxGeometry args={[1.2, 0.42, 0.75]} /><meshStandardMaterial color="#78350f" roughness={0.4} /></mesh>
        </group>
      </group>
    </group>
  );
}

export function TeleportAnchorPads({ activeAnchorId, onSelectAnchor }: { activeAnchorId: string | null; onSelectAnchor: (anchor: TeleportAnchor) => void }) {
  const pulseRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!pulseRef.current) return;
    const s = 1 + Math.sin(clock.getElapsedTime() * 3.2) * 0.08;
    pulseRef.current.children.forEach((child) => child.scale.set(s, s, 1));
  });
  return (
    <group ref={pulseRef}>
      {TELEPORT_ANCHORS.map((anchor) => {
        const isActive = anchor.id === activeAnchorId;
        return (
          <group key={anchor.id} position={[anchor.position[0], anchor.position[1] + 0.04, anchor.position[2]]} onClick={(e) => { e.stopPropagation(); onSelectAnchor(anchor); }}>
            <Ring args={[0.42, 0.62, 32]} rotation={[-Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color={isActive ? '#34d399' : '#10b981'} emissive={isActive ? '#10b981' : '#059669'} emissiveIntensity={isActive ? 1.4 : 0.65} side={THREE.DoubleSide} />
            </Ring>
            <Text font={LABEL_FONT} position={[0, 0.45, 0]} fontSize={0.22} color="#ffffff" anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="#0f172a">{anchor.label}</Text>
          </group>
        );
      })}
    </group>
  );
}

export function VRPlayerRig({ xrPosition, xrRotationY, setXrPosition, setXrRotationY }: { xrPosition: [number, number, number]; xrRotationY: number; setXrPosition: React.Dispatch<React.SetStateAction<[number, number, number]>>; setXrRotationY: React.Dispatch<React.SetStateAction<number>> }) {
  const leftController = useXRInputSourceState('controller', 'left');
  const rightController = useXRInputSourceState('controller', 'right');
  const snapCooldown = useRef(0);
  const { camera } = useThree();

  useFrame((_, delta) => {
    if (snapCooldown.current > 0) snapCooldown.current -= delta;
    const leftStick = leftController?.gamepad?.['xr-standard-thumbstick'];
    if (leftStick && (Math.abs(leftStick.xAxis ?? 0) > 0.15 || Math.abs(leftStick.yAxis ?? 0) > 0.15)) {
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      forward.y = 0; forward.normalize();
      const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
      const speed = 4.2 * delta;
      setXrPosition(([x, y, z]) => [
        x + (right.x * (leftStick.xAxis ?? 0) - forward.x * (leftStick.yAxis ?? 0)) * speed,
        y,
        z + (right.z * (leftStick.xAxis ?? 0) - forward.z * (leftStick.yAxis ?? 0)) * speed,
      ]);
    }
    const rightStick = rightController?.gamepad?.['xr-standard-thumbstick'];
    if (rightStick && Math.abs(rightStick.xAxis ?? 0) > 0.65 && snapCooldown.current <= 0) {
      setXrRotationY((r) => r + ((rightStick.xAxis ?? 0) > 0 ? -1 : 1) * (Math.PI / 6));
      snapCooldown.current = 0.35;
    }
  });

  return <XROrigin position={xrPosition} rotation={[0, xrRotationY, 0]} />;
}

export interface HolidayInnSuvaVRProps {
  isDusk: boolean;
  activeAnchorId: string | null;
  /** Ray teleport onto any TeleportTarget surface (point is in world space). */
  onTeleport: (pt: THREE.Vector3) => void;
  /** Click or trigger on one of the 6 anchor pads (anchor is in compound-local space). */
  onSelectAnchor: (anchor: TeleportAnchor) => void;
}

/**
 * Holiday Inn Suva compound: lobby and covered entrance, two 2-storey guest wings,
 * coconut palms and the 6 teleport anchor pads. Mount it inside SuvaCityHolidayInnMount
 * so it sits on its real Victoria Parade site; the city scene owns the XR store, the
 * player rig and the isDusk lighting state.
 */
export function HolidayInnSuvaVR({ isDusk, activeAnchorId, onTeleport, onSelectAnchor }: HolidayInnSuvaVRProps) {
  return (
    <group name="holiday-inn-suva-vr">
      <FrontLobbyAndEntrance isDusk={isDusk} onTeleport={onTeleport} />
      <GuestroomWing position={[-11.2, 0, -1.8]} isDusk={isDusk} onTeleport={onTeleport} />
      <GuestroomWing position={[11.2, 0, -1.8]} isDusk={isDusk} onTeleport={onTeleport} />
      <CoconutPalms />
      <TeleportAnchorPads activeAnchorId={activeAnchorId} onSelectAnchor={onSelectAnchor} />
    </group>
  );
}

export default HolidayInnSuvaVR;
