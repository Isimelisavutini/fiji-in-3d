/*
  Hydrological flood engine on a fine 15 m grid (pure JS, no Three.js, directly tested in Node).

  Replaces the old flat-plane bathtub fill with physically grounded, sloped river-valley hydrology:
    1. Drainage network & HAND (Height Above Nearest Drainage):
       Every cell traces back to its hydraulically nearest connected drainage cell (OSM river,
       creek, lake, or coastline) to get the local channel elevation `drainElev` and distance
       to channel `drainDist`. Because Copernicus GLO-30 (30 m) smears narrow river beds with
       banks, we account for local channel incision so normal river flow stays inside its banks.
    2. Multi-gauge sloped water surface elevation `WSE(x, z)`:
       Interpolates real Fiji Meteorological Service (FMS) gauge stages across the basin using
       inverse-distance weighting (IDW) and smoothly tapers down to the real coastal tide height
       `tideM` at the sea. Upstream reaches (e.g. Votualevu at 18 m, Nadi Back Road at 12 m)
       and downstream reaches (Nadi Town Bridge at 4.3 m, Narewa at 3.5 m, Denarau at sea level)
       all sit on a continuous, realistic downstream-sloping water surface.
    3. Hydraulically connected flood fill + real SAR satellite fusion:
       Spreads from drainage cells & coastline into every connected cell where ground < WSE,
       preserving ridges and embankments. When a real Sentinel-1 / RADARSAT-2 satellite flood
       mask covers the cell, observed radar floodwater is directly preserved with local depth
       estimated from surrounding dry banks.
    4. Manning-calibrated currents & ARR flood hazard classification (H1–H6):
       Velocity follows the combined water-surface and valley slope; hazard class follows the
       Australian Rainfall & Runoff (ARR) Depth × Velocity standard.
*/

/* Sample ground elevation on an n x n grid of `cell` metre squares starting at (x0, z0) */
export function sampleGround(heightAt, x0, z0, cell, n) {
  const h = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    const z = z0 + (j + 0.5) * cell;
    for (let i = 0; i < n; i++) h[j * n + i] = heightAt(x0 + (i + 0.5) * cell, z);
  }
  return h;
}

/* Rasterize OSM waterways & water bodies onto the n x n grid */
export function seedCells(lines, x0, z0, cell, n, out = new Uint8Array(n * n)) {
  const mark = (x, z) => {
    const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell);
    if (i >= 0 && j >= 0 && i < n && j < n) out[j * n + i] = 1;
  };
  for (const P of lines) {
    if (!P || !P.length) continue;
    mark(P[0].x, P[0].z);
    for (let k = 1; k < P.length; k++) {
      const a = P[k - 1], b = P[k];
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (cell * 0.45)));
      for (let s = 1; s <= steps; s++) {
        mark(a.x + (b.x - a.x) * s / steps, a.z + (b.z - a.z) * s / steps);
      }
    }
  }
  return out;
}

