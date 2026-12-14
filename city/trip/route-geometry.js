/*
  The shape of a route line (issue #44), kept apart from three.js so it can be checked in Node.
    densify(points, step)       the route's points with extra points so no gap is longer than `step` metres,
                                so the line can follow the hills between road corners
    ribbonArrays(points, ground) centre points raised onto the ground, the sideways direction at each point
                                (mitred at corners, never wider than 4x at a hairpin), the distance along the route,
                                and two triangles per stretch; the width is added on the graphics card so it can
                                grow with the camera distance
    routeBounds(points)         [x0, z0, x1, z1] around the route
    fitView(bounds, { narrow }) where to aim the camera and how far back to stand to see the whole route;
                                on a phone the bottom sheet covers the lower half, so aim a little nearer the camera
  Points are game metres { x, z } (map/projection.js toXZ), the same the route finder returns.
*/

export function densify(points, step = 10) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.z)) continue;
    const prev = out[out.length - 1];
    if (prev) {
      const d = Math.hypot(a.x - prev.x, a.z - prev.z);
      if (d < 0.05) continue;                         // repeated point
      const n = Math.floor(d / step);
      for (let k = 1; k <= n; k++) {
        const t = k / (n + 1);
        out.push({ x: prev.x + (a.x - prev.x) * t, z: prev.z + (a.z - prev.z) * t });
      }
    }
    out.push({ x: a.x, z: a.z });
  }
  return out;
}

export function ribbonArrays(points, ground = () => 0) {
  const n = points.length;
  const position = new Float32Array(n * 2 * 3), side = new Float32Array(n * 2 * 2), along = new Float32Array(n * 2);
  const index = n > 1 ? new Uint32Array((n - 1) * 6) : new Uint32Array(0);
  let run = 0;
  const unit = (dx, dz) => { const l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  for (let i = 0; i < n; i++) {
    const p = points[i], y = ground(p.x, p.z);
    if (i > 0) run += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);
    const a = i > 0 ? unit(p.x - points[i - 1].x, p.z - points[i - 1].z) : null;
    const b = i < n - 1 ? unit(points[i + 1].x - p.x, points[i + 1].z - p.z) : null;
    const d1 = a || b || [1, 0], d2 = b || a || [1, 0];
    let tx = d1[0] + d2[0], tz = d1[1] + d2[1];
    if (Math.hypot(tx, tz) < 1e-6) { tx = d1[0]; tz = d1[1]; }   // turns right back on itself
    [tx, tz] = unit(tx, tz);
    // the sideways direction is square to the averaged heading, stretched so both stretches keep their width
    const cos = tx * d1[0] + tz * d1[1];
    const k = Math.min(4, 1 / Math.max(0.25, cos));
    const sx = -tz * k, sz = tx * k;
    for (let s = 0; s < 2; s++) {
      const v = i * 2 + s, sign = s ? -1 : 1;
      position.set([p.x, y, p.z], v * 3);
      side.set([sx * sign, sz * sign], v * 2);
      along[v] = run;
    }
    if (i < n - 1) index.set([i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2], i * 6);
  }
  return { position, side, along, index, length: run };
}

export function routeBounds(points) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const p of points) {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
    if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x;
    if (p.z < z0) z0 = p.z; if (p.z > z1) z1 = p.z;
  }
  return x0 === Infinity ? null : [x0, z0, x1, z1];
}

/*
  The camera looks down from the south-east (main.js flyTo: offset 0.55, 0.6, 0.75 times the distance).
  A route too long to see from the highest camera (the game draws about 12 km) starts at its first point instead,
  with `whole: false`, so the panel can say the overview is close up.
*/
export function fitView(bounds, { narrow = false, maxDist = 3400, start = null } = {}) {
  if (!bounds) return null;
  const [x0, z0, x1, z1] = bounds;
  const span = Math.max(x1 - x0, z1 - z0, 1);
  const need = narrow ? span * 1.5 : span * 1.05;
  let mid = { x: (x0 + x1) / 2, z: (z0 + z1) / 2 }, whole = true;
  if (need > maxDist && start) { mid = { x: start.x, z: start.z }; whole = false; }
  const dist = whole ? Math.min(maxDist, Math.max(narrow ? 260 : 180, need)) : (narrow ? 900 : 700);
  // on a phone the sheet covers the lower half, so aim a little nearer the camera to lift the route into the top half
  const k = narrow ? dist * 0.3 / Math.hypot(0.55, 0.75) : 0;
  return { target: { x: mid.x + 0.55 * k, z: mid.z + 0.75 * k }, dist, span, whole };
}
