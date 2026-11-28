import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Text, Ring } from '@react-three/drei';
import { TeleportTarget } from '@react-three/xr';
import { gpsToSuvaWorld } from '../../SuvaCityHolidayInnMount';
import { LABEL_FONT } from '../../labelFont';

/**
 * HFC Bank Stadium (National Stadium, Laucala Bay Road)
 * Georeferenced from OpenStreetMap venue centroid in map.json (x: 1540.43, z: 1105.91 in -18.14/178.435 frame)
 */
export const HFC_STADIUM_SUVA_GPS = {
  lat: -18.14998,
  lon: 178.44956,
  headingRad: 0.24,
};

export interface StadiumTeleportAnchor {
  id: string;
  label: string;
  localPosition: [number, number, number];
  localRotationY: number;
}

export const HFC_STADIUM_TELEPORT_ANCHORS: StadiumTeleportAnchor[] = [
  { id: 'hfc-center-spot', label: 'HFC Stadium Center Kick-Off', localPosition: [0, 0.08, 0], localRotationY: 0 },
  { id: 'hfc-grandstand-vip', label: 'Main Grandstand Corporate Deck', localPosition: [-46, 8.96, 0], localRotationY: Math.PI / 2 },
  { id: 'hfc-south-tryline', label: 'South Try-Line & Goalposts', localPosition: [0, 0.08, 50], localRotationY: Math.PI },
  { id: 'hfc-running-track', label: '8-Lane Synthetic Track', localPosition: [39, 0.08, 0], localRotationY: -Math.PI / 2 },
];

interface HfcBankStadiumVRProps {
  isDusk?: boolean;
  onTeleport?: (pt: THREE.Vector3) => void;
  onSelectAnchor?: (worldPos: [number, number, number], worldRotY: number, id: string) => void;
  activeAnchorId?: string;
}

