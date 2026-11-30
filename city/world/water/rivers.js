/*
  Rivers, creeks (streams), canals and drains as flat strips of water laid over the hills.
  Widths come from the OSM width tag where it is mapped, otherwise a typical width for the kind.
  Wide stretches (the Rewa, the Sigatoka, the Nadi river mouths) are also mapped as water areas
  (lakes.js), so the strip sits inside them there.
*/
import { ribbon, densify, roundCorners } from '../../map/road-geometry.js';

export const WIDTH = { river: 12, canal: 6, stream: 3, drain: 2 };
export const LIFT = 0.045;           // above the ground and the lakes, just under the roads (0.05 and up), so road crossings stay on top

export const widthOf = l => Math.min(60, Math.max(1, Number.isFinite(l.width) && l.width > 0 ? l.width : WIDTH[l.kind] || 3));

function inside(P, x, z) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c;
  }
  return c;
}

/* the strips for some pieces of line: [geometry, ...]; where a river runs through a mapped water
   area (bodies), the area is the river there and no strip is drawn over it */
export function riverStrips(lines, bodies = []) {
  const boxes = bodies.map(b => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (const p of b.P) { x0 = Math.min(x0, p.x); z0 = Math.min(z0, p.z); x1 = Math.max(x1, p.x); z1 = Math.max(z1, p.z); } return { P: b.P, x0, z0, x1, z1 }; });
  const wet = p => boxes.some(b => p.x >= b.x0 && p.x <= b.x1 && p.z >= b.z0 && p.z <= b.z1 && inside(b.P, p.x, p.z));
  const out = [];
  for (const l of lines) {
    if (l.P.length < 2) continue;
    const hw = widthOf(l) / 2, P = densify(roundCorners(l.P, hw + 2), 15);
    let run = [];
    const flush = () => { if (run.length > 1) out.push(ribbon(run, hw, LIFT)); run = []; };
    let prev = null;
    for (const p of P) {
      if (boxes.length && wet(p)) { if (run.length) { run.push(p); flush(); } }
      else { if (!run.length && prev) run.push(prev); run.push(p); }     // each dry run reaches just into the water at both ends
      prev = p;
    }
    flush();
  }
  return out;
}
