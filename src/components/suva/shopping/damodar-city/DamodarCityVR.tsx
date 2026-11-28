import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Text, Ring } from '@react-three/drei';
import { TeleportTarget } from '@react-three/xr';
import { gpsToSuvaWorld } from '../../SuvaCityHolidayInnMount';
import { LABEL_FONT } from '../../labelFont';

/**
 * Damodar City Shopping & Cinema Complex (Grantham Road, Laucala Bay)
 * Georeferenced from OpenStreetMap venue centroid in map.json (x: 1359.93, z: 648.27 in -18.14/178.435 frame)
 */
export const DAMODAR_CITY_SUVA_GPS = {
  lat: -18.14585,
  lon: 178.44785,
  headingRad: -0.52,
};

export interface DamodarTeleportAnchor {
  id: string;
  label: string;
  localPosition: [number, number, number];
  localRotationY: number;
}

export const DAMODAR_TELEPORT_ANCHORS: DamodarTeleportAnchor[] = [
  { id: 'damodar-plaza-courtyard', label: 'Damodar Central Courtyard', localPosition: [0, 0.08, 8], localRotationY: Math.PI },
  { id: 'damodar-cinema-entrance', label: 'Damodar V-Max Cinemas', localPosition: [0, 0.08, -14], localRotationY: 0 },
  { id: 'damodar-grantham-front', label: 'Grantham Road Entrance', localPosition: [0, 0.08, 34], localRotationY: Math.PI },
];

interface DamodarCityVRProps {
  isDusk?: boolean;
  onTeleport?: (pt: THREE.Vector3) => void;
  onSelectAnchor?: (worldPos: [number, number, number], worldRotY: number, id: string) => void;
  activeAnchorId?: string;
}

