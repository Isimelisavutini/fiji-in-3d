/*
  Flat geometry for roads, built along polylines of {x, z} points (x east, z south):
  - offsetLine: the line moved sideways (left of the drawing direction is +off), mitred and clamped
  - ribbon: a flat strip of half-width hw, at height y, optionally shifted sideways
  - wall: a thin vertical strip (a kerb face) along an offset line, from y0 to y1
  - dashes and solid lines for road markings
  - roundCorners: sharp bends replaced by short curves, so strips do not notch on the inside
  - cutNear: the parts of a line that stay clear of given points (junctions), as separate lines
  - arrow and disc shapes laid flat
*/
import * as THREE from '../shared/three.js';

export function offsetLine(P, off) {
  const out = [];
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
    let dx = b.x - a.x, dz = b.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    let nx = dz, nz = -dx, k = 1;
    if (i > 0 && i < P.length - 1) {
      const p = P[i - 1], c = P[i], n = P[i + 1];
      let ax = c.x - p.x, az = c.z - p.z; const la = Math.hypot(ax, az) || 1; ax /= la; az /= la;
      let bx = n.x - c.x, bz = n.z - c.z; const lb = Math.hypot(bx, bz) || 1; bx /= lb; bz /= lb;
      const mx = az + bz, mz = -(ax + bx), ml = Math.hypot(mx, mz);
      if (ml > 0.2) { nx = mx / ml; nz = mz / ml; k = Math.min(2.5, 1 / Math.max(0.4, nx * az - nz * ax)); }
    }
    out.push({ x: P[i].x + nx * off * k, z: P[i].z + nz * off * k, nx: nx * k, nz: nz * k });
  }
  return out;
}

function flatGeometry(pos, idx) {
  // wind the triangles so they face up (the order depends on the drawing direction)
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vz = pos[c + 2] - pos[a + 2];
    if (uz * vx - ux * vz < 0) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const nrm = new Float32Array(pos.length); for (let k = 1; k < nrm.length; k += 3) nrm[k] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}

export function ribbon(P, hw, y, off = 0) {
  const O = offsetLine(P, off), pos = [], idx = [];
  O.forEach((c, i) => {
    pos.push(c.x + c.nx * hw, y, c.z + c.nz * hw, c.x - c.nx * hw, y, c.z - c.nz * hw);
    if (i > 0) { const j = i * 2; idx.push(j - 2, j, j - 1, j - 1, j, j + 1); }
  });
  return flatGeometry(pos, idx);
}

export function wall(P, off, y0, y1) {
  const O = offsetLine(P, off), pos = [], nrm = [], idx = [];
  O.forEach((c, i) => {
    const L = Math.hypot(c.nx, c.nz) || 1, nx = c.nx / L * Math.sign(-off || 1), nz = c.nz / L * Math.sign(-off || 1);
    pos.push(c.x, y0, c.z, c.x, y1, c.z); nrm.push(nx, 0, nz, nx, 0, nz);
    if (i > 0) { const j = i * 2; idx.push(j - 2, j - 1, j, j, j - 1, j + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(idx);
  return g;
}

/* dashes along a polyline: dash length, gap, half width, height, sideways offset */
export function dashes(P, dash, gap, hw, y, off = 0) {
  const Q = off ? offsetLine(P, off) : P, out = [];
  let carry = 0;
  for (let i = 1; i < Q.length; i++) {
    const a = Q[i - 1], b = Q[i], L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    let s = carry;
    for (; s < L; s += dash + gap) {
      const e = Math.min(L, s + dash);
      out.push(ribbon([{ x: a.x + ux * s, z: a.z + uz * s }, { x: a.x + ux * e, z: a.z + uz * e }], hw, y));
    }
    carry = s - L;
  }
  return out;
}

export const solid = (P, hw, y, off = 0) => ribbon(P, hw, y, off);

/* sharp bends rounded: each bend of more than ~20 degrees becomes a short curve */
export function roundCorners(P, radius) {
  if (P.length < 3) return P;
  const out = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const p = P[i - 1], c = P[i], n = P[i + 1];
    const la = Math.hypot(c.x - p.x, c.z - p.z), lb = Math.hypot(n.x - c.x, n.z - c.z);
    if (la < 0.5 || lb < 0.5) { out.push(c); continue; }
    const ax = (c.x - p.x) / la, az = (c.z - p.z) / la, bx = (n.x - c.x) / lb, bz = (n.z - c.z) / lb;
    const turn = Math.acos(Math.max(-1, Math.min(1, ax * bx + az * bz)));
    if (turn < 0.35) { out.push(c); continue; }
    const t = Math.min(radius * Math.tan(turn / 2), la * 0.45, lb * 0.45);
    const s = { x: c.x - ax * t, z: c.z - az * t }, e = { x: c.x + bx * t, z: c.z + bz * t };
    const steps = Math.max(2, Math.ceil(turn / 0.25));
    for (let k = 0; k <= steps; k++) {
      const u = k / steps, v = 1 - u;
      out.push({ x: v * v * s.x + 2 * v * u * c.x + u * u * e.x, z: v * v * s.z + 2 * v * u * c.z + u * u * e.z });
    }
  }
  out.push(P[P.length - 1]);
  return out;
}

/* the parts of P more than r(i) metres (along the line) from each of its vertices i listed in cuts */
export function cutNear(P, cuts) {
  if (!cuts.length) return [P];
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
  const total = S[S.length - 1];
  const gone = cuts.map(({ i, r }) => [S[i] - r, S[i] + r]).sort((a, b) => a[0] - b[0]);
  const keep = []; let from = 0;
  for (const [a, b] of gone) { if (a > from) keep.push([from, a]); from = Math.max(from, b); }
  if (from < total) keep.push([from, total]);
  const at = s => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const t = (s - S[i - 1]) / ((S[i] - S[i - 1]) || 1); return { x: P[i - 1].x + (P[i].x - P[i - 1].x) * t, z: P[i - 1].z + (P[i].z - P[i - 1].z) * t }; };
  return keep.filter(([a, b]) => b - a > 1).map(([a, b]) => {
    const Q = [at(a)]; for (let i = 0; i < P.length; i++) if (S[i] > a && S[i] < b) Q.push(P[i]); Q.push(at(b)); return Q;
  });
}

/* a straight-ahead arrow painted on the road at (x, z), pointing along (dx, dz) */
export function arrow(x, z, dx, dz, y) {
  const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  const sx = -dz, sz = dx, pt = (f, s) => [x + dx * f + sx * s, y, z + dz * f + sz * s];
  const pos = [...pt(-2.4, 0.15), ...pt(-2.4, -0.15), ...pt(0.6, -0.15), ...pt(0.6, 0.15), ...pt(0.6, 0.6), ...pt(0.6, -0.6), ...pt(2.2, 0)].flat();
  return flatGeometry(pos, [0, 1, 2, 0, 2, 3, 4, 5, 6]);
}

/* a flat disc, as a triangle fan */
export function disc(x, z, r, y, seg = 18) {
  const pos = [x, y, z], idx = [];
  for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2; pos.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r); if (k) idx.push(0, k, k + 1); }
  return flatGeometry(pos, idx);
}

/* extra points so no stretch is longer than step metres */
export function densify(P, step) {
  const out = [P[0]];
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / step));
    for (let k = 1; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n });
  }
  return out;
}
