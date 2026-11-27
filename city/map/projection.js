/*
  Map coordinates. The city is laid out in metres from an origin near Albert Park, central Suva:
  x runs east, z runs south (so north is -z, as three.js expects), y is up.
  These match tools/build-suva-map.py, which wrote map/data/places/suva/map.json in the same units.
*/
export const ORIGIN = { lat: -18.140, lon: 178.435 };
const KX = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180), KZ = 110574;

export const toXZ = (lat, lon) => ({ x: (lon - ORIGIN.lon) * KX, z: (ORIGIN.lat - lat) * KZ });
export const toLatLon = (x, z) => ({ lat: ORIGIN.lat - z / KZ, lon: ORIGIN.lon + x / KX });

/* [x0, z0, x1, z1, ...] to [{x, z}, ...] */
export const points = flat => { const out = []; for (let i = 0; i < flat.length; i += 2) out.push({ x: flat[i], z: flat[i + 1] }); return out; };
