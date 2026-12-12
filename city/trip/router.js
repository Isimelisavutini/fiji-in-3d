/*
  The route finder (issue #40): the best route between two points on Viti Levu's roads, by car or on foot, worked out on
  the device (router-worker.js runs this off the main thread; nothing is sent anywhere). Pure, so it runs in Node too.

    route(graph, { from: {x, z}, to: {x, z}, mode: 'drive' | 'walk', via?: [{x, z}], alternatives = 2 })
      -> { routes: [{ distance_m, duration_s, points: [{x, z}], via: [names], stretches: [{ name, distance_m, duration_s }], edges }] }
      or { routes: [], reason }

  How:
    - Both ends snap to the nearest point on a road the mode may use (within 500 m), splitting that road, so a trip starts
      mid-street rather than at the nearest junction.
    - A* over directed road pieces (so turn bans and turn costs work), with a straight-line time estimate.
    - Driving: one-ways and roundabouts in their direction, OSM turn bans (no_* / only_*), no cars where cars may not go,
      speed = OSM maxspeed or Fiji defaults (routing-graph.js SPEED; 50 km/h in towns). We drive on the LEFT, so turning
      right (across the oncoming lane) costs more than turning left. U-turns only at a dead end.
    - Walking: 4.8 km/h, either way along one-ways, off motorways and foot=no, a small extra on busy main roads, steps allowed.
    - Alternatives: make the best route's roads dearer and search again; keep a route only if it is under 1.4x the best
      time and at least 30% different.
*/
import { ONEWAY, NO_CAR, NO_FOOT, edgePoints } from './routing-graph.js';

export const WALK_SPEED = 4.8 / 3.6;
const SNAP_MAX = 500;
const BUSY = new Set(['trunk', 'primary', 'trunk_link', 'primary_link']);
const TURN = { left: 4, right: 10, sharp: 6, uturn: 30 };      // seconds, driving

/* ---------- what a mode may use ---------- */
function allowed(g, e, dir, mode) {
  const f = g.flags[e];
  if (mode === 'walk') return !(f & NO_FOOT);
  if (f & NO_CAR) return false;
  if (mode === 'drive' && (f & ONEWAY) && dir === 1) return false;    // 'drive-any' ignores one-ways (for the reason only)
  return true;
}
function edgeTime(g, e, mode) {
  if (mode === 'walk') return g.length[e] / WALK_SPEED * (BUSY.has(g.classes[g.cls[e]]) ? 1.15 : 1);
  return g.length[e] / g.speed[e];
}

/* turning from directed piece dIn onto dOut at a junction: seconds, or Infinity when not allowed */
function turnCost(g, dIn, dOut, node, mode) {
  if (mode === 'walk') return 0;
  const eIn = dIn >> 1, eOut = dOut >> 1;
  const rs = g.restrictions.get(node);
  if (rs) {
    const wIn = g.way[eIn], wOut = g.way[eOut];
    for (const r of rs) if (r.fromWay === wIn) {
      if (r.only ? r.toWay !== wOut : r.toWay === wOut) return Infinity;
    }
  }
  if (eIn === eOut && (dIn & 1) !== (dOut & 1)) return null;          // a U-turn: decided by the caller
  const i = eIn * 4 + (dIn & 1) * 2, o = eOut * 4 + (dOut & 1) * 2;
  const ax = g.headIn[i], az = g.headIn[i + 1], bx = g.headOut[o], bz = g.headOut[o + 1];
  const dot = ax * bx + az * bz, cross = ax * bz - az * bx;          // z points south: cross > 0 is a RIGHT turn
  const angle = Math.atan2(Math.abs(cross), dot) * 180 / Math.PI;
  if (angle < 30) return 0;
  let s = cross > 0 ? TURN.right : TURN.left;
  if (angle > 120) s += TURN.sharp;
  return s;
}

