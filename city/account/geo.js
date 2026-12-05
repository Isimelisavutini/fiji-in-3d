/*
  Turning a real GPS fix into a spot in the game. Pure functions, checked by tests/account.js.
  The game's map is in metres from central Suva (map/projection.js); only Viti Levu is built so far.
*/
import { toXZ } from '../map/projection.js';

/* a loose box round Viti Levu and its nearby islets (Denarau, Nukulau) */
const VITI_LEVU = { latMin: -18.35, latMax: -17.25, lonMin: 177.15, lonMax: 178.75 };
export const inVitiLevu = (lat, lon) => lat >= VITI_LEVU.latMin && lat <= VITI_LEVU.latMax && lon >= VITI_LEVU.lonMin && lon <= VITI_LEVU.lonMax;

export function fixToSpot(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !inVitiLevu(lat, lon)) return null;
  return toXZ(lat, lon);
}

/* road speed: above about 20 km/h we treat the player as in a vehicle */
export const atRoadSpeed = metresPerSecond => Number.isFinite(metresPerSecond) && metresPerSecond > 5.5;

/* the spot we save: rounded to about 10 m, so the database never holds a pin-point position */
export const roundForSaving = v => Math.round(v * 1e4) / 1e4;
