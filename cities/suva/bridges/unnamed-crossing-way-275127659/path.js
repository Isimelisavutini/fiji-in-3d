/*
  Where the Stinson Parade bridge runs (Suva), in map metres: one smooth centre line from the city
  approach, over the mouth of Nabukalou Creek, to the market approach. It passes through the
  OpenStreetMap points of the road (ways either side of, and including, bridge way 275127659,
  © OpenStreetMap contributors, ODbL). s is metres along the deck: 0 at the city end, LENGTH at the
  market end; the approaches carry on below 0 and past LENGTH. o is metres to the side, + to the
  right of the traffic (the creek side, east), - to the left (the harbour side, west).
*/
const NODES = [[-1198.9, -280.3], [-1161, -328.8], [-1153.6, -343], [-1148.5, -357.4], [-1144.3, -383.6], [-1144.3, -395.5], [-1145.3, -421]];
const CITY_END = { x: -1164, z: -325 }, MARKET_END_Z = -386;    // where the deck's joints are, on the banks
const STEP = 1.5;

export const HALF_ROAD = 5, FOOTPATH = 2.2, HALF = HALF_ROAD + FOOTPATH;      // the same widths the game's roads use here
export const RISE = 0.6;                                                    // the deck's gentle hump, in the middle

/* Catmull-Rom through the nodes, so the bends are one flowing curve, then even steps along it */
function curve() {
  const P = NODES, fine = [];
  for (let i = 0; i + 1 < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], L = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const tan = (p, q, k) => (q[k] - p[k]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1) * L;
    for (let n = 0; n < 40; n++) {
      const t = n / 40, t2 = t * t, t3 = t2 * t;
      fine.push([0, 1].map(k => (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * tan(a, c, k) + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * tan(b, d, k)));
    }
  }
  fine.push(P[P.length - 1]);
  return fine;
}
const line = curve(), run = [0];
for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
const nearest = f => line.reduce((best, p, i) => (f(p) < f(line[best]) ? i : best), 0);
const START = run[nearest(p => Math.hypot(p[0] - CITY_END.x, p[1] - CITY_END.z))], END = run[nearest(p => Math.abs(p[1] - MARKET_END_Z))];

export const LENGTH = END - START;
export const FIRST = -START, LAST = run[run.length - 1] - START;              // how far the line reaches either way

/* the centre line at s: position and heading (unit, the way the traffic goes) */
export function at(s) {
  const r = Math.max(0, Math.min(run[run.length - 1], s + START));
  let i = 1; while (i < run.length - 1 && run[i] < r) i++;
  const point = k => { const t = (r - run[k - 1]) / (run[k] - run[k - 1] || 1); return [line[k - 1][0] + (line[k][0] - line[k - 1][0]) * t, line[k - 1][1] + (line[k][1] - line[k - 1][1]) * t]; };
  const p = point(i), a = line[Math.max(0, i - 4)], b = line[Math.min(line.length - 1, i + 3)], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { x: p[0], z: p[1], dx: (b[0] - a[0]) / L, dz: (b[1] - a[1]) / L };
}
/* the map point s along and o to the right */
export const spot = (s, o) => { const p = at(s); return { x: p.x - p.dz * o, z: p.z + p.dx * o }; };
/* even steps from s0 to s1, both included */
export function steps(s0, s1, step = STEP) { const n = Math.max(1, Math.round((s1 - s0) / step)); return Array.from({ length: n + 1 }, (_, i) => s0 + (s1 - s0) * i / n); }
/* how far the deck stands above the natural ground: nothing at either end, RISE in the middle, no kink */
export const lift = s => (s <= 0 || s >= LENGTH ? 0 : RISE * Math.sin(Math.PI * s / LENGTH) ** 2);
