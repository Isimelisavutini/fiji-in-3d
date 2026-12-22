import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Sky } from '@react-three/drei';
import { createXRStore, XR } from '@react-three/xr';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

import {
  SuvaCityHolidayInnMount,
  gpsToSuvaWorld,
  localCompoundToCityWorld,
  HOLIDAY_INN_SUVA_GPS,
} from './SuvaCityHolidayInnMount';
import { HolidayInnSuvaVR, VRPlayerRig, type TeleportAnchor } from './hotels/holiday-inn-suva/HolidayInnSuvaVR';
import { HolidayInnParcelGrounds } from './hotels/holiday-inn-suva/HolidayInnParcelGrounds';
import { GrandPacificHotel } from './hotels/grand-pacific-hotel/GrandPacificHotel';
import { GovernmentBuildingsSuva } from './government/government-buildings/GovernmentBuildingsSuva';
import { MinistryOfEconomySuva } from './government/ministry-of-economy/MinistryOfEconomySuva';
import { SuvaCoastlineAndSeawall } from './waterfront/SuvaCoastlineAndSeawall';
import { SuvaPeninsulaHarbourWater } from './waterfront/SuvaPeninsulaHarbourWater';
import { SuvaOsmCityLayer } from './map/SuvaOsmCityLayer';
import { HfcBankStadiumVR } from './sport/hfc-bank-stadium/HfcBankStadiumVR';
import { DamodarCityVR } from './shopping/damodar-city/DamodarCityVR';
import { FIJI_TOWN_PRESETS, type FijiTownPreset } from '../../spatial/fijiTowns';

const xrStore = createXRStore({
  controller: { teleportPointer: true },
  hand: { teleportPointer: true },
});

const START = localCompoundToCityWorld([0, 0, 18.8], 0);
const HOTEL = gpsToSuvaWorld(HOLIDAY_INN_SUVA_GPS.lat, HOLIDAY_INN_SUVA_GPS.lon);

interface SceneProps {
  initialDusk?: boolean;
}

const button: React.CSSProperties = {
  padding: '8px 14px',
  color: '#fff',
  border: '1px solid #475569',
  borderRadius: 6,
  fontWeight: 'bold',
  fontSize: 13,
  cursor: 'pointer',
  background: '#1e293b',
};

