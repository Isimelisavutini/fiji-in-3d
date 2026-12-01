/*
  The coastline of Viti Levu (OSM natural=coastline) as a thin line of pale surf where the land meets
  the sea. The land's own outline comes from the island map (world/island.js and the terrain); this
  only marks the water's edge on it.
*/
import { ribbon, densify, roundCorners } from '../../map/road-geometry.js';

export const SURF = 3;               // metres wide
export const LIFT = 0.01;

export function surfLines(coast) {
  const out = [];
  for (const c of coast) if (c.P.length > 1) out.push(ribbon(densify(roundCorners(c.P, SURF), 30), SURF / 2, LIFT));
  return out;
}