/* ---------- snapping an end onto the network ---------- */
export function snap(g, p, mode, max = SNAP_MAX) {
  const { cells, size } = g.grid;
  let best = null;
  const cx = Math.floor(p.x / size), cz = Math.floor(p.z / size), reach = Math.ceil(max / size);
  const seen = new Set();
  for (let r = 0; r <= reach; r++) {
    for (let i = cx - r; i <= cx + r; i++) for (let j = cz - r; j <= cz + r; j++) {
      if (Math.max(Math.abs(i - cx), Math.abs(j - cz)) !== r) continue;
      for (const e of cells.get(i + ',' + j) || []) {
        if (seen.has(e)) continue; seen.add(e);
        if (!allowed(g, e, 0, mode) && !allowed(g, e, 1, mode)) continue;
        const pts = edgePoints(g, e); let run = 0;
        for (let k = 2; k < pts.length; k += 2) {
          const ax = pts[k - 2], az = pts[k - 1], dx = pts[k] - ax, dz = pts[k + 1] - az, L = Math.hypot(dx, dz);
          const t = L ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (L * L))) : 0;
          const qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(p.x - qx, p.z - qz);
          if (!best || d < best.dist) best = { e, dist: d, x: qx, z: qz, along: run + L * t };
          run += L;
        }
      }
    }
    // anything in a further ring is at least (r * size) away
    if (best && best.dist <= r * size) break;
  }
  if (!best || best.dist > max) return null;
  best.t = g.length[best.e] ? best.along / g.length[best.e] : 0;
  return best;
}

/* ---------- a small binary heap ---------- */
class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v, top = v[0], topKey = k[0], lk = k.pop(), lv = v.pop();
    if (k.length) {
      let i = 0; const n = k.length;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; }
      k[i] = lk; v[i] = lv;
    }
    this.lastKey = topKey;
    return top;
  }
}

/* ---------- one search between two snapped ends ---------- */
function search(g, a, b, mode, weight) {
  const D = g.edgeCount * 2, dist = new Float64Array(D).fill(Infinity), prev = new Int32Array(D).fill(-2);
  const speed = mode === 'walk' ? WALK_SPEED : g.maxSpeed;
  const h = n => Math.hypot(g.x[n] - b.x, g.z[n] - b.z) / speed;
  const end = d => (d & 1) ? g.from[d >> 1] : g.to[d >> 1];
  const cost = e => edgeTime(g, e, mode) * (weight ? weight[e] : 1);
  const heap = new Heap();
  let best = Infinity, bestFrom = -1, bestDir = 0, direct = false;
  // the same road at both ends
  if (a.e === b.e) for (const dir of [0, 1]) {
    if (!allowed(g, a.e, dir, mode)) continue;
    const frac = dir ? a.t - b.t : b.t - a.t;
    if (frac >= 0 && frac * cost(a.e) < best) { best = frac * cost(a.e); direct = true; bestDir = dir; }
  }
  const zeroStart = new Set();
  for (const dir of [0, 1]) {
    if (!allowed(g, a.e, dir, mode)) continue;
    const d = a.e * 2 + dir, c = (dir ? a.t : 1 - a.t) * cost(a.e);
    if ((dir ? a.t : 1 - a.t) < 1e-9) zeroStart.add(d);
    dist[d] = c; prev[d] = -1; heap.push(c + h(end(d)), d);
  }
  while (heap.size) {
    const d = heap.pop();
    if (heap.lastKey >= best) break;
    const n = end(d), base = dist[d];
    if (heap.lastKey > base + h(n) + 1e-9) continue;                // stale entry
    let exits = 0;
    for (let i = g.adjStart[n]; i < g.adjStart[n + 1]; i++) {
      const e = g.adj[i];
      for (const dir of [0, 1]) {
        if ((dir ? g.to[e] : g.from[e]) !== n || !allowed(g, e, dir, mode)) continue;
        const o = e * 2 + dir;
        if (o === (d ^ 1)) continue;
        exits++;
      }
    }
    for (let i = g.adjStart[n]; i < g.adjStart[n + 1]; i++) {
      const e = g.adj[i];
      for (const dir of [0, 1]) {
        if ((dir ? g.to[e] : g.from[e]) !== n || !allowed(g, e, dir, mode)) continue;
        const o = e * 2 + dir;
        let t = zeroStart.has(d) && prev[d] === -1 ? 0 : turnCost(g, d, o, n, mode);   // an end snapped onto a junction makes no turn
        if (t === null) t = mode === 'walk' ? 0 : exits === 0 ? TURN.uturn : Infinity;   // U-turn only at a dead end
        if (e === b.e) {                                                   // reaching the end mid-road
          const rest = dir ? 1 - b.t : b.t;
          const total = base + (rest < 1e-9 ? 0 : t) + rest * cost(e);
          if (total < best && (rest < 1e-9 || t !== Infinity)) { best = total; bestFrom = d; bestDir = dir; direct = false; }
        }
        if (t === Infinity) continue;
        const c = base + t + cost(e);
        if (c < dist[o]) { dist[o] = c; prev[o] = d; heap.push(c + h(end(o)), o); }
      }
    }
  }
  if (best === Infinity) return null;
  const chain = [];
  if (!direct) for (let d = bestFrom; d >= 0; d = prev[d]) chain.push(d);
  chain.reverse();
  return { chain, lastDir: bestDir, direct };
}

