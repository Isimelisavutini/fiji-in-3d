/*
  Ratu Mara Road, Nabua town: the shops and medical centres on the north-west side, and the police
  station, stores and office block on the island between the two arms of the road.
  Outlines from OpenStreetMap; roof colours, the car park and the buildings given by { p } from the
  user's satellite view; shopfronts from the user's site map (Dec 2026). Heights are estimates.
  8552 (the dark roof by the tyre shop end) is a plain building by the user's choice.
*/
import { sheet, bayRow, tree } from '../../grounds.js';

const LOT = [[2505.5, -2092], [2522, -2085], [2512, -2056], [2512, -2041], [2495, -2049], [2476, -2052], [2486, -2066]];
export const BUILDINGS = [
  { id: 'mas-medical-centre', at: [2512, -2144], floors: 2, h: 8.2, roof: 'pitched', top: '#c9c4bf', wall: '#efe9e2', trim: '#b5434c', names: ['ELITE DENTAL', 'CJS SUPERMARKET', "MA'S MEDICAL CENTER"] },
  { at: [2486, -2107], floors: 2, h: 7.4, roof: 'pitched', top: '#bdb99a', wall: '#ece5d8', trim: '#a94a50' },
  { at: [2473, -2082], floors: 2, top: '#bdb3ab', wall: '#efe3dc', trim: '#c77a72' },
  { at: [2463, -2092], use: 'shed', h: 4, top: '#8f8d88', wall: '#c9c5bb' },
  { at: [2458, -2076], floors: 2, roof: 'pitched', top: '#b5604e', wall: '#f0e4d4', trim: '#b04a36' },
  { at: [2447, -2067], floors: 2, roof: 'pitched', top: '#94998a', wall: '#dfe3d6', trim: '#5f7d57' },
  { p: [[2416.5, -2070.2], [2426, -2075.5], [2441.5, -2052], [2433.5, -2047]], floors: 2, roof: 'pitched', top: '#b3a283', wall: '#eee6d2', trim: '#9b7a45' },
  { at: [2417, -2045], floors: 2, h: 7.8, top: '#d9d8d3', wall: '#e7ecef', trim: '#2f6596' },
  { at: [2407, -2032], floors: 1, roof: 'pitched', top: '#cdd6da', wall: '#dbe4e8', trim: '#3a6d94' },
  { id: 'plain-hall', at: [2382, -2024], use: 'shed', h: 6.5, roof: 'pitched', top: '#5d5a5a', wall: '#ddd6c9', trim: '#8a8379' },
  { id: 'otronics', at: [2378, -2010], floors: 2, roof: 'pitched', top: '#c3b79d', wall: '#ece6d8', trim: '#3f7a5c', names: ['OTRONICS PTE'] },
  { at: [2354, -2004], use: 'shed', h: 5, roof: 'pitched', top: '#77866d', wall: '#c9d1c0', trim: '#5d7a5b' },
  { at: [2331, -2002], use: 'house', roof: 'pitched', top: '#6f8068', wall: '#dcdccb' },
  { id: 'nabua-police-station', at: [2564, -2118], floors: 2, h: 7.6, top: '#dcdad5', wall: '#f1efe9', trim: '#2b4a7d', names: ['NABUA BAKERY', 'NABUA POLICE STATION', 'SUPERDRUG'] },
  { id: 'health-plus', at: [2554, -2101], floors: 2, h: 7.6, top: '#d5d2cd', wall: '#efece6', trim: '#7d8f9b', names: ['HEALTH PLUS DIAGNOSTICS'] },
  { at: [2552, -2069], floors: 2, h: 9, roof: 'pitched', rise: 2, top: '#a49683', wall: '#d9cfbf', trim: '#8a7c69' },
  { id: 'nabua-office-block', at: [2540, -2023], use: 'office', floors: 4, h: 14.6, top: '#8f8478', wall: '#d6cabb', trim: '#b7a894', roofBoxes: [[2522, -2028, 7, 5.5, 2.6, '#a89c8e'], [2538, -2036, 3, 3, 1.4, '#c9c9c6']] },
  { id: 'nabua-tyre', p: [[2500, -2031.5], [2507.5, -2029.5], [2505, -2018.5], [2498, -2021]], use: 'shop', h: 4.6, top: '#8b8b88', wall: '#dfe5ea', trim: '#1f5d9c', names: ['NABUA TYRE SALES & SERVICES'] },
  { at: [2465, -2005], use: 'house', floors: 2, roof: 'pitched', top: '#9a9891', wall: '#e6e0d3', id: 'solar-house', roofBoxes: [[2459, -2009, 6, 3.2, 0.12, '#1c2c47'], [2470, -2000, 4, 3, 0.12, '#1c2c47']] },
  { at: [2458, -1977], floors: 1, top: '#9aa08f', wall: '#d9dccb', trim: '#7a8a68' },
  { at: [2419, -1994], floors: 1, h: 5, roof: 'pitched', top: '#bd6048', wall: '#efe0cf', trim: '#a94f3a' },
  { at: [2405, -1982], use: 'house', roof: 'pitched', top: '#b9c0c6', wall: '#dfe1de' },
  { at: [2485, -2168], use: 'open', h: 4.2, roof: 'pitched', top: '#e6e5e1', trim: '#8c9196' },
  { at: [2476, -2160], use: 'open', h: 4.6, roof: 'pitched', top: '#e9e8e4', trim: '#8c9196' },
  { at: [2454, -2179], use: 'shed', h: 4, top: '#e2e1dc', wall: '#e8e6df', trim: '#9aa0a5' },
  { p: [[2461.5, -2140.5], [2477.5, -2130], [2471, -2121], [2455, -2131]], use: 'shed', h: 5, roof: 'pitched', top: '#ebeae6', wall: '#eceae3', trim: '#9aa0a5' },
  { at: [2448, -2139], use: 'house', roof: 'pitched', top: '#8d99a5', wall: '#dadfe0' },
  { at: [2438, -2121], use: 'house', top: '#a3a5a4', wall: '#e4dfd2' },
  { at: [2426, -2102], use: 'house', top: '#8c4a3f', wall: '#e8dcc8' },
  { at: [2416, -2079], use: 'house', roof: 'pitched', top: '#7f7391', wall: '#e2dde2' }
];
/* outlines still on the map whose buildings are gone in the satellite view (the car park is there now) */
export const GONE = [[2490, -2026], [2476, -2037], [2500, -2052]];
export const KEEP_OUT = [LOT];

export function grounds(root, clear) {
  sheet(root, LOT, 0.05, '#77777a');
  let cars = bayRow(root, [2509, -2057], [2519, -2084], { seed: 11, fill: 0.85, clear });
  cars += bayRow(root, [2492, -2071], [2482, -2055], { seed: 12, fill: 0.6, clear });
  [['rain-tree', 2491, -1998, 0.8], ['mango', 2499, -2004, 1], ['mango', 2502, -1991, 0.9], ['coconut-palm', 2513, -1994, 1], ['coconut-palm', 2483, -1991, 1], ['mango', 2453, -2112, 1.1], ['breadfruit', 2443, -2108, 1], ['rain-tree', 2578, -2032, 0.6]].forEach(([id, x, z, s], i) => tree(root, id, x, z, s, 20 + i));
  return { cars };
}
