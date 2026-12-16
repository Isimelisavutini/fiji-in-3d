/*
  Fiji map maths: between the 2D map (MapLibre, longitude/latitude) and the 3D city (x, z in metres
  from Albert Park, see map/projection.js).
  Fiji crosses the 180° line: Taveuni, the Lau group and the east of Vanua Levu have negative
  longitudes (-179.9 is just east of 179.9). The city's metres run continuously east, so a negative
  longitude is unwrapped to lon + 360 before it goes into toXZ, and the map gets longitudes that keep
  running past 180 (MapLibre draws those in the right place, next to Viti Levu).
*/
import { toXZ, toLatLon } from '../map/projection.js';

export const unwrapLon = lon => (lon < 0 ? lon + 360 : lon);

/* map click (lng, lat) -> city (x, z) */
export const lngLatToWorld = (lng, lat) => toXZ(lat, unwrapLon(lng));

/* city (x, z) -> [lng, lat] for the map, lng unwrapped (may be over 180 east of the line) */
export const worldToLngLat = (x, z) => { const p = toLatLon(x, z); return [p.lon, p.lat]; };

/* a box [x0, z0, x1, z1] in metres as a closed GeoJSON ring of [lng, lat] */
export const boxRing = ([x0, z0, x1, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]].map(([x, z]) => worldToLngLat(x, z));

const inBox = (x, z, [x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1;

/*
  The places you can fly to from the map: Suva (its own map) and every area in map/data/areas.json
  (the towns, and the 10 km highway squares along Queens Road and the King's Highway).
*/
export function builtAreas(manifest, suvaBounds) {
  const out = [];
  if (suvaBounds) out.push({ id: 'suva', name: 'Suva', kind: 'city', bounds: suvaBounds, centre: { x: 0, z: 0 } });
  for (const a of manifest) out.push({ id: a.id, name: a.name || 'Queens Road / King\'s Highway', kind: a.kind === 'town' ? 'town' : 'highway', bounds: a.bounds, centre: a.centre || { x: (a.bounds[0] + a.bounds[2]) / 2, z: (a.bounds[1] + a.bounds[3]) / 2 } });
  return out;
}

/* which built area a point is in: a town or Suva before a highway square (they overlap at the edges) */
export function builtAreaAt(x, z, areas) {
  let road = null;
  for (const a of areas) {
    if (!inBox(x, z, a.bounds)) continue;
    if (a.kind !== 'highway') return a;
    road = road || a;
  }
  return road;
}

/* GeoJSON for the town outlines on the map (highway squares are left off: they would only be clutter) */
export function townsGeoJSON(areas) {
  return {
    type: 'FeatureCollection',
    features: areas.filter(a => a.kind !== 'highway').map(a => ({
      type: 'Feature',
      properties: { id: a.id, name: a.name, kind: a.kind },
      geometry: { type: 'Polygon', coordinates: [boxRing(a.bounds)] },
    })),
  };
}
