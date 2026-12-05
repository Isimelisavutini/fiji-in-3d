/*
  The mall's frame, taken from its OpenStreetMap footprint: the smallest rectangle round the
  outline, with x along the long side and z across it. Everything else in the model is placed in
  this frame, so the building fills its real block and lines up with Usher and Thomson Streets.
*/
export function footprintFrame(points) {
  let best = null;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z); if (len < 1) continue;
    const ux = (b.x - a.x) / len, uz = (b.z - a.z) / len;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of points) {
      const u = p.x * ux + p.z * uz, v = -p.x * uz + p.z * ux;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const area = (u1 - u0) * (v1 - v0);
    if (!best || area < best.area) best = { area, ux, uz, u0, u1, v0, v1 };
  }
  let { ux, uz, u0, u1, v0, v1 } = best;
  if (u1 - u0 < v1 - v0) {                      // make x the long side
    [ux, uz] = [-uz, ux];
    [u0, u1, v0, v1] = [v0, v1, -u1, -u0];
  }
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  const x = cu * ux - cv * uz, z = cu * uz + cv * ux;
  return {
    x, z, L: u1 - u0, D: v1 - v0,
    yaw: Math.atan2(-uz, ux),                     // rotation.y that turns local +x onto the long side
    toLocal: (px, pz) => { const dx = px - x, dz = pz - z; return { x: dx * ux + dz * uz, z: -dx * uz + dz * ux }; }
  };
}
