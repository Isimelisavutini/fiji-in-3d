import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Sky } from '@react-three/drei';
import { createXRStore, XR } from '@react-three/xr';

import { SuvaCityHolidayInnMount, gpsToSuvaWorld, localCompoundToCityWorld, HOLIDAY_INN_SUVA_GPS } from './SuvaCityHolidayInnMount';
import { HolidayInnSuvaVR, VRPlayerRig, type TeleportAnchor } from './hotels/holiday-inn-suva/HolidayInnSuvaVR';
import { HolidayInnParcelGrounds } from './hotels/holiday-inn-suva/HolidayInnParcelGrounds';
import { GrandPacificHotel } from './hotels/grand-pacific-hotel/GrandPacificHotel';
import { GovernmentBuildingsSuva } from './government/government-buildings/GovernmentBuildingsSuva';
import { SuvaCoastlineAndSeawall } from './waterfront/SuvaCoastlineAndSeawall';
import { SuvaPeninsulaHarbourWater } from './waterfront/SuvaPeninsulaHarbourWater';

/*
  Suva City VR scene: Holiday Inn Suva, the Grand Pacific Hotel, Government Buildings, the peninsula
  seawall and the harbour water, all in one tangent-plane frame centred on Albert Park (lat -18.1419, lon 178.4265),
  1 unit = 1 m, East = +X, North = -Z, Up = +Y (see gpsToSuvaWorld).

  One XR store and one player rig serve every component, so every <TeleportTarget> and every
  anchor pad moves the same player. isDusk is held here and passed down to every component.
*/

// One store for the whole scene. teleportPointer turns on the parabolic teleport ray that
// <TeleportTarget> surfaces respond to.
const xrStore = createXRStore({
  controller: { teleportPointer: true },
  hand: { teleportPointer: true },
});

// The Holiday Inn entrance (porte-cochere anchor) is where a visitor starts.
const START = localCompoundToCityWorld([0, 0, 18.8], 0);
const HOTEL = gpsToSuvaWorld(HOLIDAY_INN_SUVA_GPS.lat, HOLIDAY_INN_SUVA_GPS.lon);

interface SceneProps {
  initialDusk?: boolean;
}

const button: React.CSSProperties = {
  padding: '10px 18px',
  color: '#fff',
  border: '1px solid #475569',
  borderRadius: 6,
  fontWeight: 'bold',
  cursor: 'pointer',
  background: '#1e293b',
};

