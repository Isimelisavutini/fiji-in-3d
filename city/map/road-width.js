// Legacy w is a class default, not a measured OSM width. New maps preserve width explicitly.
import { ROAD_WIDTH } from '../graphics/look.js';
export const DRIVE = new Set(['trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','unclassified','residential','living_street','service','busway']);
export const PATHS = new Set(['footway','footpath','path','pedestrian','cycleway','steps','corridor','track']);
export const DEFAULT_WIDTH = Object.freeze({trunk:10,trunk_link:9,primary:9.5,primary_link:9,secondary:8,secondary_link:7.5,tertiary:7,tertiary_link:7,unclassified:6,residential:5.5,living_street:5.5,service:3.5,busway:6.4,track:3.5,footway:2.5,footpath:2.5,path:2.5,pedestrian:3.5,cycleway:2.5,steps:2.5,corridor:2.5});
export function parseWidth(value) {
  if(typeof value==='number') return Number.isFinite(value)&&value>0?value:null;
  const m=String(value??'').trim().match(/^(\d+(?:\.\d+)?)\s*(m|metres?|meters?|ft|feet|')?$/i);
  if(!m) return null;
  const n=Number(m[1])*(/^(ft|feet|')$/i.test(m[2]??'')?0.3048:1);
  return n>0?n:null;
}
export function roadWidth(r) {
  const explicit=parseWidth(r.width);
  if(explicit!==null) return explicit;
  const lanes=Number(r.l??r.lanes);
  return Number.isFinite(lanes)&&lanes>0?lanes*3.2:(DEFAULT_WIDTH[r.t]??3.5);
}
/* the width a road is drawn at in the game: drivable roads are widened by the look's ROAD_WIDTH scale
   (graphics/look.js) so there is room to race; roadWidth() above stays the real-world width */
export function drawnWidth(r) {
  const w = roadWidth(r);
  return DRIVE.has(r.t) && !ROAD_WIDTH.keep.includes(r.t) ? w * ROAD_WIDTH.scale : w;
}
/* where a road's width comes from: 'override' (a measured street width), 'osm' (OpenStreetMap width tag),
   'lanes' (lane count x 3.2 m) or 'class' (the usual width for its road class): only the first two are measurements */
export function widthSource(r) {
  if (parseWidth(r.width) !== null) return r.ws === 'override' ? 'override' : 'osm';
  const lanes = Number(r.l ?? r.lanes);
  return Number.isFinite(lanes) && lanes > 0 ? 'lanes' : 'class';
}
