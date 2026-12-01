/*
  Share the island's water out into squares (the same 4.8 km squares as the terrain), so only the
  water near the camera is built. Lines are cut where they cross into the next square (the cut point
  is kept in both pieces, so there is no gap); polygons are clipped to each square they cover.
*/
export const key = (tx, tz) => tx + ',' + tz;

/* cut a polyline [{x, z}] into pieces per square: Map key -> [piece, ...] */
export function cutLine(P, size, into, item) {
  const sq = p => [Math.floor(p.x / size), Math.floor(p.z / size)];
  let cur = [P[0]], [tx, tz] = sq(P[0]);
  const flush = () => { if (cur.length > 1) { const k = key(tx, tz); if (!into.has(k)) into.set(k, []); into.get(k).push({ ...item, P: cur }); } };
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i];
    // walk across every square boundary between a and b
    let t0 = 0;
    for (;;) {
      const x0 = tx * size, z0 = tz * size, dx = b.x - a.x, dz = b.z - a.z;
      let t = Infinity, nx = tx, nz = tz;
      if (dx > 0) { const s = (x0 + size - a.x) / dx; if (s < t) { t = s; nx = tx + 1; nz = tz; } }
      if (dx < 0) { const s = (x0 - a.x) / dx; if (s < t) { t = s; nx = tx - 1; nz = tz; } }
      if (dz > 0) { const s = (z0 + size - a.z) / dz; if (s < t) { t = s; nx = tx; nz = tz + 1; } }
      if (dz < 0) { const s = (z0 - a.z) / dz; if (s < t) { t = s; nx = tx; nz = tz - 1; } }
      if (!(t > t0 && t < 1)) break;
      const m = { x: a.x + dx * t, z: a.z + dz * t };
      cur.push(m); flush(); cur = [m]; tx = nx; tz = nz; t0 = t;
    }
    cur.push(b);
  }
  flush();
}

/* Sutherland-Hodgman clip of a ring [{x, z}] to a box */
function clip(P, x0, z0, x1, z1) {
  const edges = [[p => p.x >= x0, (a, b) => (x0 - a.x) / (b.x - a.x)], [p => p.x <= x1, (a, b) => (x1 - a.x) / (b.x - a.x)],
                 [p => p.z >= z0, (a, b) => (z0 - a.z) / (b.z - a.z)], [p => p.z <= z1, (a, b) => (z1 - a.z) / (b.z - a.z)]];
  let out = P;
  for (const [inside, at] of edges) {
    const src = out; out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[(i + src.length - 1) % src.length], b = src[i], ia = inside(a), ib = inside(b);
      if (ib) { if (!ia) { const t = at(a, b); out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }); } out.push(b); }
      else if (ia) { const t = at(a, b); out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }); }
    }
    if (out.length < 3) return null;
  }
  return out;
}

/* a closed ring, clipped into every square its box touches: Map key -> [piece, ...] */
export function cutRing(P, size, into, item) {
  const ring = P.length > 1 && P[0].x === P[P.length - 1].x && P[0].z === P[P.length - 1].z ? P.slice(0, -1) : P;
  if (ring.length < 3) return;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const p of ring) { x0 = Math.min(x0, p.x); z0 = Math.min(z0, p.z); x1 = Math.max(x1, p.x); z1 = Math.max(z1, p.z); }
  for (let tx = Math.floor(x0 / size); tx <= Math.floor(x1 / size); tx++) for (let tz = Math.floor(z0 / size); tz <= Math.floor(z1 / size); tz++) {
    const whole = x0 >= tx * size && x1 <= (tx + 1) * size && z0 >= tz * size && z1 <= (tz + 1) * size;
    const piece = whole ? ring : clip(ring, tx * size, tz * size, (tx + 1) * size, (tz + 1) * size);
    if (!piece) continue;
    const k = key(tx, tz); if (!into.has(k)) into.set(k, []); into.get(k).push({ ...item, P: piece });
  }
}