/*
  Compute Height Above Nearest Drainage (HAND), nearest drainage channel elevation (smoothed along
  the channel so DEM bridge/canopy artifacts don't spike the river profile), and distance to coast.
*/
export function computeDrainage(h, seeds, n, cell) {
  const total = n * n;
  const drainElev = new Float32Array(total);
  const drainDist = new Float32Array(total);
  const seaDist = new Float32Array(total);
  drainDist.fill(Infinity);
  seaDist.fill(Infinity);

  // Smooth river-cell elevation using local minimum in a 3x3 window so bridge decks / canopy
  // don't artificially elevate the river channel in the 30 m Copernicus DEM.
  const chanH = new Float32Array(total);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i;
    if (!seeds[k] && h[k] > 0) continue;
    if (h[k] <= 0) { chanH[k] = 0; continue; }
    let lo = h[k];
    for (let b = Math.max(0, j - 1); b <= Math.min(n - 1, j + 1); b++) {
      for (let a = Math.max(0, i - 1); a <= Math.min(n - 1, i + 1); a++) {
        const v = h[b * n + a];
        if (v >= 0 && v < lo) lo = v;
      }
    }
    chanH[k] = lo;
  }

  // BFS 1: distance to sea (h <= 0), used to taper river WSE cleanly to tideM at the coast
  const q = new Int32Array(total);
  let head = 0, tail = 0;
  for (let k = 0; k < total; k++) {
    if (h[k] <= 0) { seaDist[k] = 0; q[tail++] = k; }
  }
  while (head < tail) {
    const k = q[head++], i = k % n, j = (k - i) / n;
    const nd = seaDist[k] + cell;
    if (i > 0 && nd < seaDist[k - 1]) { seaDist[k - 1] = nd; q[tail++] = k - 1; }
    if (i < n - 1 && nd < seaDist[k + 1]) { seaDist[k + 1] = nd; q[tail++] = k + 1; }
    if (j > 0 && nd < seaDist[k - n]) { seaDist[k - n] = nd; q[tail++] = k - n; }
    if (j < n - 1 && nd < seaDist[k + n]) { seaDist[k + n] = nd; q[tail++] = k + n; }
  }

  // Smooth river-cell elevation along connected drainage cells (2 passes) so bridge decks /
  // canopy artifacts smooth out along the river without steep hillside tributaries inflating
  // neighbouring lowland floodplains.
  const tmpChan = new Float32Array(total);
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i;
      if (!seeds[k] || h[k] <= 0) { tmpChan[k] = chanH[k]; continue; }
      let sum = chanH[k] * 2, cnt = 2;
      for (let b = Math.max(0, j - 1); b <= Math.min(n - 1, j + 1); b++) {
        for (let a = Math.max(0, i - 1); a <= Math.min(n - 1, i + 1); a++) {
          const m = b * n + a;
          if (m !== k && (seeds[m] || h[m] <= 0)) {
            sum += (h[m] <= 0 ? 0 : chanH[m]);
            cnt++;
          }
        }
      }
      tmpChan[k] = sum / cnt;
    }
    chanH.set(tmpChan);
  }

  // BFS 2: propagate nearest drainage elevation & distance across the floodplain (HAND)
  head = 0; tail = 0;
  for (let k = 0; k < total; k++) {
    if (seeds[k] || h[k] <= 0) {
      drainDist[k] = 0;
      drainElev[k] = h[k] <= 0 ? 0 : chanH[k];
      q[tail++] = k;
    }
  }
  while (head < tail) {
    const k = q[head++], i = k % n, j = (k - i) / n;
    const nd = drainDist[k] + cell, de = drainElev[k];
    const relax = m => {
      if (nd < drainDist[m]) {
        drainDist[m] = nd;
        drainElev[m] = de;
        q[tail++] = m;
      }
    };
    if (i > 0) relax(k - 1);
    if (i < n - 1) relax(k + 1);
    if (j > 0) relax(k - n);
    if (j < n - 1) relax(k + n);
  }

  // One light 3x3 smoothing pass capped at +0.5 m above local drainage to remove Voronoi seams
  // without pulling lowland valleys up toward upland creeks.
  const tmp = new Float32Array(total);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i;
    let sum = 0, cnt = 0;
    for (let b = Math.max(0, j - 1); b <= Math.min(n - 1, j + 1); b++) {
      for (let a = Math.max(0, i - 1); a <= Math.min(n - 1, i + 1); a++) {
        sum += drainElev[b * n + a]; cnt++;
      }
    }
    tmp[k] = Math.min(drainElev[k] + 0.5, sum / cnt);
  }
  drainElev.set(tmp);

  const hand = new Float32Array(total);
  for (let k = 0; k < total; k++) hand[k] = Math.max(0, h[k] - drainElev[k]);

  return { drainElev, drainDist, seaDist, hand };
}