export function DamodarCityVR({
  isDusk = false,
  onTeleport,
  onSelectAnchor,
  activeAnchorId,
}: DamodarCityVRProps) {
  const worldPos = useMemo(
    () => gpsToSuvaWorld(DAMODAR_CITY_SUVA_GPS.lat, DAMODAR_CITY_SUVA_GPS.lon),
    []
  );

  const localToWorld = (local: [number, number, number], rotY = 0) => {
    const cosH = Math.cos(DAMODAR_CITY_SUVA_GPS.headingRad);
    const sinH = Math.sin(DAMODAR_CITY_SUVA_GPS.headingRad);
    return {
      pos: [
        worldPos[0] + local[0] * cosH + local[2] * sinH,
        local[1] + 0.02,
        worldPos[2] - local[0] * sinH + local[2] * cosH,
      ] as [number, number, number],
      rot: rotY + DAMODAR_CITY_SUVA_GPS.headingRad,
    };
  };

  return (
    <group
      name="damodar-city-vr"
      position={worldPos}
      rotation={[0, DAMODAR_CITY_SUVA_GPS.headingRad, 0]}
    >
      {/* Teleportable Asphalt Car Park & Promenade Apron */}
      {onTeleport ? (
        <TeleportTarget onTeleport={onTeleport}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 6]} receiveShadow>
            <planeGeometry args={[92, 78]} />
            <meshStandardMaterial color="#334155" roughness={0.9} />
          </mesh>
        </TeleportTarget>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 6]} receiveShadow>
          <planeGeometry args={[92, 78]} />
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </mesh>
      )}

      {/* U-Shaped Two-Storey Shopping Wings (North Cinema Block + West & East Retail Wings) */}
      {/* North Main Wing */}
      <mesh position={[0, 5.25, -24]} castShadow receiveShadow>
        <boxGeometry args={[86, 10.5, 16]} />
        <meshStandardMaterial color="#ebe7de" roughness={0.7} />
      </mesh>
      {/* West Retail Wing (Sports World, Gloria Jean's) */}
      <mesh position={[-35, 5.25, 4]} castShadow receiveShadow>
        <boxGeometry args={[16, 10.5, 42]} />
        <meshStandardMaterial color="#ebe7de" roughness={0.7} />
      </mesh>
      {/* East Retail Wing (Jack's of Fiji, Courts CyberCity) */}
      <mesh position={[35, 5.25, 4]} castShadow receiveShadow>
        <boxGeometry args={[16, 10.5, 42]} />
        <meshStandardMaterial color="#ebe7de" roughness={0.7} />
      </mesh>

      {/* 5-Storey V-Max Cinema Block & Gold Fin Accents */}
      <mesh position={[0, 8.5, -24]} castShadow receiveShadow>
        <boxGeometry args={[30, 17, 18]} />
        <meshStandardMaterial color="#c9cdd1" roughness={0.65} />
      </mesh>
      {/* Slate-Blue Gable & Red/Gold Wave Mural Band */}
      <mesh position={[0, 12.2, -14.8]}>
        <boxGeometry args={[28, 4.8, 0.3]} />
        <meshStandardMaterial color="#cf2e33" emissive={isDusk ? '#991b1b' : '#000000'} emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 11.8, -14.6]}>
        <boxGeometry args={[28, 1.6, 0.35]} />
        <meshStandardMaterial color="#f2b632" />
      </mesh>
      {/* Gold Vertical Fins */}
      {[-13, -12.3, -11.6, 11.6, 12.3, 13].map((fx, i) => (
        <mesh key={i} position={[fx, 13.5, -14.7]}>
          <boxGeometry args={[0.28, 7.5, 0.55]} />
          <meshStandardMaterial color="#c6a15b" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}

      {/* Cinema Signboard */}
      <Text
        font={LABEL_FONT}
        position={[0, 5.2, -14.4]}
        fontSize={1.15}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.07}
        outlineColor="#c4262e"
      >
        DAMODAR CINEMAS
      </Text>

      {/* Tenant Shopfront Signboards */}
      <Text
        font={LABEL_FONT}
        position={[-26.6, 4.4, -4]}
        rotation={[0, Math.PI / 2, 0]}
        fontSize={0.75}
        color="#ffffff"
        outlineWidth={0.05}
        outlineColor="#1b2a3a"
      >
        SPORTS WORLD • GLORIA JEAN'S
      </Text>
      <Text
        font={LABEL_FONT}
        position={[26.6, 4.4, -4]}
        rotation={[0, -Math.PI / 2, 0]}
        fontSize={0.75}
        color="#ffffff"
        outlineWidth={0.05}
        outlineColor="#1b2a3a"
      >
        JACK'S OF FIJI • COURTS CYBERCITY
      </Text>

      {/* Red-Banner Car Park Light Poles */}
      {[-14, 14].map((lx, idx) => (
        <group key={idx} position={[lx, 0, 10]}>
          <mesh position={[0, 4.5, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.12, 9, 8]} />
            <meshStandardMaterial color="#3a3f45" metalness={0.6} />
          </mesh>
          <mesh position={[0, 5.0, 0]}>
            <boxGeometry args={[0.7, 2.0, 0.05]} />
            <meshStandardMaterial color="#c4262e" />
          </mesh>
          <mesh position={[0, 9.1, 0]}>
            <boxGeometry args={[1.4, 0.2, 0.35]} />
            <meshStandardMaterial
              color="#fff4d6"
              emissive={isDusk ? '#fef08a' : '#000000'}
              emissiveIntensity={isDusk ? 1.8 : 0}
            />
          </mesh>
        </group>
      ))}

      {/* VR Teleport Anchor Pads */}
      {DAMODAR_TELEPORT_ANCHORS.map((anchor) => {
        const isActive = activeAnchorId === anchor.id;
        return (
          <group
            key={anchor.id}
            position={anchor.localPosition}
            onClick={(e) => {
              e.stopPropagation();
              if (onSelectAnchor) {
                const w = localToWorld(anchor.localPosition, anchor.localRotationY);
                onSelectAnchor(w.pos, w.rot, anchor.id);
              }
            }}
          >
            <Ring args={[0.45, 0.68, 32]} rotation={[-Math.PI / 2, 0, 0]}>
              <meshStandardMaterial
                color={isActive ? '#34d399' : '#f59e0b'}
                emissive={isActive ? '#10b981' : '#d97706'}
                emissiveIntensity={isActive ? 1.5 : 0.7}
                side={THREE.DoubleSide}
              />
            </Ring>
            <Text
              font={LABEL_FONT}
              position={[0, 0.55, 0]}
              fontSize={0.28}
              color="#ffffff"
              anchorX="center"
              anchorY="middle"
              outlineWidth={0.03}
              outlineColor="#0f172a"
            >
              {anchor.label}
            </Text>
          </group>
        );
      })}
    </group>
  );
}