/* part of a directed road piece, from fraction f0 to f1 of its length (measured a -> b) */
function piece(g, e, f0, f1) {
  const pts = edgePoints(g, e), L = g.length[e], out = [];
  const at = f => {
    let want = f * L, run = 0;
    for (let k = 2; k < pts.length; k += 2) {
      const s = Math.hypot(pts[k] - pts[k - 2], pts[k + 1] - pts[k - 1]);
      if (run + s >= want || k === pts.length - 2) { const t = s ? Math.min(1, Math.max(0, (want - run) / s)) : 0; return { x: pts[k - 2] + (pts[k] - pts[k - 2]) * t, z: pts[k - 1] + (pts[k + 1] - pts[k - 1]) * t, k }; }
      run += s;
    }
    return { x: pts[0], z: pts[1], k: 2 };
  };
  const lo = Math.min(f0, f1), hi = Math.max(f0, f1), p0 = at(lo), p1 = at(hi);
  out.push({ x: p0.x, z: p0.z });
  for (let k = p0.k; k < p1.k; k += 2) out.push({ x: pts[k], z: pts[k + 1] });
  out.push({ x: p1.x, z: p1.z });
  return f0 <= f1 ? out : out.reverse();
}

/* turn a search result into the route the panel shows, measured with the real (unweighted) costs */
function build(g, a, b, found, mode) {
  const legs = [];                              // [edge, f0, f1, dir]
  if (found.direct) legs.push([a.e, a.t, b.t, found.lastDir]);
  else {
    found.chain.forEach((d, i) => {
      const e = d >> 1, dir = d & 1;
      const f0 = i === 0 ? a.t : dir ? 1 : 0;
      legs.push([e, f0, dir ? 0 : 1, dir]);
    });
    legs.push([b.e, found.lastDir ? 1 : 0, b.t, found.lastDir]);
  }
  const points = [], stretches = [], edges = [];
  let distance = 0, duration = 0, prevD = -1, prevLen = 0;
  for (const [e, f0, f1, dir] of legs) {
    const frac = Math.abs(f1 - f0), m = frac * g.length[e], s = frac * edgeTime(g, e, mode);
    const d = e * 2 + dir;
    if (prevD >= 0 && frac > 1e-9 && prevLen > 1e-9) { const t = turnCost(g, prevD, d, dir ? g.to[e] : g.from[e], mode); duration += t === null ? (mode === 'walk' ? 0 : TURN.uturn) : t > 0 && t !== Infinity ? t : 0; }
    prevD = d; prevLen = frac;
    distance += m; duration += s; edges.push(e);
    for (const p of piece(g, e, f0, f1)) { const q = points[points.length - 1]; if (!q || Math.hypot(q.x - p.x, q.z - p.z) > 0.01) points.push(p); }
    const name = g.names[g.name[e]], last = stretches[stretches.length - 1];
    if (last && last.name === name) { last.distance_m += m; last.duration_s += s; } else if (m > 0) stretches.push({ name, distance_m: m, duration_s: s });
  }
  const byName = new Map();
  for (const st of stretches) if (st.name) byName.set(st.name, (byName.get(st.name) || 0) + st.distance_m);
  const via = [...byName].sort((x, y) => y[1] - x[1]).slice(0, 2).map(([n]) => n);
  return { distance_m: distance, duration_s: duration, points, via, stretches, edges: [...new Set(edges)] };
}