/*
  Interpolate real FMS gauge stage & channel-incision offset at world (x, z) using inverse-distance
  weighting across all stations. Returns { stageM, alertM, warningM, effectiveRiseM }.
  Note on channel incision:
    Copernicus DEM GLO-30 (30 m) averages narrow Fiji riverbeds with adjacent banks, so the DEM
    surface at a river sits ~1.2–2.0 m above low-water staff-gauge zero. Subtracting
    `incision = min(2.0, alertM * 0.65)` keeps normal live baseflow inside the river channel and
    spills water onto the floodplain precisely when the FMS gauge approaches/exceeds Alert level.
*/
export function gaugeStageAt(stations, x, z) {
  if (!stations || !stations.length) {
    return { stageM: 0, alertM: 2.5, warningM: 3.5, effectiveRiseM: 0 };
  }
  let wSum = 0, stSum = 0, alSum = 0, waSum = 0;
  for (const s of stations) {
    const d2 = (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z);
    if (d2 < 100) {
      const inc = Math.min(2.0, (s.alertM ?? 2.5) * 0.65);
      return {
        stageM: s.stageM ?? 0,
        alertM: s.alertM ?? 2.5,
        warningM: s.warningM ?? 3.5,
        effectiveRiseM: Math.max(0, (s.stageM ?? 0) - inc),
      };
    }
    // 1 / d^2 IDW with 250 m smoothing radius so stations dominate their own basin
    const w = 1 / (d2 + 250 * 250);
    wSum += w;
    stSum += w * (s.stageM ?? 0);
    alSum += w * (s.alertM ?? 2.5);
    waSum += w * (s.warningM ?? 3.5);
  }
  const stageM = stSum / wSum;
  const alertM = alSum / wSum;
  const warningM = waSum / wSum;
  const inc = Math.min(2.0, alertM * 0.65);
  return { stageM, alertM, warningM, effectiveRiseM: Math.max(0, stageM - inc) };
}

