/*
  The shore round the mouth of Nabukalou Creek, Suva, as one ring of {x, z} map points: the harbour,
  the creek up to Scott Street, and the banks between. Inside it the real sea is drawn instead of the
  30 m terrain grid (which has land across the creek), so the water runs under the bridge. The banks
  are the OpenStreetMap coastline (© OpenStreetMap contributors, ODbL); under the bridge they follow
  its end walls. Out in the harbour the ring just takes in the water off the wharves and Stinson Parade.
*/
import { LENGTH, HALF, spot } from '../../bridges/unnamed-crossing-way-275127659/path.js';
import { SEAWALL_LINE } from '../seawall.js';

const p = (x, z) => ({ x, z }), E = HALF + 0.3;
/* each bank, water's edge in ring order: kind says how it is built (banks.js) */
export const BANKS = [
  { id: 'stinson-parade', kind: 'wall', P: [p(-1206.1, -293.2), p(-1188, -310.6), spot(1.5, -E)] },
  { id: 'city-end', kind: 'abutment', P: [spot(1.5, -E), spot(7.5, E)] },
  { id: 'village-6', kind: 'rocks', P: [spot(7.5, E), p(-1077.5, -296.1)] },
  { id: 'scott-street', kind: 'culvert', P: [p(-1077.5, -296.1), p(-1070.6, -305.8)] },
  { id: 'fish-market', kind: 'wall', P: [p(-1070.6, -305.8), p(-1074.5, -306.9), p(-1123, -363.4)] },
  { id: 'bus-yard', kind: 'rocks', P: [p(-1123, -363.4), p(-1130.1, -373.6), spot(LENGTH - 2, E)] },
  { id: 'market-end', kind: 'abutment', P: [spot(LENGTH - 2, E), spot(LENGTH - 2, -E)] },
  { id: 'wharf', kind: 'quay', P: [spot(LENGTH - 2, -E), p(-1157.1, -376.4), p(-1280.7, -480.8)] },
  { id: 'kings-wharf', kind: 'quay', P: [p(-1280.7, -480.8), p(-1086.4, -937.1)] },
];
/* the shore south of Sukuna Park, up to where the built promenade (seawall.js) takes over */
BANKS.push({ id: 'south-shore', kind: 'wall', P: [p(-1493.6, 382), p(-1483.3, 293.6), p(-1428, 243.9), p(-1411.2, 116.7), SEAWALL_LINE[SEAWALL_LINE.length - 1]] });
const HARBOUR = [p(-1123, -954), p(-2700, -954), p(-2700, 382)], [SOUTH] = BANKS.slice(-1);

export const RING = [...BANKS.filter(b => b !== SOUTH).flatMap(b => b.P.slice(0, -1)), p(-1086.4, -937.1), ...HARBOUR, ...SOUTH.P, ...SEAWALL_LINE.slice(1, -1).reverse()];