function joinLegs(parts) {
  const out = { distance_m: 0, duration_s: 0, points: [], via: [], stretches: [], edges: [] };
  for (const r of parts) {
    out.distance_m += r.distance_m; out.duration_s += r.duration_s;
    out.points.push(...(out.points.length ? r.points.slice(1) : r.points));
    out.stretches.push(...r.stretches); out.edges.push(...r.edges);
    for (const n of r.via) if (!out.via.includes(n)) out.via.push(n);
  }
  out.via = out.via.slice(0, 2);
  return out;
}

const fmt = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(1) + ' km';

/* ---------- the whole ask ---------- */
export function route(g, { from, to, mode = 'drive', via = [], alternatives = 2 } = {}) {
  if (mode !== 'drive' && mode !== 'walk') return { routes: [], reason: 'Choose Drive or Walk.' };
  const what = mode === 'walk' ? 'path or road you can walk on' : 'road you can drive on';
  const stops = [from, ...via, to];
  const snapped = stops.map(p => snap(g, p, mode));
  for (let i = 0; i < stops.length; i++) if (!snapped[i]) {
    const which = i === 0 ? 'The start' : i === stops.length - 1 ? 'The destination' : 'A stop on the way';
    return { routes: [], reason: `${which} is more than ${fmt(SNAP_MAX)} from any mapped ${what}.` };
  }
  const parts = [];
  for (let i = 0; i + 1 < snapped.length; i++) {
    const found = search(g, snapped[i], snapped[i + 1], mode);
    if (!found) return { routes: [], reason: noRouteReason(g, snapped[i], snapped[i + 1], mode) };
    parts.push(build(g, snapped[i], snapped[i + 1], found, mode));
  }
  const best = joinLegs(parts);
  const routes = [best];
  if (!via.length && alternatives > 0) {
    const weight = new Float32Array(g.edgeCount).fill(1);
    const a = snapped[0], b = snapped[1];
    for (let tries = 0; tries < alternatives + 2 && routes.length <= alternatives; tries++) {
      for (const r of routes) for (const e of r.edges) weight[e] *= 1.6;
      const found = search(g, a, b, mode, weight);
      if (!found) break;
      const r = build(g, a, b, found, mode);
      if (r.duration_s > best.duration_s * 1.4) break;
      const differs = routes.every(o => {
        const shared = new Set(o.edges); let same = 0;
        for (const st of r.edges) if (shared.has(st)) same += g.length[st];
        return same / Math.max(1, r.distance_m) <= 0.7;
      });
      if (differs) routes.push(r);
    }
  }
  return { routes };
}

function noRouteReason(g, a, b, mode) {
  if (mode === 'drive' && search(g, a, b, 'drive-any')) return 'One-way roads leave no legal way to drive between these places. Try walking, or pick a nearby spot.';
  return `No connected ${mode === 'walk' ? 'path or road' : 'road'} joins these places on the map. They may be on different islands, or the map may be missing a link.`;
}
