/*
  Read the water GeoJSON (built by tools/fetch-viti-levu-water.mjs from OpenStreetMap) and turn
  every [lon, lat] into the game's metres with the same toXZ every other map layer uses, so rivers
  meet the roads, bridges and coast exactly.
    lines   rivers, streams, canals and drains: { kind, width, name, P: [{x, z}, ...] }
    bodies  lakes, reservoirs, ponds and wide river surfaces: { kind, name, P } (outer ring)
    coast   the coastline: { P }
*/
import { toXZ } from '../../map/projection.js';

const SKIP = new Set(['water_tank', 'tank', 'ocean']);   // tanks, and the open sea (world/sea.js draws it)
const xz =([lon, lat]) => toXZ(lat, lon);

async function read(base, name) {
  const res = await fetch(new URL(name, base));
  if (!res.ok) throw new Error(name + ' HTTP ' + res.status);
  return (await res.json()).features || [];
}

export async function loadWater(base) {
  const [ways, bodies, coast] = await Promise.all(['waterways.geojson', 'water-bodies.geojson', 'coastline.geojson'].map(n => read(base, n)));
  return {
    lines: ways.filter(f => f.properties.tunnel === undefined || f.properties.tunnel === 'no')   // culverts run under the ground
      .map(f => ({ kind: f.properties.waterway, width: parseFloat(f.properties.width), name: f.properties.name || '', P: f.geometry.coordinates.map(xz) })),
    bodies: bodies.filter(f => !SKIP.has(f.properties.water)).map(f => ({ kind: f.properties.water || f.properties.waterway || 'water', name: f.properties.name || '', P: f.geometry.coordinates[0].map(xz) })),
    coast: coast.map(f => ({ P: f.geometry.coordinates.map(xz) }))
  };
}
