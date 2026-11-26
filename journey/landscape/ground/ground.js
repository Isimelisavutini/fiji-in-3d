/*
  The shape of the land, in metres: the coast, cane country and headland laid out along the route,
  the volcanic hills, the far islands, and the flattened road bed. Pure maths, no drawing, so the
  tests can check it (for example that the road never runs into a hill).
*/
import { lat, K, SPU, sm, ROAD_END, roadY, zoneA, zoneB } from '../../route/route.js';
import { fbm, ridged } from '../noise/noise.js';
import { siteGround } from '../sites/sites.js';

export const MPS = SPU * K;              // metres per stop (26)
export const xc = u => lat(u) * K;       // road centre x (m)
export const zc = u => -u * MPS;         // road centre z (m)
export const SEA = -2;                   // sea level (m); the road starts 2 m above it

/* volcanic hill field: ridged peaks, 0..~1 */
const hills = (x, z) => { const r = ridged(x * 0.0021 + 3.1, z * 0.0021 - 1.7); return r * r * 1.6 + fbm(x * 0.006, z * 0.006, 3) * 0.15; };

/* far islands on the horizon (kept well clear of the road) */
const ISL = [
  { x: -1500, z: -300, r: 520, p: 210 }, { x: -2600, z: -1300, r: 800, p: 330 }, { x: -1900, z: -2600, r: 650, p: 260 },
  { x: 900, z: -3200, r: 700, p: 300 }, { x: -600, z: -4200, r: 900, p: 380 }, { x: 2400, z: -2300, r: 750, p: 290 }, { x: 3200, z: -500, r: 900, p: 350 }
];
function islands(x, z) {
  let h = -40;
  for (const I of ISL) {
    const d = Math.hypot(x - I.x, (z - I.z) * 0.85) / I.r; if (d > 1.2) continue;
    const fall = Math.max(0, 1 - d * d);
    h = Math.max(h, I.p * Math.pow(fall, 1.5) * (0.35 + 0.9 * ridged(x * 0.004 + I.p, z * 0.004)) + (1.2 - d) * 12 + SEA - 2);
  }
  return h;
}

/* ---------- the planned ground ---------- */
export function ground(x, z) {
  const u = -z / MPS, ry = roadY(u), d = x - xc(u), D = Math.abs(d);
  const a = zoneA(u), b = zoneB(u), w1 = 1 - a, w2 = a * (1 - b), w3 = b;
  const H = hills(x, z);
  let y = 0;
  if (w1 > 0) { // coast: beach and reef on the left, lowland and hills on the right
    let c;
    if (d < 0) c = D < 40 ? ry - Math.max(0, D - 8) * 0.07 : D < 280 ? SEA - 0.3 - (D - 40) / 240 * 1.9 + fbm(x * 0.02, z * 0.02, 3) * 0.7 : SEA - 2.2 - Math.min(12, (D - 280) * 0.06);
    else c = ry + Math.max(0, D - 10) * 0.025 + H * 230 * sm(D, 70, 520);
    y += w1 * c;
  }
  if (w2 > 0) { // inland: fields, a river on the right, forested hills both sides
    let c = ry + fbm(x * 0.01, z * 0.01, 3) * 1.2 - 0.4 + H * 260 * sm(D, 110, 600);
    c -= (c + 3.6) * Math.exp(-Math.pow((d - 40) / 9, 2));  // river channel, bed about 1.6 m below sea level so it holds water
    y += w2 * c;
  }
  if (w3 > 0) { // headland ridge: land falls away to the sea on both sides, cliff beyond the lookout
    let c = ry - Math.max(0, D - 10) * 0.42 + fbm(x * 0.03, z * 0.03, 3) * 0.8;
    c = Math.max(c, SEA - 12);
    c -= sm(u, ROAD_END - 0.2, ROAD_END + 1.6) * (ry + 14);
    y += w3 * c;
  }
  if (u < -0.6) y -= sm(u, -0.6, -3) * 6;           // the road starts at the landing beach
  y = Math.max(y, islands(x, z));
  y = siteGround(x, z, y);                        // level pads and paths for buildings beside the road
  // the road bed: flatten a 9 m road with shoulders, slight camber
  const f = 1 - sm(D, 6.5, 13);
  if (u > -1.6 && u < ROAD_END + 0.2) y = y * (1 - f) + (ry - 0.03 * D) * f;
  return y;
}