export function SuvaCityScene({ initialDusk = false }: SceneProps) {
  const [isDusk, setIsDusk] = useState<boolean>(initialDusk);
  const [xrPosition, setXrPosition] = useState<[number, number, number]>(START.position);
  const [xrRotationY, setXrRotationY] = useState<number>(START.rotationY);
  const [activeAnchorId, setActiveAnchorId] = useState<string | null>('porte-cochere');

  const lighting = useMemo(
    () =>
      isDusk
        ? {
            sunPosition: [100, 10, -500] as [number, number, number],
            dirIntensity: 0.4,
            dirColor: '#ff7e40',
            ambientIntensity: 0.25,
            ambientColor: '#3b4d61',
            fogColor: '#2c3e50',
            fogNear: 200,
            fogFar: 3500,
          }
        : {
            sunPosition: [0, 500, 300] as [number, number, number],
            dirIntensity: 1.3,
            dirColor: '#ffffff',
            ambientIntensity: 0.5,
            ambientColor: '#e8f4f8',
            fogColor: '#cce0ff',
            fogNear: 500,
            fogFar: 4500,
          },
    [isDusk]
  );

  // Every teleport lands here. The XR origin is the player's floor point; the headset adds eye height.
  const teleportTo = (point: THREE.Vector3 | [number, number, number], rotationY?: number, anchorId?: string | null) => {
    const p = Array.isArray(point) ? point : ([point.x, point.y, point.z] as [number, number, number]);
    setXrPosition([p[0], p[1], p[2]]);
    if (rotationY !== undefined) setXrRotationY(rotationY);
    setActiveAnchorId(anchorId ?? null);
  };

  // Ray teleport onto any <TeleportTarget> surface (world-space point)
  const handleTeleport = (point: THREE.Vector3) => teleportTo(point);

  // Holiday Inn anchor pads are in compound-local space
  const handleHolidayInnAnchor = (anchor: TeleportAnchor) => {
    const world = localCompoundToCityWorld(anchor.position, anchor.rotationY);
    teleportTo(world.position, world.rotationY, anchor.id);
  };

  // Grand Pacific Hotel and Government Buildings pads already give world-space positions
  const handleWorldAnchor = (worldPos: [number, number, number], worldRotY: number, id: string) =>
    teleportTo(worldPos, worldRotY, id);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', background: '#000' }}>
      <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 10, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button style={{ ...button, background: '#0f766e', border: 'none' }} onClick={() => xrStore.enterVR()}>
          Enter VR
        </button>
        <button style={button} onClick={() => setIsDusk((d) => !d)}>
          {isDusk ? 'Switch to day' : 'Switch to dusk'}
        </button>
        <a style={{ ...button, textDecoration: 'none' }} href="/city/">
          Back to the city
        </a>
      </div>
      <div
        style={{
          position: 'absolute', right: 8, bottom: 8, zIndex: 10, font: '12px system-ui, sans-serif',
          color: '#fff', background: 'rgba(15,23,42,0.7)', padding: '4px 8px', borderRadius: 4,
        }}
      >
        Map data ©{' '}
        <a style={{ color: '#fff' }} href="https://www.openstreetmap.org/copyright">
          OpenStreetMap contributors
        </a>
        , ODbL
      </div>

      <Canvas shadows camera={{ position: [HOTEL[0] + 140, 70, HOTEL[2] + 80], fov: 50, near: 0.1, far: 8000 }}>
        <XR store={xrStore}>
          <color attach="background" args={[lighting.fogColor]} />
          <fog attach="fog" args={[lighting.fogColor, lighting.fogNear, lighting.fogFar]} />
          <Sky sunPosition={lighting.sunPosition} />
          <ambientLight intensity={lighting.ambientIntensity} color={lighting.ambientColor} />
          {/* Sky/ground fill so walls in shade still read (no downloaded environment map) */}
          <hemisphereLight args={[lighting.ambientColor, '#2f4a2a', isDusk ? 0.6 : 1.1]} />
          <directionalLight
            position={[HOTEL[0] + 120, 200, HOTEL[2] + 100]}
            intensity={lighting.dirIntensity}
            color={lighting.dirColor}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-left={-250}
            shadow-camera-right={250}
            shadow-camera-top={250}
            shadow-camera-bottom={-250}
          >
            <object3D attach="target" position={[HOTEL[0], 0, HOTEL[2] + 80]} />
          </directionalLight>

          <OrbitControls target={[HOTEL[0] - 10, 0, HOTEL[2] + 80]} maxPolarAngle={Math.PI / 2 - 0.02} />

          {/* Plain land under everything; the water shader is discarded inland of the seawall */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1000, -1, 650]} receiveShadow>
            <planeGeometry args={[6000, 6000]} />
            <meshStandardMaterial color={isDusk ? '#2a4a2e' : '#5d7f4a'} roughness={1} />
          </mesh>

          {/* 1. Suva Peninsula harbour water (GLSL, masked by the coastline waypoints) */}
          <SuvaPeninsulaHarbourWater isDusk={isDusk} />

          {/* 2. Seawall, riprap and promenade along the 10 OpenStreetMap coastline waypoints */}
          <SuvaCoastlineAndSeawall isDusk={isDusk} onTeleport={handleTeleport} />

          {/* 3. Holiday Inn Suva on its Victoria Parade site */}
          <SuvaCityHolidayInnMount>
            <HolidayInnParcelGrounds isDusk={isDusk} onTeleport={handleTeleport} />
            <HolidayInnSuvaVR
              isDusk={isDusk}
              activeAnchorId={activeAnchorId}
              onTeleport={handleTeleport}
              onSelectAnchor={handleHolidayInnAnchor}
            />
          </SuvaCityHolidayInnMount>

          {/* 4. Grand Pacific Hotel, next parcel south */}
          <GrandPacificHotel
            isDusk={isDusk}
            onTeleport={handleTeleport}
            onSelectAnchor={handleWorldAnchor}
            activeAnchorId={activeAnchorId ?? undefined}
          />

          {/* 5. Government Buildings, across Victoria Parade to the east */}
          <GovernmentBuildingsSuva
            isDusk={isDusk}
            onTeleport={handleTeleport}
            onSelectAnchor={handleWorldAnchor}
            activeAnchorId={activeAnchorId ?? undefined}
          />

          {/* The single XR player rig: thumbstick walking, snap turning, and every teleport above */}
          <VRPlayerRig
            xrPosition={xrPosition}
            xrRotationY={xrRotationY}
            setXrPosition={setXrPosition}
            setXrRotationY={setXrRotationY}
          />
        </XR>
      </Canvas>
    </div>
  );
}

export default SuvaCityScene;
