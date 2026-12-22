/*
  Stands the Suva Municipal Market on its block between Harris Road, Usher Street, Rodwell Road and the bus
  stand. OpenStreetMap maps the market as an area with no building, so the place and size of each roof come
  from the user's satellite view (Dec 2026) lined up with the OpenStreetMap streets round it.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { batch } from '../../../../../../../../../city/graphics/batch.js';
import { groundRange } from '../../../../../../../../../city/world/terrain/drape.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../city/graphics/time-of-day.js';
import { createMarketArchitecture, MARKET_YAW } from './architecture.js';

export const CENTRE = { x: -1090.6, z: -440.2 };                          // the middle of the main hall
const onMap = P => P.map(([u, v]) => ({ x: CENTRE.x + u * Math.cos(MARKET_YAW) + v * Math.sin(MARKET_YAW), z: CENTRE.z - u * Math.sin(MARKET_YAW) + v * Math.cos(MARKET_YAW) }));
const plain = P => P.map(([x, z]) => ({ x: CENTRE.x + x, z: CENTRE.z + z }));
/* what the market covers, in map metres */
export const FOOTPRINTS = {
  hall: onMap([[-41.6, -19.7], [44.2, -19.7], [44.2, 19.7], [-41.6, 19.7]]),
  walkway: onMap([[-37.5, 18.5], [32.1, 18.5], [32.1, 28.4], [-37.5, 28.4]]),
  pavilion: onMap(Array.from({ length: 6 }, (_, k) => [65.6 + 22 * Math.cos(-0.111 + k * Math.PI / 3), 4.7 + 22 * Math.sin(-0.111 + k * Math.PI / 3)])),
  longRoof: onMap([[-50, -34.5], [38.5, -34.5], [46.3, -26], [46.3, -21], [-50, -21]]),
  annex: onMap([[-59.2, -17.7], [-52.3, -19.7], [-45, 5.7], [-51.9, 7.7]]),
  tents: onMap([[-60, -40], [-37, -47.5], [-13, -53], [14, -50.5], [14, -34.5], [-50, -34.5], [-56.5, -30.5]]),
  rodwellSide: plain([[38, -45.3], [64.2, -45.3], [72.4, -35], [72.9, 25.5], [62.4, 25.5], [57.6, 14], [41.1, -7]]),
  canopy: plain([[49.6, 64.7], [50.1, 68.7], [54.6, 70.7], [61.1, 67.2], [66.6, 60.2], [68.6, 54.6]]),
};

/* before the roads are laid: no trees on the market, and the footpath goes round the pavilion instead of through it */
export function markMarket(map) {
  if (!map.businesses?.some(b => b.n === 'Suva Market' && b.k === 'amenity:marketplace')) return false;
  map.businesses = map.businesses.map(b => b.n === 'Suva Market' && b.k === 'amenity:marketplace' ? { ...b, x: CENTRE.x, z: CENTRE.z, top: 15 } : b);   // its label floats over the roof; the model carries its own signs
  (map.keepOut ||= []).push(...Object.values(FOOTPRINTS));
  const i = map.roads.findIndex(r => r.t === 'footway' && r.p[0] === -1017.7 && r.p[1] === -403.5 && r.p.at(-2) === -1034.3 && r.p.at(-1) === -364.7);
  if (i >= 0) { map.roads = map.roads.slice(); map.roads[i] = { ...map.roads[i], p: [-1017.7, -403.5, -1019, -394, -1021.3, -384, -1026, -375.2, -1030.6, -369.4, -1034.3, -364.7] }; }
  return true;
}

export function buildMarket(scene) {
  const { marketComplex: model, matPendantBulb } = createMarketArchitecture(THREE), y = groundRange(FOOTPRINTS.hall)[1];
  model.rotation.y = MARKET_YAW; model.position.set(CENTRE.x, y, CENTRE.z);
  const lamps = []; model.traverse(o => { if (o.isLight) lamps.push(o); else if (o.isMesh && o.material.map) o.userData.sign = true; });
  lamps.forEach(l => l.removeFromParent());                                // the walkway glows by its tubes here, not by costly lamps
  const size = new THREE.Box3().setFromObject(model), out = batch(model, 'suva-municipal-market'); scene.add(out);
  const apply = minutes => { matPendantBulb.emissiveIntensity = 0.3 + (timeOfDayProfile(minutes).night || 0) * 1.6; }; apply(getTimeOfDay()); onTimeOfDayChange(apply);
  return { group: out, x: CENTRE.x, z: CENTRE.z, height: size.max.y - y, bounds: size };
}