export function SuvaCityScene({ initialDusk = false }: SceneProps) {
  const [isDusk, setIsDusk] = useState<boolean>(initialDusk);
  const [xrPosition, setXrPosition] = useState<[number, number, number]>(START.position);
  const [xrRotationY, setXrRotationY] = useState<number>(START.rotationY);
  const [activeAnchorId, setActiveAnchorId] = useState<string | null>('porte-cochere');
  const [selectedTown, setSelectedTown] = useState<FijiTownPreset>(FIJI_TOWN_PRESETS[0]);
  const [tideOffsetM, setTideOffsetM] = useState<number>(0);
  const [showOsmCity, setShowOsmCity] = useState<boolean>(true);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const isSuvaMap = selectedTown.mapUrl.includes('/suva/');
  const townOrigin = isSuvaMap ? [0, 0, 0] : gpsToSuvaWorld(selectedTown.lat, selectedTown.lon);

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
            fogFar: 4500,
          }
        : {
            sunPosition: [0, 500, 300] as [number, number, number],
            dirIntensity: 1.3,
            dirColor: '#ffffff',
            ambientIntensity: 0.5,
            ambientColor: '#e8f4f8',
            fogColor: '#cce0ff',
            fogNear: 500,
            fogFar: 5500,
          },
    [isDusk]
  );

  const teleportTo = (
    point: THREE.Vector3 | [number, number, number],
    rotationY?: number,
    anchorId?: string | null
  ) => {
    const p = Array.isArray(point)
      ? point
      : ([point.x, point.y, point.z] as [number, number, number]);
    setXrPosition([p[0], p[1], p[2]]);
    if (rotationY !== undefined) setXrRotationY(rotationY);
    setActiveAnchorId(anchorId ?? null);
  };

  const handleTeleport = (point: THREE.Vector3) => teleportTo(point);

  const handleHolidayInnAnchor = (anchor: TeleportAnchor) => {
    const world = localCompoundToCityWorld(anchor.position, anchor.rotationY);
    handleWorldAnchor(world.position, world.rotationY, anchor.id);
  };

  const handleWorldAnchor = (
    worldPos: [number, number, number],
    worldRotY: number,
    id: string
  ) => teleportTo([worldPos[0] - townOrigin[0], worldPos[1], worldPos[2] - townOrigin[2]], worldRotY, id);

  const handleTownChange = (townId: string) => {
    const town = FIJI_TOWN_PRESETS.find((t) => t.id === townId) || FIJI_TOWN_PRESETS[0];
    setSelectedTown(town);
    const [wx, , wz] = gpsToSuvaWorld(town.lat, town.lon);
    const [x, z] = town.mapUrl.includes('/suva/') ? [wx, wz] : [0, 0];
    teleportTo([x, 0.05, z], 0, null);
    if (controlsRef.current) {
      controlsRef.current.target.set(x, 2, z);
      controlsRef.current.object.position.set(x + 120, 65, z + 90);
      controlsRef.current.update();
    }
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', background: '#000' }}>
      {/* Top Control Bar */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          right: 14,
          zIndex: 10,
          display: 'flex',
          gap: 8,
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', pointerEvents: 'auto' }}>
          <button
            style={{ ...button, background: '#0f766e', border: 'none' }}
            onClick={() => xrStore.enterVR()}
          >
            Enter VR
          </button>
          <button style={button} onClick={() => setIsDusk((d) => !d)}>
            {isDusk ? 'Day Mode' : 'Dusk Mode'}
          </button>
          <button style={button} onClick={() => setShowOsmCity((v) => !v)}>
            {showOsmCity ? 'Hide OSM City' : 'Show OSM City'}
          </button>
          <select
            aria-label="Jump to Fiji Town or Landmark"
            value={selectedTown.id}
            onChange={(e) => handleTownChange(e.target.value)}
            style={{
              ...button,
              background: '#0f172a',
              borderColor: '#0284c7',
            }}
          >
            {FIJI_TOWN_PRESETS.map((town) => (
              <option key={town.id} value={town.id}>
                {town.name}
              </option>
            ))}
          </select>
          <a style={{ ...button, textDecoration: 'none' }} href="/city/">
            Main City
          </a>
        </div>

        {isSuvaMap && <div
          style={{
            pointerEvents: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid #334155',
            borderRadius: 6,
            padding: '6px 12px',
            color: '#f8fafc',
            font: '12px system-ui, sans-serif',
          }}
        >
          <label htmlFor="tide-slider" style={{ fontWeight: 600 }}>
            Tide / Surge: +{tideOffsetM.toFixed(1)}m
          </label>
          <input
            id="tide-slider"
            type="range"
            min={0}
            max={4.0}
            step={0.1}
            value={tideOffsetM}
            onChange={(e) => setTideOffsetM(parseFloat(e.target.value))}
            style={{ width: 95, cursor: 'pointer' }}
          />
          {tideOffsetM > 0 && (
            <button
              onClick={() => setTideOffsetM(0)}
              style={{
                background: '#334155',
                border: 'none',
                color: '#fff',
                borderRadius: 4,
                padding: '2px 6px',
                cursor: 'pointer',
                fontSize: 11,
              }}
            >
              Reset
            </button>
          )}
        </div>}
      </div>

      {/* OSM Attribution */}
      <div
        style={{
          position: 'absolute',
          right: 8,
          bottom: 8,
          zIndex: 10,
          font: '12px system-ui, sans-serif',
          color: '#fff',
          background: 'rgba(15,23,42,0.7)',
          padding: '4px 8px',
          borderRadius: 4,
        }}
      >
        Map data ©{' '}
        <a style={{ color: '#fff' }} href="https://www.openstreetmap.org/copyright">
          OpenStreetMap contributors
        </a>
        , ODbL
      </div>

      <Canvas
        shadows
        camera={{ position: [HOTEL[0] + 140, 70, HOTEL[2] + 80], fov: 50, near: 0.1, far: 12000 }}
      >
        <XR store={xrStore}>
          <color attach="background" args={[lighting.fogColor]} />
          <fog attach="fog" args={[lighting.fogColor, lighting.fogNear, lighting.fogFar]} />
          <Sky sunPosition={lighting.sunPosition} />
          <ambientLight intensity={lighting.ambientIntensity} color={lighting.ambientColor} />
          <hemisphereLight args={[lighting.ambientColor, '#2f4a2a', isDusk ? 0.6 : 1.1]} />
          <directionalLight
            position={[HOTEL[0] + 120, 200, HOTEL[2] + 100]}
            intensity={lighting.dirIntensity}
            color={lighting.dirColor}
            castShadow
            shadow-mapSize-width={2048}
            shadow-mapSize-height={2048}
            shadow-camera-left={-300}
            shadow-camera-right={300}
            shadow-camera-top={300}
            shadow-camera-bottom={-300}
          >
            <object3D attach="target" position={[HOTEL[0], 0, HOTEL[2] + 80]} />
          </directionalLight>

          <OrbitControls
            ref={controlsRef}
            target={[HOTEL[0] - 10, 0, HOTEL[2] + 80]}
            maxPolarAngle={Math.PI / 2 - 0.02}
          />

          <group position={[-townOrigin[0], 0, -townOrigin[2]]}>
            {/* Base Land Ground Plane */}
            <mesh
              rotation={[-Math.PI / 2, 0, 0]}
              position={[townOrigin[0], -1, townOrigin[2]]}
              receiveShadow
            >
              <planeGeometry args={[24000, 24000]} />
              <meshStandardMaterial color={isDusk ? '#2a4a2e' : '#5d7f4a'} roughness={1} />
            </mesh>

            {/* OpenStreetMap Roads, Extruded Buildings & Instanced Trees for Active Fiji Town */}
            {showOsmCity && (
              <SuvaOsmCityLayer
                isDusk={isDusk}
                onTeleport={handleTeleport}
                mapUrl={selectedTown.mapUrl}
                maxRadiusM={2600}
                excludeSuvaWaterfrontHeroes={isSuvaMap}
              />
            )}

            {isSuvaMap && <group>
            {/* Suva Peninsula Harbour Water & Seawall */}
            <SuvaPeninsulaHarbourWater isDusk={isDusk} tideOffsetM={tideOffsetM} />
            <SuvaCoastlineAndSeawall isDusk={isDusk} onTeleport={handleTeleport} />

            {/* Hero Landmark 1: Holiday Inn Suva */}
            <SuvaCityHolidayInnMount>
              <HolidayInnParcelGrounds isDusk={isDusk} onTeleport={handleTeleport} />
              <HolidayInnSuvaVR
                isDusk={isDusk}
                activeAnchorId={activeAnchorId}
                onTeleport={handleTeleport}
                onSelectAnchor={handleHolidayInnAnchor}
              />
            </SuvaCityHolidayInnMount>

            {/* Hero Landmark 2: Grand Pacific Hotel */}
            <GrandPacificHotel
              isDusk={isDusk}
              onTeleport={handleTeleport}
              onSelectAnchor={handleWorldAnchor}
              activeAnchorId={activeAnchorId ?? undefined}
            />

            {/* Hero Landmark 3: Government Buildings */}
            <GovernmentBuildingsSuva
              isDusk={isDusk}
              onTeleport={handleTeleport}
              onSelectAnchor={handleWorldAnchor}
              activeAnchorId={activeAnchorId ?? undefined}
            />

            {/* Hero Landmark: Ministry of Economy / Ro Lalabalavu House */}
            <MinistryOfEconomySuva
              isDusk={isDusk}
              onTeleport={handleTeleport}
              onSelectAnchor={handleWorldAnchor}
              activeAnchorId={activeAnchorId}
            />

            {/* Hero Landmark 4: HFC Bank Stadium (Laucala Bay) */}
            <HfcBankStadiumVR
              isDusk={isDusk}
              onTeleport={handleTeleport}
              onSelectAnchor={handleWorldAnchor}
              activeAnchorId={activeAnchorId ?? undefined}
            />

            {/* Hero Landmark 5: Damodar City Shopping & Cinema Complex (Grantham Road) */}
            <DamodarCityVR
              isDusk={isDusk}
              onTeleport={handleTeleport}
              onSelectAnchor={handleWorldAnchor}
              activeAnchorId={activeAnchorId ?? undefined}
            />

            </group>}
          </group>

            {/* Single XR Player Rig */}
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
