import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { useXR } from '@react-three/xr';
import { EffectComposer, Bloom, N8AO, Vignette } from '@react-three/postprocessing';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createSidewalkAndGroundTextures } from '../utils/proceduralTextures';

interface SuvaAtmosphereAndPostFXProps {
  isDusk?: boolean;
  enablePostFX?: boolean;
  /** Where the sun's shadow box is centred (the hotels on Victoria Parade). */
  focus?: [number, number, number];
}

/**
 * Reflections for glass, cars and water from three.js's built-in RoomEnvironment, generated on the
 * GPU at load. The package used drei's <Environment preset>, which downloads an HDR image from a CDN;
 * if that download fails the whole scene goes blank, so this stays local.
 */
function LocalEnvironment({ intensity }: { intensity: number }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = intensity;
    return () => {
      if (scene.environment === env) scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
}

/**
 * Suva atmosphere from the realism upgrade package: tropical sky and distance haze, sun and sky
 * light, paved ground texture, the green hills ring behind Suva, and ACES post-processing
 * (N8AO contact shadows, bloom, vignette). Mount inside
 * <Canvas shadows dpr={[1, 2]} gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>.
 * Post-processing switches off inside a VR headset session, where an effect composer can't render.
 */
export function SuvaAtmosphereAndPostFX({
  isDusk = false,
  enablePostFX = true,
  focus = [0, 0, 0],
}: SuvaAtmosphereAndPostFXProps) {
  const inXR = useXR((s) => s.session != null);
  const groundTex = useMemo(() => createSidewalkAndGroundTextures(900, 900), []);

  // Distant green ridge ring (the hills behind Suva and across the harbour)
  const mountainRingGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(1650, 1750, 145, 72, 1, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > 0) {
        const angle = Math.atan2(pos.getZ(i), pos.getX(i));
        const ridge = Math.sin(angle * 7.0) * 28 + Math.cos(angle * 13.0) * 16 + Math.sin(angle * 23.0) * 8;
        pos.setY(i, y + ridge);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const [fx, , fz] = focus;
  // Sun from the north-west in the afternoon, low in the west at dusk (the package's directions)
  const sunOffset: [number, number, number] = isDusk ? [-45, 18, -35] : [-40, 65, -35];
  const sunPosition: [number, number, number] = [fx + sunOffset[0] * 3, sunOffset[1] * 3, fz + sunOffset[2] * 3];

  return (
    <>
      <color attach="background" args={[isDusk ? '#1e1b4b' : '#cfe5f7']} />
      <fogExp2 attach="fog" args={[isDusk ? '#272042' : '#d6e6f4', isDusk ? 0.00055 : 0.00038]} />

      <Sky
        sunPosition={isDusk ? [-45, 5, -60] : [-35, 52, -40]}
        turbidity={isDusk ? 9.5 : 3.2}
        rayleigh={isDusk ? 2.8 : 0.95}
        mieCoefficient={0.004}
        mieDirectionalG={0.82}
      />

      <LocalEnvironment intensity={isDusk ? 0.35 : 0.8} />

      <hemisphereLight
        args={[isDusk ? '#6366f1' : '#e0f2fe', isDusk ? '#1e293b' : '#78716c', isDusk ? 0.45 : 0.72]}
      />
      <directionalLight
        position={sunPosition}
        intensity={isDusk ? 1.2 : 2.35}
        color={isDusk ? '#fdba74' : '#fffdf7'}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-260}
        shadow-camera-right={260}
        shadow-camera-top={260}
        shadow-camera-bottom={-260}
        shadow-camera-near={10}
        shadow-camera-far={900}
      >
        <object3D attach="target" position={[fx, 0, fz]} />
      </directionalLight>

      {/* Paved urban ground, under the harbour water (the water shader is cut away inland of the seawall) */}
      <mesh name="suva-urban-paved-ground" rotation={[-Math.PI / 2, 0, 0]} position={[1000, -1, 650]} receiveShadow>
        <planeGeometry args={[6000, 6000]} />
        <meshStandardMaterial
          map={groundTex.map}
          bumpMap={groundTex.bumpMap}
          bumpScale={0.03}
          roughness={0.86}
          metalness={0.02}
        />
      </mesh>

      <mesh geometry={mountainRingGeo} position={[200, 55, -200]}>
        <meshStandardMaterial color={isDusk ? '#1e293b' : '#587856'} side={THREE.BackSide} roughness={0.95} />
      </mesh>

      {enablePostFX && !inXR && (
        <EffectComposer multisampling={4}>
          <N8AO aoRadius={1.8} intensity={isDusk ? 1.1 : 1.45} distanceFalloff={0.8} />
          <Bloom mipmapBlur luminanceThreshold={1.05} intensity={isDusk ? 0.65 : 0.25} />
          <Vignette eskil={false} offset={0.18} darkness={0.32} />
        </EffectComposer>
      )}
    </>
  );
}
