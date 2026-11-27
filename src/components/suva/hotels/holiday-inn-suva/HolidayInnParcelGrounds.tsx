import React from 'react';
import * as THREE from 'three';
import { TeleportTarget } from '@react-three/xr';

interface HolidayInnParcelGroundsProps {
  isDusk: boolean;
  onTeleport: (pt: THREE.Vector3) => void;
}

/**
 * Exact 42m (along Victoria Parade) x 36m (street-to-seawall) parcel footprint
 * for Holiday Inn Suva (18°08'06.0"S 178°25'42.6"E).
 * Leaves adjacent Grand Pacific Hotel & Thurston Gardens lots unobstructed.
 */
export function HolidayInnParcelGrounds({
  isDusk,
  onTeleport,
}: HolidayInnParcelGroundsProps) {
  return (
    <group name="holiday-inn-parcel-grounds">
      {/* Exact 42m x 36m Tropical Resort Lawn (z: -14.2 seawall to +21.8 Victoria Parade curb) */}
      <TeleportTarget onTeleport={onTeleport}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.01, 3.8]}
          receiveShadow
        >
          <planeGeometry args={[42, 36]} />
          <meshStandardMaterial
            color={isDusk ? '#17381b' : '#2f7334'}
            roughness={0.9}
          />
        </mesh>
      </TeleportTarget>

      {/* Parcel-Bounded Concrete Seawall (42m waterfront frontage) */}
      <mesh position={[0, 0.12, -14.1]} castShadow receiveShadow>
        <boxGeometry args={[42.4, 0.85, 0.65]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.85} />
      </mesh>

      {/* Side Property Boundary Hedges / Low Stone Walls (West & East Lot Lines) */}
      {[-20.85, 20.85].map((xEdge, idx) => (
        <mesh key={idx} position={[xEdge, 0.45, 3.8]} castShadow receiveShadow>
          <boxGeometry args={[0.35, 0.9, 35.8]} />
          <meshStandardMaterial
            color={isDusk ? '#143318' : '#1e5624'}
            roughness={0.92}
          />
        </mesh>
      ))}

      {/* Teleportable Courtyard Pool Deck */}
      <TeleportTarget onTeleport={onTeleport}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.025, -2.5]}
          receiveShadow
        >
          <planeGeometry args={[15.5, 11.5]} />
          <meshStandardMaterial color="#e5dccb" roughness={0.75} />
        </mesh>
      </TeleportTarget>

      {/* Main Swimming Pool */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.4, 0.055, -2.6]}>
        <planeGeometry args={[8.4, 5.4]} />
        <meshStandardMaterial
          color="#06b6d4"
          emissive={isDusk ? '#0891b2' : '#000000'}
          emissiveIntensity={isDusk ? 0.65 : 0}
          roughness={0.12}
        />
      </mesh>

      {/* Kids Square Pool */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.6, 0.055, -3.4]}>
        <planeGeometry args={[2.5, 2.5]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive={isDusk ? '#0284c7' : '#000000'}
          emissiveIntensity={isDusk ? 0.6 : 0}
          roughness={0.12}
        />
      </mesh>

      {/* Waterfront Thatched Fijian Bure Pavilions */}
      {[-4.2, 4.2].map((xBure, idx) => (
        <group key={idx} position={[xBure, 0, -10.8]}>
          {[
            [-0.85, -0.85],
            [0.85, -0.85],
            [-0.85, 0.85],
            [0.85, 0.85],
          ].map(([px, pz], pIdx) => (
            <mesh key={pIdx} position={[px, 1.1, pz]} castShadow>
              <cylinderGeometry args={[0.09, 0.1, 2.2, 8]} />
              <meshStandardMaterial color="#5c3a21" />
            </mesh>
          ))}
          <mesh position={[0, 2.65, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[1.85, 1.25, 4]} />
            <meshStandardMaterial color="#854d0e" roughness={0.95} />
          </mesh>
        </group>
      ))}

      {/* Victoria Parade Porte-Cochere Driveway Apron (stops at z = +21.8 street curb) */}
      <TeleportTarget onTeleport={onTeleport}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.025, 18.65]}
          receiveShadow
        >
          <planeGeometry args={[14.5, 6.3]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
        </mesh>
      </TeleportTarget>
    </group>
  );
}