export function HfcBankStadiumVR({
  isDusk = false,
  onTeleport,
  onSelectAnchor,
  activeAnchorId,
}: HfcBankStadiumVRProps) {
  const worldPos = useMemo(
    () => gpsToSuvaWorld(HFC_STADIUM_SUVA_GPS.lat, HFC_STADIUM_SUVA_GPS.lon),
    []
  );

  const localToWorld = (local: [number, number, number], rotY = 0) => {
    const cosH = Math.cos(HFC_STADIUM_SUVA_GPS.headingRad);
    const sinH = Math.sin(HFC_STADIUM_SUVA_GPS.headingRad);
    return {
      pos: [
        worldPos[0] + local[0] * cosH + local[2] * sinH,
        local[1] + 0.02,
        worldPos[2] - local[0] * sinH + local[2] * cosH,
      ] as [number, number, number],
      rot: rotY + HFC_STADIUM_SUVA_GPS.headingRad,
    };
  };

  return (
    <group
      name="hfc-bank-stadium-vr"
      position={worldPos}
      rotation={[0, HFC_STADIUM_SUVA_GPS.headingRad, 0]}
    >
      {/* Stadium Grounds Base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
        <planeGeometry args={[175, 225]} />
        <meshStandardMaterial color={isDusk ? '#1b3a1d' : '#4d823b'} roughness={0.95} />
      </mesh>

      {/* 8-Lane Synthetic Running Track */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} receiveShadow>
        <ringGeometry args={[34, 44.5, 48]} />
        <meshStandardMaterial color="#b0432f" roughness={0.85} />
      </mesh>

      {/* World Rugby 100m x 66m Infield Pitch (Teleportable) */}
      {onTeleport ? (
        <TeleportTarget onTeleport={onTeleport}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
            <planeGeometry args={[66, 116]} />
            <meshStandardMaterial color={isDusk ? '#224a24' : '#4f8f3a'} roughness={0.9} />
          </mesh>
        </TeleportTarget>
      ) : (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
          <planeGeometry args={[66, 116]} />
          <meshStandardMaterial color={isDusk ? '#224a24' : '#4f8f3a'} roughness={0.9} />
        </mesh>
      )}

      {/* Pitch Markings (Try lines, 22m, Halfway, Touchlines) */}
      {[-58, -50, -28, 0, 28, 50, 58].map((zLine, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.075, zLine]}>
          <planeGeometry args={[66, 0.25]} />
          <meshStandardMaterial color="#f4f2ec" />
        </mesh>
      ))}
      {[-33, 33].map((xLine, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[xLine, 0.075, 0]}>
          <planeGeometry args={[0.25, 116]} />
          <meshStandardMaterial color="#f4f2ec" />
        </mesh>
      ))}

      {/* Rugby H-Posts at North & South Try-Lines (-50m, +50m) */}
      {[-50, 50].map((zGoal, idx) => (
        <group key={idx} position={[0, 0, zGoal]}>
          {[-2.8, 2.8].map((xPost, pIdx) => (
            <group key={pIdx} position={[xPost, 0, 0]}>
              <mesh position={[0, 6.5, 0]} castShadow>
                <cylinderGeometry args={[0.09, 0.11, 13, 10]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
              <mesh position={[0, 1.0, 0]}>
                <cylinderGeometry args={[0.35, 0.35, 2.0, 12]} />
                <meshStandardMaterial color="#1d5a9e" />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 3.0, 0]}>
            <boxGeometry args={[5.6, 0.16, 0.16]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        </group>
      ))}

      {/* West Main Grandstand (4,000 Bucket Seats, Corporate Boxes & Cantilever Roof) */}
      <group position={[-48, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
          <boxGeometry args={[100, 1.4, 20]} />
          <meshStandardMaterial color="#c9c4b8" roughness={0.9} />
        </mesh>
        {/* Raked Tiered Seating */}
        {Array.from({ length: 12 }).map((_, rIdx) => (
          <mesh
            key={rIdx}
            position={[0, 1.6 + rIdx * 0.62, 7.5 - rIdx * 1.25]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[98, 0.6, 1.2]} />
            <meshStandardMaterial color={rIdx === 5 || rIdx === 6 ? '#e9edf0' : '#1d5a9e'} />
          </mesh>
        ))}
        {/* Corporate Boxes & Commentary Booths */}
        <mesh position={[0, 10.2, -6.8]}>
          <boxGeometry args={[98, 2.6, 2.2]} />
          <meshStandardMaterial
            color={isDusk ? '#fde68a' : '#26343e'}
            emissive={isDusk ? '#f59e0b' : '#000000'}
            emissiveIntensity={isDusk ? 0.5 : 0}
          />
        </mesh>
        {/* Cantilever Steel Roof */}
        <mesh position={[0, 15.2, 0.6]} castShadow>
          <boxGeometry args={[102, 0.4, 21.5]} />
          <meshStandardMaterial color="#e9ecee" metalness={0.5} roughness={0.4} />
        </mesh>
        <Text
          font={LABEL_FONT}
          position={[0, 14.2, 11.45]}
          fontSize={1.35}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.08}
          outlineColor="#0b3d7a"
        >
          HFC BANK STADIUM
        </Text>
      </group>

      {/* East Concrete Embankment Terraces */}
      <group position={[48, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        {Array.from({ length: 8 }).map((_, sIdx) => (
          <mesh key={sIdx} position={[0, 0.3 + sIdx * 0.45, 4 - sIdx * 1.1]} receiveShadow>
            <boxGeometry args={[96, 0.5, 1.1]} />
            <meshStandardMaterial color="#c9c4b8" roughness={0.92} />
          </mesh>
        ))}
      </group>

      {/* Four Stadium Floodlight Towers */}
      {[
        [-52, -66],
        [52, -66],
        [-52, 66],
        [52, 66],
      ].map(([fx, fz], idx) => (
        <group key={idx} position={[fx, 0, fz]}>
          <mesh position={[0, 16, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.65, 32, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} />
          </mesh>
          <mesh position={[0, 32.5, 0]} rotation={[0.45, 0, 0]}>
            <boxGeometry args={[5.5, 2.8, 0.8]} />
            <meshStandardMaterial
              color="#ffffff"
              emissive={isDusk ? '#fef08a' : '#e2e8f0'}
              emissiveIntensity={isDusk ? 2.4 : 0.2}
            />
          </mesh>
        </group>
      ))}

      {/* VR Teleport Anchor Pads */}
      {HFC_STADIUM_TELEPORT_ANCHORS.map((anchor) => {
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
            <Ring args={[0.5, 0.75, 32]} rotation={[-Math.PI / 2, 0, 0]}>
              <meshStandardMaterial
                color={isActive ? '#34d399' : '#0ea5e9'}
                emissive={isActive ? '#10b981' : '#0284c7'}
                emissiveIntensity={isActive ? 1.5 : 0.7}
                side={THREE.DoubleSide}
              />
            </Ring>
            <Text
              font={LABEL_FONT}
              position={[0, 0.6, 0]}
              fontSize={0.32}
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