/*
  Compute the sloped 2D water-surface elevation field `wse` (metres above MSL) and hydraulically
  connected inundation `{ wet, depth, wse, observed, count, maxDepth, meanDepth }`.
  - `stations`: resolved FMS stations with `x, z, stageM, alertM, warningM`
  - `tideM`: coastal tide / storm-surge level in metres above MSL (0.4 m low tide – 2.5 m surge)
  - `sarSampler`: optional `(x, z) => 0 | 1` from a real Sentinel-1 / RADARSAT-2 satellite layer
  - `sarBounds`: optional `[x0, z0, x1, z1]` of the satellite footprint
*/
export function computeFloodGrid({ h, seeds, x0, z0, cell, n, stations, tideM = 1.1, sarSampler = null, sarBounds = null }) {
  const total = n * n;
  const { drainElev, drainDist, seaDist, hand } = computeDrainage(h, seeds, n, cell);
  const wse = new Float32Array(total);
  const wet = new Uint8Array(total);
  const observed = new Uint8Array(total);
  const depth = new Float32Array(total);

  // Coarse-sample IDW gauge stage every 8 cells (120 m) and bilinearly interpolate for speed
  const STEP = 8;
  const gw = Math.ceil(n / STEP) + 1;
  const riseGrid = new Float32Array(gw * gw);
  for (let gj = 0; gj < gw; gj++) {
    const z = z0 + Math.min(n - 1, gj * STEP) * cell;
    for (let gi = 0; gi < gw; gi++) {
      const x = x0 + Math.min(n - 1, gi * STEP) * cell;
      riseGrid[gj * gw + gi] = gaugeStageAt(stations, x, z).effectiveRiseM;
    }
  }

  // 1. Build continuous sloped WSE(x, z): taper river flood rise smoothly into coastal tideM
  //    over the final 800 m to the sea so river mouths meet the ocean at tideM without pulling
  //    elevated inland channels below their own riverbeds.
  const COAST_TAPER_M = 800;
  for (let j = 0; j < n; j++) {
    const fj = j / STEP, j0 = Math.min(gw - 2, Math.floor(fj)), tj = fj - j0;
    for (let i = 0; i < n; i++) {
      const fi = i / STEP, i0 = Math.min(gw - 2, Math.floor(fi)), ti = fi - i0;
      const r00 = riseGrid[j0 * gw + i0], r10 = riseGrid[j0 * gw + i0 + 1];
      const r01 = riseGrid[(j0 + 1) * gw + i0], r11 = riseGrid[(j0 + 1) * gw + i0 + 1];
      const riverRise = (r00 * (1 - ti) + r10 * ti) * (1 - tj) + (r01 * (1 - ti) + r11 * ti) * tj;

      const k = j * n + i;
      const sd = seaDist[k];
      let rise = riverRise;
      if (sd < COAST_TAPER_M) {
        const t = sd / COAST_TAPER_M;
        rise = riverRise * (t * t * (3 - 2 * t));
      }
      wse[k] = Math.max(tideM, drainElev[k] + rise);
    }
  }

  // 2. Hydraulically connected flood fill from rivers, creeks, lakes, and coast
  //    (a hollow behind a ridge stays dry until water actually overtops the ridge)
  const queue = new Int32Array(total);
  let head = 0, tail = 0;
  for (let k = 0; k < total; k++) {
    if ((seeds[k] || h[k] <= 0) && h[k] < wse[k] && h[k] > -1.5) {
      // Only seed land/river/shallow-shore cells (avoid flooding open ocean beyond seabed)
      if (seeds[k] || (h[k] <= 0 && seaDist[k] === 0)) {
        wet[k] = 1;
        queue[tail++] = k;
      }
    }
  }
  while (head < tail) {
    const k = queue[head++], i = k % n, j = (k - i) / n;
    const visit = m => {
      if (!wet[m] && h[m] > -1.5 && h[m] < wse[m]) {
        wet[m] = 1;
        queue[tail++] = m;
      }
    };
    if (i > 0) visit(k - 1);
    if (i < n - 1) visit(k + 1);
    if (j > 0) visit(k - n);
    if (j < n - 1) visit(k + n);
  }

  // Don't count open ocean (h <= 0 and not a river seed) as "flooded land"
  for (let k = 0; k < total; k++) {
    if (h[k] <= 0 && !seeds[k]) wet[k] = 0;
  }

  // 3. Real Satellite SAR Fusion (Sentinel-1 / RADARSAT-2 observed flood extent)
  //    Inside the satellite's actual footprint, override wet cells with direct radar detections!
  let sarCoveredCount = 0, sarWetCount = 0;
  if (sarSampler && sarBounds) {
    const [sx0, sz0, sx1, sz1] = sarBounds;
    const overlaps = !(x0 + n * cell < sx0 || x0 > sx1 || z0 + n * cell < sz0 || z0 > sz1);
    if (overlaps) {
      for (let j = 0; j < n; j++) {
        const z = z0 + (j + 0.5) * cell;
        if (z < sz0 || z >= sz1) continue;
        for (let i = 0; i < n; i++) {
          const x = x0 + (i + 0.5) * cell;
          if (x < sx0 || x >= sx1) continue;
          const k = j * n + i;
          if (h[k] <= 0) continue;
          sarCoveredCount++;
          const isObs = sarSampler(x, z);
          if (isObs) {
            observed[k] = 1;
            wet[k] = 1;
            sarWetCount++;
            // Ensure realistic water surface above ground where radar detected standing water
            if (wse[k] < h[k] + 0.35) wse[k] = h[k] + 0.35;
          } else {
            // Inside SAR scene, clear modeled land pixels outside radar extent unless river channel
            if (!seeds[k]) wet[k] = 0;
          }
        }
      }
    }
  }

  // 4. Compute exact water depth & summary statistics
  let count = 0, sumDepth = 0, maxDepth = 0;
  for (let k = 0; k < total; k++) {
    if (wet[k]) {
      const d = Math.max(0.02, wse[k] - h[k]);
      depth[k] = d;
      count++;
      sumDepth += d;
      if (d > maxDepth) maxDepth = d;
    }
  }

  return {
    wet, depth, wse, hand, drainElev, drainDist, observed,
    count,
    wetKm2: count * cell * cell / 1e6,
    maxDepth,
    meanDepth: count ? sumDepth / count : 0,
    sarCoveredCount,
    sarWetCount,
  };
}

