import React, { useMemo } from 'react';
import * as THREE from 'three';

const EARTH_RADIUS_M = 6378137;

// Albert Park origin used in virtual-city Suva tangent plane
export const SUVA_ORIGIN = {
  lat: -18.1419,
  lon: 178.4265,
};

/**
 * Holiday Inn Suva compound anchor, taken from the hotel's OpenStreetMap outline
 * (the same footprint the main city game uses for this hotel).
 * The anchor is the compound origin: the Victoria Parade curb (local z = +21.8)
 * sits on the east edge of the OSM footprint and the seawall faces Suva Harbour to the west.
 * The earlier design value (-18.1350, 178.4285) was about 1.3 km north-east of the real site.
 */
export const HOLIDAY_INN_SUVA_GPS = {
  lat: -18.14561,
  lon: 178.423,
  // Local +Z (street side) points east to Victoria Parade, local -Z (seawall) points west to the harbour.
  headingRad: Math.PI / 2,
};

/**
 * Converts WGS84 GPS coordinates into local Suva City Three.js meters (East = +X, North = -Z)
 */
export function gpsToSuvaWorld(
  lat: number,
  lon: number,
  origin = SUVA_ORIGIN
): [number, number, number] {
  const latRad = THREE.MathUtils.degToRad(lat);
  const lonRad = THREE.MathUtils.degToRad(lon);
  const lat0Rad = THREE.MathUtils.degToRad(origin.lat);
  const lon0Rad = THREE.MathUtils.degToRad(origin.lon);

  const x = (lonRad - lon0Rad) * Math.cos(lat0Rad) * EARTH_RADIUS_M;
  const z = -(latRad - lat0Rad) * EARTH_RADIUS_M;

  return [x, 0, z];
}

/**
 * Transforms local Holiday Inn compound coordinates (teleport anchors, waypoints)
 * into georeferenced Suva City world space.
 */
export function localCompoundToCityWorld(
  localPos: [number, number, number],
  localRotY = 0
): { position: [number, number, number]; rotationY: number } {
  const [originX, , originZ] = gpsToSuvaWorld(
    HOLIDAY_INN_SUVA_GPS.lat,
    HOLIDAY_INN_SUVA_GPS.lon
  );
  const heading = HOLIDAY_INN_SUVA_GPS.headingRad;

  const cosH = Math.cos(heading);
  const sinH = Math.sin(heading);

  const worldX = originX + localPos[0] * cosH + localPos[2] * sinH;
  const worldZ = originZ - localPos[0] * sinH + localPos[2] * cosH;

  return {
    position: [worldX, localPos[1] + 0.02, worldZ],
    rotationY: localRotY + heading,
  };
}

interface SuvaCityHolidayInnMountProps {
  children: React.ReactNode;
  scale?: number;
  elevationOffset?: number;
}

/**
 * Georeferenced spatial anchor mounting the WebXR Holiday Inn Suva compound
 * onto the Victoria Parade road network and Suva Harbour shoreline.
 */
export function SuvaCityHolidayInnMount({
  children,
  scale = 1,
  elevationOffset = 0.02,
}: SuvaCityHolidayInnMountProps) {
  const worldPosition = useMemo(() => {
    const [x, , z] = gpsToSuvaWorld(
      HOLIDAY_INN_SUVA_GPS.lat,
      HOLIDAY_INN_SUVA_GPS.lon
    );
    return [x, elevationOffset, z] as [number, number, number];
  }, [elevationOffset]);

  return (
    <group
      name="landmark-holiday-inn-suva"
      position={worldPosition}
      rotation={[0, HOLIDAY_INN_SUVA_GPS.headingRad, 0]}
      scale={[scale, scale, scale]}
    >
      {children}
    </group>
  );
}