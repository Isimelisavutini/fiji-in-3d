/*
  Race tracks that follow real roads. Each track file (built by tools/build-race-track.py from the game's
  OpenStreetMap road files) holds the line to drive and its checkpoints, in game metres (x east, z south).

  Pure (no DOM, no three.js) so tests/race.js can check it in Node.
*/

export const TRACKS = [
  { id: 'suva-nausori', file: 'suva-nausori.json', name: 'Suva Bus Stand to Nausori Bus Stand', area: 'Suva · Nasinu · Nausori' },
];
/* not built yet: shown in the track list as locked */
export const COMING = [
  { name: 'Suva City Loop', area: 'Victoria Parade · Waimanu Road' },
  { name: 'Seafront Run', area: 'Queen Elizabeth Drive · Laucala Bay' },
];

/* the line, ready to race: points, running distance, checkpoints as distances along the line */
export function prepare(raw, reverse = false) {
  let pts = [];
  for (let i = 0; i < raw.line.length; i += 2) pts.push({ x: raw.line[i], z: raw.line[i + 1] });
  if (reverse) pts = pts.reverse();
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const length = at[at.length - 1];
  // checkpoints about every 800 m, the last one the finish, worked out on the line so both directions get them
  const step = 800, cps = [];
  for (let d = step; d < length - 300; d += step) cps.push(d);
  cps.push(length);
  const [from, to] = reverse ? [raw.to, raw.from] : [raw.from, raw.to];
  const short = `${from.replace(/ Bus Station$/, '')} → ${to.replace(/ Bus Station$/, '')}`;
  return {
    id: raw.id + (reverse ? ':rev' : ''), trackId: raw.id, reverse,
    name: `${from.replace(/Station$/, 'Stand')} to ${to.replace(/Station$/, 'Stand')}`, short, from, to,
    via: reverse ? [...raw.via].reverse() : raw.via,
    pts, at, length, checkpoints: cps,
  };
}

/* a point and the road's direction at distance d along the line */
export function pointAt(track, d) {
  const { pts, at } = track;
  d = Math.max(0, Math.min(track.length, d));
  let lo = 0, hi = at.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= d) lo = m; else hi = m; }
  const a = pts[lo], b = pts[hi], seg = at[hi] - at[lo] || 1, f = (d - at[lo]) / seg;
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1;
  return { x: a.x + dx * f, z: a.z + dz * f, dx: dx / L, dz: dz / L, heading: Math.atan2(dx, dz), i: lo };
}

/*
  Where the car is along the line: distance from the start, how far off the line, and the segment.
  Only looks near the last known segment, so a car can't skip ahead by cutting across.
*/
export function progressAt(track, x, z, hint = 0, window = 40) {
  const { pts, at } = track;
  let best = { d: 0, off: Infinity, i: 0 };
  const from = Math.max(0, hint - window), to = Math.min(pts.length - 2, hint + window);
  for (let i = from; i <= to; i++) {
    const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
    const f = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2));
    const px = a.x + dx * f, pz = a.z + dz * f, off = Math.hypot(x - px, z - pz);
    if (off < best.off) best = { d: at[i] + f * Math.sqrt(L2), off, i };
  }
  return best;
}

/* 83456 ms -> "1:23.45" */
export function formatTime(ms) {
  if (ms == null || !isFinite(ms)) return '--:--.--';
  const cs = Math.floor(ms / 10), m = Math.floor(cs / 6000), s = Math.floor(cs / 100) % 60, c = cs % 100;
  return `${m}:${String(s).padStart(2, '0')}.${String(c).padStart(2, '0')}`;
}

/* high scores, best 10 per track and direction, kept on this device */
const KEY = 'vc-race-scores';
export function readScores(storage) {
  try { return JSON.parse(storage.getItem(KEY)) || {}; } catch { return {}; }
}
export function topScores(storage, trackKey) {
  return (readScores(storage)[trackKey] || []).slice().sort((a, b) => a.ms - b.ms);
}
export function addScore(storage, trackKey, entry) {
  const all = readScores(storage);
  const list = (all[trackKey] || []).concat([entry]).sort((a, b) => a.ms - b.ms).slice(0, 10);
  all[trackKey] = list;
  try { storage.setItem(KEY, JSON.stringify(all)); } catch { /* storage off: the time still shows */ }
  const rank = list.indexOf(entry);
  return rank < 0 ? null : rank + 1;
}