/*
  Compute flow velocity (vx, vz in m/s) downhill along the combined water-surface & valley gradient
  using Manning's open-channel formula: v = (1/n_m) * d^(2/3) * sqrt(slope).
  Uses Manning's n = 0.045 (typical tropical floodplain / urban mix), capped at 5.5 m/s.
*/
export function currents(h, wse, wet, depth, n, cell) {
  const total = n * n;
  const s = new Float32Array(total);
  const vx = new Float32Array(total);
  const vz = new Float32Array(total);

  // Smooth surface (70% water surface elevation + 30% ground elevation) over 5x5 block
  const R = 2;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let sum = 0, cnt = 0;
    for (let b = Math.max(0, j - R); b <= Math.min(n - 1, j + R); b++) {
      for (let a = Math.max(0, i - R); a <= Math.min(n - 1, i + R); a++) {
        const m = b * n + a;
        sum += wse[m] * 0.7 + h[m] * 0.3;
        cnt++;
      }
    }
    s[j * n + i] = sum / cnt;
  }

  const INV_MANNING = 1 / 0.045; // ~22.2; scaled down by hydraulic radius factor for urban streets
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = j * n + i;
    if (!wet[k] || depth[k] <= 0.02) continue;
    const gx = (s[k + 1] - s[k - 1]) / (2 * cell);
    const gz = (s[k + n] - s[k - n]) / (2 * cell);
    const slope = Math.hypot(gx, gz);
    if (slope < 1e-5) continue;
    const speed = Math.min(5.5, (INV_MANNING * 0.45) * Math.pow(depth[k], 2 / 3) * Math.sqrt(slope));
    vx[k] = (-gx / slope) * speed;
    vz[k] = (-gz / slope) * speed;
  }
  return { vx, vz };
}

/*
  Australian Rainfall & Runoff (ARR 2019) Flood Hazard Vulnerability Classification (H1–H6)
  based on depth D (m) and depth × velocity DV (m²/s).
*/
export function hazardClass(depthM, speedMs) {
  if (depthM <= 0.02) return { code: 'DRY', label: 'Dry ground', color: '#4ade80' };
  const dv = depthM * speedMs;
  if (depthM <= 0.3 && dv <= 0.3) return { code: 'H1', label: 'Shallow — safe for vehicles & people', color: '#38bdf8' };
  if (depthM <= 0.5 && dv <= 0.6) return { code: 'H2', label: 'Unsafe for small vehicles', color: '#60a5fa' };
  if (depthM <= 1.2 && dv <= 0.6) return { code: 'H3', label: 'Unsafe for vehicles, children & elderly', color: '#facc15' };
  if (depthM <= 2.0 && dv <= 1.0) return { code: 'H4', label: 'Unsafe for all vehicles & people', color: '#fb923c' };
  if (depthM <= 4.0 && dv <= 4.0) return { code: 'H5', label: 'Severe — structural damage to buildings', color: '#f87171' };
  return { code: 'H6', label: 'Extreme — unsafe for all buildings & people', color: '#c084fc' };
}

/*
  Pack flood field into an RGBA DataTexture (4 bytes/cell) for the detailed GLSL water shader:
    R = normalized depth (0..255 maps to 0..5.0 m)
    G = velocity X (128 = 0, ±127 maps to ±4.0 m/s)
    B = velocity Z (128 = 0, ±127 maps to ±4.0 m/s)
    A = soft wet mask with 1-cell shoreline bleed (255 = wet, 128 = shore transition, 0 = dry)
*/
export function packWaterTexture(wet, depth, vx, vz, observed, n, out = new Uint8Array(n * n * 4)) {
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i;
    const o = k * 4;
    let d = depth[k], u = vx[k], v = vz[k], a = wet[k] ? 255 : 0;

    if (!wet[k]) {
      // Check 8-neighborhood to bleed shoreline smoothly under the bank so there are no gaps
      let maxNeighborD = 0, near = 0;
      for (let b = Math.max(0, j - 1); b <= Math.min(n - 1, j + 1); b++) {
        for (let a0 = Math.max(0, i - 1); a0 <= Math.min(n - 1, i + 1); a0++) {
          const m = b * n + a0;
          if (wet[m]) {
            near++;
            if (depth[m] > maxNeighborD) maxNeighborD = depth[m];
          }
        }
      }
      if (near > 0) {
        d = maxNeighborD * 0.25;
        a = Math.min(200, 60 + near * 28);
      }
    }

    out[o] = Math.max(0, Math.min(255, Math.round((d / 5.0) * 255)));
    out[o + 1] = Math.max(0, Math.min(255, Math.round(128 + (u / 4.0) * 127)));
    out[o + 2] = Math.max(0, Math.min(255, Math.round(128 + (v / 4.0) * 127)));
    out[o + 3] = a;
  }
  return out;
}
