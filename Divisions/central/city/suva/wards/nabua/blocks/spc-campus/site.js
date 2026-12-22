/*
  The north end of Nabua: the Pacific Community (SPC) campus east of Ratu Mara Road, the corner building
  with its red fin at Nabua Road, and the lots between the two arms of Ratu Mara Road.
  Outlines from OpenStreetMap; the car park, extra roofs and roof colours from the user's satellite view;
  walls, green trim and the corner's curved balcony from the user's site map (Dec 2026). Heights are estimates.
*/
import { sheet, bayRow, tree } from '../../grounds.js';
import { bx, wall } from '../../../../../../../../city/shared/facade.js';
import { mat } from '../../../../../../../../city/graphics/materials.js';

const PARK = [[2674, -2112], [2696, -2124], [2716, -2113], [2742, -2103], [2729, -2070], [2716, -2074], [2676, -2092]];
const SPC = { wall: '#e9e4d6', trim: '#3f7f6d' };
export const BUILDINGS = [
  { id: 'nabua-road-corner', at: [2594, -2150], floors: 2, h: 9, top: '#7d7f71', wall: '#e6ded2', trim: '#8f2f33' },
  { at: [2604, -2170], floors: 1, h: 5.4, roof: 'pitched', top: '#d8c9b8', wall: '#ece3d5', trim: '#a98f74' },
  { at: [2619, -2183], use: 'house', top: '#8d9691', wall: '#dfded3' },
  { at: [2626, -2203], use: 'house', top: '#b4babf', wall: '#e5e5df' },
  { at: [2642, -2188], use: 'shed', h: 4, roof: 'pitched', top: '#dcdbd6', wall: '#e3e1da', trim: '#9aa0a5' },
  { id: 'satish-motormart', at: [2659, -2250], floors: 1, h: 5.4, top: '#cfd2d4', wall: '#eef0f1', trim: '#28609a', names: ['SATISH MOTORMART'] },
  { at: [2676, -2243], use: 'shed', h: 5, roof: 'pitched', top: '#c4c7c8', wall: '#e2e4e4', trim: '#28609a' },
  { id: 'spc-front', at: [2652, -2133], use: 'office', floors: 2, roof: 'pitched', top: '#6f8f80', ...SPC, names: ['PACIFIC COMMUNITY (SPC)'], board: '#f4f1e8', ink: '#1f5a4b' },
  { at: [2657, -2151], use: 'office', floors: 2, roof: 'pitched', top: '#7a9184', ...SPC },
  { at: [2683, -2163], use: 'office', floors: 1, roof: 'pitched', top: '#7d9186', ...SPC },
  { at: [2695, -2198], use: 'office', floors: 1, roof: 'pitched', top: '#6b5145', ...SPC },
  { p: [[2676, -2195], [2687.5, -2191], [2679, -2180.5], [2669.5, -2185]], use: 'office', floors: 1, roof: 'pitched', top: '#a08c80', ...SPC },
  { id: 'simons-place', at: [2711, -2159], use: 'house', floors: 2, roof: 'pitched', top: '#7d6452', wall: '#e8d9bf', trim: '#a56a3a', names: ['SIMONS PLACE'], board: '#f4efe2', ink: '#6b3f1d' },
  { at: [2730, -2174], use: 'house', floors: 1, roof: 'pitched', top: '#b98a5c', wall: '#e8d9bf' },
  { id: 'spc-main', at: [2740, -2125], use: 'office', floors: 2, roof: 'pitched', top: '#6c8a7c', ...SPC },
  { at: [2755, -2140], use: 'office', floors: 1, roof: 'pitched', top: '#9c4038', ...SPC },
  { at: [2749, -2177], use: 'house', top: '#a59a86', wall: '#e2dac8' },
  { at: [2761, -2172], use: 'house', top: '#a59a86', wall: '#e2dac8' },
  { at: [2633, -2099], use: 'house', top: '#d5d3cd', wall: '#e8e5db' },
  { at: [2582, -2236], use: 'shed', h: 4, roof: 'pitched', top: '#e0dfda', wall: '#e4e2db' },
  { at: [2558, -2223], use: 'shed', h: 5, roof: 'pitched', top: '#a68f74', wall: '#ddd2bf' },
  { at: [2549, -2208], use: 'house', top: '#b5664f', wall: '#ead9c3' }
];
export const GONE = [];
export const KEEP_OUT = [PARK];

export function grounds(root, clear, built) {
  sheet(root, PARK, 0.04, '#7b7b7d');
  let cars = 0;
  [[[2703, -2114], [2690, -2091]], [[2705, -2113], [2720, -2087], true], [[2726, -2104], [2714, -2080]]].forEach(([a, b], i) => { cars += bayRow(root, i === 1 ? b : a, i === 1 ? a : b, { seed: 60 + i, fill: 0.35, clear }); });
  cars += bayRow(root, [2634, -2240], [2648, -2219], { seed: 65, fill: 1, clear }); cars += bayRow(root, [2643, -2236], [2657, -2215], { seed: 66, fill: 0.9, clear });
  [['rain-tree', 2668, -2107, 0.9], ['mango', 2694, -2141, 1], ['mango', 2714, -2132, 1], ['mango', 2689, -2176, 0.9], ['coconut-palm', 2655, -2084, 1], ['coconut-palm', 2664, -2078, 1.1], ['coconut-palm', 2677, -2072, 1], ['coconut-palm', 2708, -2062, 1.05], ['coconut-palm', 2719, -2058, 1], ['coconut-palm', 2612, -2192, 1]].forEach(([id, x, z, s], i) => clear(x, z) && tree(root, id, x, z, s, 70 + i));
  // the corner building: a long white balcony band on the street sides and the tall red fin
  const c = built.get('nabua-road-corner');
  if (c) {
    const P = c.outline, white = mat('#eceae4'), red = mat('#8f2f33'), near = P.map((a, i) => ({ i, d: Math.hypot((a.x + P[(i + 1) % P.length].x) / 2 - 2580, (a.z + P[(i + 1) % P.length].z) / 2 + 2138) })).sort((a, b) => a.d - b.d).slice(0, 2);
    for (const { i } of near) { const w = wall(c.group, P[i], P[(i + 1) % P.length]); bx(w, -0.3, w.L + 0.3, 4.3, 5.4, 0, 1.6, white); bx(w, -0.3, w.L + 0.3, 7.4, 7.8, 0, 1.8, white); }
    const w = wall(c.group, P[near[0].i], P[(near[0].i + 1) % P.length]); bx(w, -0.4, 0.4, 0, 14.5, -3.2, 2, red);
  }
  return { cars };
}
