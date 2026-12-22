/*
  The Shop N Save block on Fletcher Road, Nabua: the supermarket and its halls, Rajendras, the post
  office, the delivery yard and the two car parks.
  Outlines from OpenStreetMap; the post office, yard boxes, car parks and roof colours from the user's
  satellite view; walls and signs from the user's site map (Dec 2026). Heights are estimates.
*/
import { sheet, bayRow, container, tree } from '../../grounds.js';

const FRONT = [[2378, -1938], [2408, -1938], [2418, -1921], [2420, -1911], [2412, -1907], [2388, -1924], [2370, -1934]];
const SOUTH = [[2409, -1856], [2436, -1849], [2470, -1837], [2468, -1830], [2434, -1834], [2423, -1828], [2423, -1809], [2411, -1809]];
export const BUILDINGS = [
  { id: 'shop-n-save', at: [2404, -1908], floors: 2, h: 7.4, roof: 'pitched', top: '#c2c1bd', wall: '#f0e6d8', trim: '#d2552c', board: '#d2552c', ink: '#ffffff', names: ['SHOP N SAVE SUPERMARKET'] },
  { at: [2377, -1921], floors: 2, h: 7.4, roof: 'pitched', top: '#bbbab6', wall: '#f0e6d8', trim: '#d2552c' },
  { at: [2374, -1908], use: 'shed', h: 7.6, roof: 'pitched', top: '#b7b6b2', wall: '#e4dccf', trim: '#c9623d' },
  { at: [2399, -1894], use: 'shed', h: 7.6, roof: 'pitched', top: '#b4b3af', wall: '#e4dccf', trim: '#c9623d' },
  { id: 'shop-n-save-hall', at: [2349, -1888], use: 'shed', h: 8.6, roof: 'pitched', rise: 2.4, top: '#b5a48e', wall: '#e0d6c6', trim: '#c9623d' },
  { at: [2391, -1873], use: 'shed', h: 8, roof: 'pitched', top: '#b6a68f', wall: '#e0d6c6', trim: '#c9623d' },
  { at: [2434, -1890], floors: 2, h: 7.2, roof: 'hip', rise: 3, top: '#8c7f70', wall: '#ecdfcd', trim: '#b8573a' },
  { at: [2424, -1873], floors: 2, h: 7, roof: 'pitched', top: '#b3a38f', wall: '#ecdfcd', trim: '#b8573a' },
  { id: 'rajendras-nabua', at: [2464, -1865], floors: 2, h: 8.4, top: '#8e8a7c', wall: '#ebe2d3', trim: '#c23b2c', board: '#c23b2c', ink: '#ffffff', names: ['RAJENDRAS NABUA'] },
  { id: 'nabua-post-office', p: [[2350.5, -1927.5], [2358, -1924], [2357.5, -1911.5], [2346.5, -1914.5]], floors: 1, h: 4.4, roof: 'pitched', top: '#4a5c86', wall: '#eef0f2', trim: '#2b4a7d', board: '#2b4a7d', ink: '#ffffff', names: ['NABUA POST OFFICE'] },
  { at: [2334, -1942], use: 'open', h: 4.2, roof: 'flat', top: '#8a4f3f', trim: '#7d6a5c' },
  { at: [2318, -1858], use: 'shed', h: 4.5, top: '#7d3a33', wall: '#a98277', trim: '#7d3a33' },
  { at: [2483, -1845], use: 'house', top: '#b9b9b6', wall: '#e6e2d6' },
  { at: [2400, -1829], use: 'house', roof: 'pitched', top: '#dedcd6', wall: '#eadfc6' },
  { at: [2393, -1818], use: 'house', roof: 'pitched', top: '#c4c3bf', wall: '#eadfc6' },
  { at: [2395, -1805], use: 'house', top: '#d8d6d0', wall: '#eadfc6' },
  { at: [2441, -1821], use: 'house', roof: 'pitched', top: '#9a8c80', wall: '#ddd5c6' },
  { at: [2436, -1804], use: 'house', top: '#6d6a68', wall: '#ddd5c6' },
  { at: [2471, -1811], use: 'house', top: '#a9b0b3', wall: '#e1e1da' }
];
export const GONE = [];
export const KEEP_OUT = [FRONT, SOUTH, [[2284, -1900], [2322, -1925], [2345, -1925], [2345, -1905], [2322, -1893], [2305, -1870], [2282, -1862]]];

export function grounds(root, clear) {
  for (const P of [FRONT, SOUTH]) sheet(root, P, 0.05, '#7b7b7d');
  let cars = bayRow(root, [2383, -1931.5], [2404, -1931.5], { seed: 31, fill: 0.8, clear });
  cars += bayRow(root, [2391, -1923.5], [2413, -1911.5], { seed: 32, fill: 0.9, clear });
  cars += bayRow(root, [2412, -1848], [2412, -1811], { seed: 33, fill: 0.55, clear });
  cars += bayRow(root, [2466, -1837.5], [2442, -1846], { seed: 34, fill: 0.45, clear });
  const yaw = 0.55, box = ['#e4e2dc', '#c9563c', '#e4e2dc', '#d9a441', '#4a6d9c', '#e4e2dc', '#b0463a', '#e8e6e0'];
  let boxes = 0; [[2317, -1913], [2314, -1911.5], [2309.5, -1902.5], [2306.5, -1901], [2303, -1888], [2300, -1886.5], [2290.5, -1868], [2294, -1870]].forEach(([x, z], i) => { if (!clear(x, z)) return; container(root, x, z, yaw, box[i], i % 3 ? 6.1 : 9); boxes++; });
  // the bush along the creek behind the halls
  [[2351, -1846], [2364, -1846], [2377, -1850], [2349, -1833], [2362, -1833], [2375, -1838], [2359, -1822], [2384, -1843], [2338, -1840], [2325, -1839]].forEach(([x, z], i) => clear(x, z) && tree(root, ['mango', 'breadfruit', 'rain-tree', 'african-tulip'][i % 4], x, z, i % 4 === 2 ? 0.55 : 1, 40 + i));
  return { cars, boxes };
}
