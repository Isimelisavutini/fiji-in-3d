/*
  The Stinson Parade bridge on the map (Suva). markBridge(map) swaps the stretch of road over the
  creek for the bridge's own curve and flags it as a deck, so the road layer leaves it to the bridge
  model while traffic still drives it; buildBridge(scene, map) puts up the model, and the ground
  lookup carries vehicles and people over the deck. The water and banks are waterfront/creek-mouth/.
*/
import { batch } from '../../../../../../city/graphics/batch.js';
import * as THREE from '../../../../../../city/shared/three.js';
import { addDeck } from '../../../../../../city/world/terrain/heights.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../city/graphics/time-of-day.js';
import { lookFor } from '../../../../../../city/graphics/look.js';
import { LENGTH, HALF, LAST, FIRST, at, steps, lift } from './path.js';
import { build } from './model.js';

const NAME = 'Stinson Parade', NODE = [-1161, -328.8];           // where the approach road and the bridge way meet on the map
const flat = S => S.flatMap(s => { const p = at(s); return [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10]; });
const same = (p, i) => Math.abs(p[i] - NODE[0]) < 0.15 && Math.abs(p[i + 1] - NODE[1]) < 0.15;

/* before the roads are built. Returns the deck's road, or null if the map has no such crossing */
export function markBridge(map) {
  const done = map.roads.find(r => r.deck); if (done) return done;
  const a = map.roads.findIndex(r => r.t === 'trunk' && same(r.p, r.p.length - 2)), b = map.roads.findIndex(r => r.t === 'trunk' && same(r.p, 0));
  if (a < 0 || b < 0) return null;
  const city = map.roads[a], market = map.roads[b], deck = { ...market, n: NAME, p: flat(steps(0, LENGTH, 4)), deck: true };
  map.roads[a] = { ...city, n: NAME, p: [...city.p.slice(0, 2), ...flat(steps(FIRST, 0, 5)).slice(2)] };
  map.roads[b] = { ...market, n: NAME, p: [...flat(steps(LENGTH, LAST, 5)).slice(0, -2), ...market.p.slice(-2)] };
  map.roads.push(deck);
  return deck;
}

/* the deck joins the ground lookup before anything is laid out on it */
export function raiseDeck() { return addDeck({ P: steps(0, LENGTH, 2).map(at), half: HALF + 0.6, lift }); }

export function buildBridge(scene, map) {
  if (!map.roads.some(r => r.deck)) return null;
  const glow = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd890', emissiveIntensity: 0.1 });
  const { root, ...counts } = build({ look: lookFor('suva'), glow }), group = batch(root, 'stinson-parade-bridge');
  for (const m of group.children) if (m.material.userData.castsNone) m.castShadow = false;
  scene.add(group);
  const apply = minutes => { glow.emissiveIntensity = 0.1 + (timeOfDayProfile(minutes).night || 0) * 2.8; };
  apply(getTimeOfDay()); onTimeOfDayChange(apply);
  const mid = at(LENGTH / 2);
  return { group, x: mid.x, z: mid.z, length: LENGTH, ...counts };
}

export default Object.freeze({
  "id": "unnamed-crossing-way-275127659",
  "bridgeId": "town-suva-275127659",
  "name": "Stinson Parade bridge",
  "scope": "town",
  "corridor": "Suva Main Road",
  "routeType": "Main road",
  "division": "central",
  "placeId": "suva",
  "waterway": "Nabukalou Creek",
  "osmWayId": 275127659,
  "osmUrl": "https://www.openstreetmap.org/way/275127659",
  "x": -1149,
  "z": -355,
  "lat": -18.13679,
  "lon": 178.42414,
  "overtureVerified": false,
  "overtureLengthM": null,
  "status": "modelled"
});
