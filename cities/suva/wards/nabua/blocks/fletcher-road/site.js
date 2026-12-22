/*
  Fletcher Road, Nabua, round its roundabout: Mukta Ben Road, the kindergarten, Signworks and the houses,
  MGM High School with its field, and MGM Primary School on Rifle Range Road.
  Outlines from OpenStreetMap; the sports field, extra roofs and roof colours from the user's satellite
  views; the school's corridors from the user's site map (Dec 2026). Heights are estimates.
  The compound on Mukta Ben Road at (2692, -1802) is a plain building by the user's choice.
*/
import { pitch, sheet, bayRow, tree } from '../../grounds.js';
import { buildRoundabout, CENTRE } from './roundabout.js';
import { buildFrontages } from './frontages.js';

const SCHOOL = { use: 'school', wall: '#e9e2cf', trim: '#2f7f7a', top: '#b9b8b2' };
export const BUILDINGS = [
  { id: 'mgm-high-school', at: [2515, -1618], floors: 2, h: 7.3, roof: 'flat', ...SCHOOL },
  // the three-storey painted block on Fletcher Road: colours left to right along each wall, from the photos
  { id: 'mgm-front-block', p: [[2557, -1667.5], [2583, -1667.5], [2583, -1645.5], [2557, -1645.5]], use: 'block', floors: 3, h: 10.9, roof: 'flat', top: '#b9b8b2', wall: '#c3cac9', trim: '#4a5058', panels: ['#aab8b4', '#c23f36', '#c3cac9', '#cdd2d1', '#cdd2d1', '#46526a', '#46526a'] },
  { at: [2474, -1640], floors: 2, h: 7.3, roof: 'pitched', ...SCHOOL },
  { at: [2474, -1595], floors: 1, h: 4, roof: 'pitched', ...SCHOOL },
  { id: 'mgm-primary-school', at: [2734, -1595], floors: 2, h: 7.3, roof: 'flat', ...SCHOOL, trim: '#d9604f' },
  { id: 'signworks', at: [2589, -1817], use: 'shed', h: 6.5, roof: 'pitched', top: '#9fb0cc', wall: '#dfe4ea', trim: '#3d5f94', names: ['SIGNWORKS FIJI'] },
  { at: [2608, -1805], use: 'shed', h: 5.5, roof: 'pitched', top: '#8d949c', wall: '#d9dcde', trim: '#3d5f94' },
  { p: [[2584, -1801], [2589, -1805], [2596, -1798.5], [2591, -1794]], use: 'house', roof: 'pitched', top: '#c26b50', wall: '#eadac5' },
  { at: [2620, -1790], use: 'house', top: '#a69e94', wall: '#e2dccf' },
  { p: [[2617, -1782.5], [2625.5, -1781.5], [2625, -1770], [2614, -1771]], use: 'house', top: '#93877d', wall: '#ddd5c8' },
  { at: [2640, -1787], use: 'house', roof: 'pitched', top: '#c9c9c6', wall: '#e4e2da' },
  { at: [2632, -1777], use: 'house', roof: 'pitched', top: '#b4b5b3', wall: '#e0ded6' },
  { id: 'yellow-roof-house', at: [2661, -1768], use: 'house', floors: 2, h: 6.4, roof: 'pitched', rise: 1.7, top: '#e2ab35', wall: '#f3f1ea' },
  { at: [2648, -1756], use: 'house', roof: 'pitched', top: '#e0c95f', wall: '#f0e3b0' },
  { id: 'siloam-kindergarten', at: [2671, -1754], use: 'school', floors: 1, h: 3.9, roof: 'pitched', top: '#7d6a5b', wall: '#f1efe8', trim: '#6d5a4c' },
  { at: [2684, -1782], use: 'house', roof: 'pitched', top: '#b9553e', wall: '#ecdcc6' },
  { id: 'plain-compound', at: [2692, -1802], use: 'house', floors: 1, h: 4, roof: 'pitched', top: '#dcc9a3', wall: '#ece2cc' },
  { at: [2714, -1795], use: 'house', h: 2.8, roof: 'pitched', top: '#b8483a', wall: '#e8dcc8' },
  { at: [2702, -1814], use: 'house', h: 2.8, roof: 'pitched', top: '#b5b3ad', wall: '#e3ddd0' },
  { at: [2724, -1749], use: 'office', floors: 2, h: 7.4, roof: 'pitched', top: '#8f90a0', wall: '#c9a987', trim: '#8f7a66' },
  { at: [2736, -1760], use: 'house', floors: 1, roof: 'pitched', top: '#79648f', wall: '#e3dde6' },
  { at: [2691, -1726], use: 'house', roof: 'pitched', top: '#d3cec4', wall: '#e8e2d5' },
  { at: [2710, -1721], use: 'house', roof: 'pitched', top: '#a8775c', wall: '#e5d8c5' },
  { at: [2511, -1823], use: 'shed', h: 6, top: '#b3bac4', wall: '#dfe2e4', trim: '#6b7b8c' },
  { at: [2521, -1800], use: 'shed', h: 5, roof: 'pitched', top: '#a3b3c9', wall: '#dde2e6', trim: '#6b7b8c' },
  { at: [2506, -1768], use: 'shed', h: 5, roof: 'pitched', top: '#a39b90', wall: '#ddd6ca', trim: '#7d7468' },
  { at: [2516, -1757], use: 'shed', h: 3.6, roof: 'pitched', top: '#a39b90', wall: '#ddd6ca', trim: '#7d7468' },
  { p: [[2554, -1787], [2561, -1783], [2536, -1752], [2529, -1757]], use: 'shed', h: 5.5, roof: 'pitched', top: '#c2786c', wall: '#e8d8cc', trim: '#a85a4e' }
];
export const GONE = [[2600, -1793]];                              // drawn on the map as one building: it is Signworks' yard
const YARD = [[2585, -1791], [2597, -1790], [2609, -1787], [2607, -1777]];
export const KEEP_OUT = [YARD, [[2484, -1739], [2590, -1739], [2590, -1676], [2484, -1676]],
  [[2614, -1700], [2700, -1672], [2738, -1636], [2690, -1620], [2612, -1652]], [[2592, -1752], [2632, -1744], [2648, -1763], [2662, -1755], [2676, -1744], [2660, -1700], [2612, -1698], [2592, -1712]]];

export const PLACES = { 'fletcher-roundabout': { ...CENTRE, height: 3 } };

export function grounds(root, clear, built, map) {
  sheet(root, YARD, 0.04, '#a09382');
  const roundabout = buildRoundabout(root, map), frontages = buildFrontages(root, clear, built);
  const field = pitch(root, [2536, -1707], 88, 50, 0);
  const cars = bayRow(root, [2528, -1582], [2552, -1580], { seed: 81, fill: 0.7, clear });
  [['rain-tree', 2582, -1614, 0.85], ['mango', 2572, -1600, 1.1], ['mango', 2500, -1628, 1], ['rain-tree', 2722, -1650, 0.6], ['coconut-palm', 2640, -1754, 1], ['breadfruit', 2647, -1772, 1], ['coconut-palm', 2657, -1787, 1.05], ['mango', 2698, -1748, 1], ['breadfruit', 2706, -1743, 1], ['mango', 2683, -1717, 0.9], ['mango', 2719, -1735, 0.9], ['coconut-palm', 2712, -1775, 1]].forEach(([id, x, z, s], i) => clear(x, z) && tree(root, id, x, z, s, 90 + i));
  return { cars, field, roundabout, frontages };
}
