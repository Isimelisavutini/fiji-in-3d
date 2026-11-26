/*
  The journey route: the one set of numbers the timeline and the landscape share.

  Change the road here and both follow: the timeline places milestone nodes, pins and cards with it,
  and the landscape lays the 3D road, camera and scenery along it.

  Units
    stop position (u, t): 0 at the start, +1 per milestone, extra space at chapter starts and anniversaries
    page units: the timeline's drawing units; 1 page unit = 0.05 m in the landscape
*/
import { DATA } from '../content/milestones.js';

/* ---- camera and spacing (page units) ---- */
export const FOCUS = 0.75;   // how far ahead of the camera the current stop sits, in stops
export const SPU = 520;      // page units between stops along the road
export const FL = 900;       // camera focal length in screen pixels
export const CAMH = 300;     // camera eye height above the road
export const PXU = 380;      // page scroll pixels per stop
export const K = 0.05;       // metres per page unit (landscape scale)

/* ---- the road's line: side-to-side weave, in page units ---- */
export const lat = u => 230 * Math.sin(u * 0.85);

/* ---- where each milestone and chapter sits along the road ---- */
export const T = [], eraPos = [];
{
  let p = 0.6;
  DATA.forEach((d, i) => { if (i === 0 || DATA[i - 1].e !== d.e) { eraPos[d.e] = p; p += 0.9; } T[i] = p; p += d.ann ? 1.35 : 1; });
}
export const END = T[T.length - 1] + 0.9;

/* ---- the planned road (metres) ---- */
export const sm = (x, a, b) => { if (x <= a) return 0; if (x >= b) return 1; x = (x - a) / (b - a); return x * x * (3 - 2 * x); };
export const ROAD_END = 41.2;                                          // the lookout at the end of the road
export const roadY = u => 3 * sm(u, 14, 30) + 15 * sm(u, 31, 38.5);    // height: rises gently inland, then climbs the headland
export const zoneA = u => sm(u, 11, 17);                               // 0 coast (chapter 1) -> 1 inland (chapter 2)
export const zoneB = u => sm(u, 28.5, 33);                             // 0 inland -> 1 headland (chapter 3)

/* camera stop position: the camera stands FL page units behind the current point */
export const camU = t => t - FL / SPU;

/* road height at stop u relative to the road under the camera at t, in page units (0 when the road is flat) */
export const roadRise = (u, t) => (roadY(Math.min(u, ROAD_END)) - roadY(camU(t))) / K;
