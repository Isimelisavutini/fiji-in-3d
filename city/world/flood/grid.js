/*
  The flood itself, worked out on a square grid of ground heights (no three.js, so the Node tests
  can run it). It is a simple "fill from the water" picture, not a hydraulic model:
    1. the water starts where water already is: the sea (ground at or below 0) and the rivers,
       creeks and lakes from OpenStreetMap (the seed cells)
    2. it spreads to every neighbouring cell whose ground is lower than the water surface, so the
       lowest ground joined to a river or the sea fills first, and a hollow behind a ridge stays
       dry until the water comes over the ridge
    3. the current in each wet cell runs downhill along the (smoothed) ground, faster where the
       water is deeper and the ground steeper (Manning-like: speed ~ depth^(2/3) * sqrt(slope))
  Rainfall is turned into a rise of the water above the rivers' normal level with riseFor().
*/

/* metres of rise above the normal river level for a day's rain (mm in 24 h). Illustrative only:
   a steady 12 mm of rise per 10 mm of rain, so 100 mm gives about 1.2 m and 400 mm about 4.8 m. */
export const RISE_PER_MM = 0.012;
export const riseFor = mm => Math.max(0, mm) * RISE_PER_MM;

/* ground heights on an n x n grid of cells `cell` metres wide, starting at (x0, z0) (cell centres) */
export function sampleGround(heightAt, x0, z0, cell, n) {
  const h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = heightAt(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell);
  return h;
}

/* mark the cells that lines of points pass through (rivers, lake outlines): returns a Uint8Array */
export function seedCells(lines, x0, z0, cell, n, out = new Uint8Array(n * n)) {
  const mark = (x, z) => {
    const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell);
    if (i >= 0 && j >= 0 && i < n && j < n) out[j * n + i] = 1;
  };
  for (const P of lines) {
    if (!P || !P.length) continue;
    mark(P[0].x, P[0].z);
    for (let k = 1; k < P.length; k++) {
      const a = P[k - 1], b = P[k], steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (cell / 2)));
      for (let s = 1; s <= steps; s++) mark(a.x + (b.x - a.x) * s / steps, a.z + (b.z - a.z) * s / steps);
    }
  }
  return out;
}

/* the normal river level near the middle of the grid: the low quarter of the seed cells' ground
   within `radius` cells of the centre (0 at the coast, where the sea is a seed) */
export function baseLevel(h, seeds, n, radius = n / 4) {
  const c = (n - 1) / 2, list = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i;
    if ((seeds[k] || h[k] <= 0) && Math.hypot(i - c, j - c) <= radius) list.push(Math.max(0, h[k]));
  }
  if (!list.length) return null;
  list.sort((a, b) => a - b);
  return list[Math.floor(list.length * 0.25)];
}

/* fill from the seeds (and the sea) up to the water surface `level` (metres above sea).
   Returns { wet: Uint8Array (1 wet), depth: Float32Array (metres of water), count } */
export function fill(h, seeds, n, level) {
  const wet = new Uint8Array(n * n), depth = new Float32Array(n * n), queue = new Int32Array(n * n);
  let head = 0, tail = 0;
  for (let k = 0; k < n * n; k++) if ((seeds[k] || h[k] <= 0) && h[k] < level) { wet[k] = 1; queue[tail++] = k; }
  while (head < tail) {
    const k = queue[head++], i = k % n, j = (k - i) / n;
    if (i > 0) visit(k - 1); if (i < n - 1) visit(k + 1);
    if (j > 0) visit(k - n); if (j < n - 1) visit(k + n);
  }
  function visit(m) { if (!wet[m] && h[m] < level) { wet[m] = 1; queue[tail++] = m; } }
  let count = 0;
  for (let k = 0; k < n * n; k++) if (wet[k]) { depth[k] = level - h[k]; count++; }
  return { wet, depth, count };
}

/* the current in each wet cell: { vx, vz } in metres a second, downhill on the ground smoothed over
   a 5 x 5 block (so the flat floodplain still drains towards the river and the sea) */
export function currents(h, wet, depth, n, cell) {
  const s = new Float32Array(n * n), vx = new Float32Array(n * n), vz = new Float32Array(n * n);
  const R = 2;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let sum = 0, c = 0;
    for (let b = Math.max(0, j - R); b <= Math.min(n - 1, j + R); b++) for (let a = Math.max(0, i - R); a <= Math.min(n - 1, i + R); a++) { sum += h[b * n + a]; c++; }
    s[j * n + i] = sum / c;
  }
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = j * n + i; if (!wet[k]) continue;
    const gx = (s[k + 1] - s[k - 1]) / (2 * cell), gz = (s[k + n] - s[k - n]) / (2 * cell);
    const slope = Math.hypot(gx, gz); if (slope < 1e-5) continue;
    const speed = Math.min(6, 8 * Math.pow(depth[k], 2 / 3) * Math.sqrt(slope));   // capped at a fast 6 m/s
    vx[k] = -gx / slope * speed; vz[k] = -gz / slope * speed;
  }
  return { vx, vz };
}

/* the wet mask grown by one cell and softened, as bytes for a texture: the water's edge then runs
   just under the ground, which hides it, instead of stopping a cell short of the bank */
export function edgeMask(wet, n) {
  const out = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let near = 0;
    for (let b = Math.max(0, j - 1); b <= Math.min(n - 1, j + 1); b++) for (let a = Math.max(0, i - 1); a <= Math.min(n - 1, i + 1); a++) near |= wet[b * n + a];
    out[j * n + i] = near ? 255 : 0;
  }
  return out;
}
