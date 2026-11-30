// Adapted from the supplied TappooCity Suva architectural reference; approximate heights.
// Absolute local X/Z coordinates, with every surface constrained to cleared polygons (inset >= 0).
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';

export const ROOF_HEIGHT = 21.55;
export const SAIL_HEIGHT = 29.8;
const PARAPET_HEIGHT = 0.9;
const GROUND_HEIGHT = 4.3;
const FLOOR_HEIGHT = 3.45;

/**
 * Generates a lightweight procedural Alucobond cladding panel texture
 * with staggered horizontal rectangular seams. Safe in non-DOM environments.
 */
function makeAlucobondTexture() {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const cols = 4;
  const rows = 12;
  const panelW = size / cols;
  const panelH = size / rows;
  const seam = 2;

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#606f80';
  ctx.fillRect(0, 0, size, size);

  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    const stagger = r % 2 === 1 ? panelW * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * panelW + stagger;
      const y = r * panelH;
      const shade = 220 + Math.floor(rand() * 16);
      ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${Math.min(255, shade + 9)})`;
      ctx.fillRect(x + seam * 0.5, y + seam * 0.5, panelW - seam, panelH - seam);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const alucobondTex = makeAlucobondTexture();

const palette = {
  silver: '#d9e0e6',
  glass:  '#165e6b',
  frame:  '#83919f',
  blue:   '#1668d4',
  roof:   '#596570',
  canopy: '#2a333e',
  arcade: '#18202c',
  base:   '#b9bfc6',
  white:  '#f1f5f9',
};

const materials = Object.fromEntries(
  Object.entries(palette).map(([k, color]) => [
    k,
    new THREE.MeshStandardMaterial({
      color,
      side: THREE.DoubleSide,
      roughness: k === 'glass' ? 0.22 : k === 'silver' ? 0.40 : k === 'arcade' ? 0.80 : 0.56,
      metalness: k === 'glass' ? 0.18 : k === 'silver' ? 0.38 : 0.22,
      ...(k === 'silver' && alucobondTex
        ? { map: alucobondTex, bumpMap: alucobondTex, bumpScale: 0.03 }
        : {}),
    }),
  ])
);

/**
 * Builds the procedural 3D TappooCity Suva landmark constrained to its cleared footprint polygons.
 * - Southwest (creek) facade: 6-story recessed teal-green glass atrium flanked by curved sails
 *   and twin triangular white entrance canopy trusses.
 * - Northeast (street) facade: Solid 5-tier stepped silver Alucobond sail wall (no upper glass),
 *   recessed dark ground-floor arcade, lower-end canopy truss, and mid-height TAPPOOCITY signage.
 * - Side facades: Recessed glass bays, tall vertical architectural fin blades, horizontal
 *   sun-shading louvers (brise-soleil), and the vertical cobalt-blue accent strip.
 */
export function buildTappooCity(b) {
  const g = new THREE.Group();
  g.name = 'tappoo-city';

  const y = b.y ?? 0;
  const bottom = b.y0 ?? y;
  const posBuf = {};
  const uvBuf = {};

  // World-space UV projection so Alucobond seams tile cleanly across every panel
  const uvOf = p => [(p[0] + p[2]) * 0.18, (p[1] - y) * 0.18];

  const triangle = (mat, a, c, d, ua = uvOf(a), uc = uvOf(c), ud = uvOf(d)) => {
    (posBuf[mat] ??= []).push(...a, ...c, ...d);
    (uvBuf[mat] ??= []).push(...ua, ...uc, ...ud);
  };

  const quad = (mat, a, c, d, e) => {
    triangle(mat, a, c, d);
    triangle(mat, a, d, e);
  };

  const area = P =>
    P.reduce((s, p, i) => {
      const q = P[(i + 1) % P.length];
      return s + p.x * q.z - q.x * p.z;
    }, 0) / 2;

  // Remove internal partition edges by splitting at all collinear endpoints.
  const parts = b.parts ?? [b.P];
  const all = parts.flat();
  const edges = new Map();
  const key = p => Math.round(p.x * 1e5) + ',' + Math.round(p.z * 1e5);

  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;

  for (const raw of parts) {
    const P = area(raw) < 0 ? raw.slice().reverse() : raw;
    for (const p of P) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }

    const tri = THREE.ShapeUtils.triangulateShape(
      P.map(p => new THREE.Vector2(p.x, p.z)),
      []
    );
    for (const t of tri) {
      triangle('roof', ...t.map(i => [P[i].x, y + ROOF_HEIGHT, P[i].z]));
    }

    for (let i = 0; i < P.length; i++) {
      const a = P[i];
      const c = P[(i + 1) % P.length];
      const dx = c.x - a.x;
      const dz = c.z - a.z;
      const L2 = dx * dx + dz * dz;
      if (L2 < 1e-12) continue;

      const ts = [0, 1];
      for (const p of all) {
        const t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2;
        if (
          t > 1e-6 &&
          t < 1 - 1e-6 &&
          Math.abs(dx * (p.z - a.z) - dz * (p.x - a.x)) / Math.sqrt(L2) < 1e-5
        ) {
          ts.push(t);
        }
      }
      ts.sort((u, v) => u - v);

      for (let j = 1; j < ts.length; j++) {
        if (ts[j] - ts[j - 1] < 1e-6) continue;
        const at = t => ({ x: a.x + dx * t, z: a.z + dz * t });
        const p = at(ts[j - 1]);
        const q = at(ts[j]);
        const k = [key(p), key(q)].sort().join('|');
        if (edges.has(k)) edges.delete(k);
        else edges.set(k, [p, q]);
      }
    }
  }

  // Creek atrium faces southwest; 5-tier stepped solid sail wall faces northeast.
  const westSouth = { x: -0.55, z: 0.83 };
  let streetSignEdge = null;
  let creekSignEdge = null;

  for (const [a, c] of edges.values()) {
    const dx = c.x - a.x;
    const dz = c.z - a.z;
    const L = Math.hypot(dx, dz);
    if (L < 0.05) continue;

    // Outward unit normal in X/Z plane
    const nx = dz / L;
    const nz = -dx / L;
    const creekDot = nx * westSouth.x + nz * westSouth.z;
    const isCreek = creekDot > 0.35;
    const isStreetSail = creekDot < -0.35;

    // Positive inset pushes geometry inward into the cleared polygon (zero outward projection).
    const pt = (u, h, inset = 0) => [a.x + dx * u - nx * inset, y + h, a.z + dz * u - nz * inset];
    const strip = (m, u, v, lo, hi, inset = 0) =>
      quad(m, pt(u, lo, inset), pt(v, lo, inset), pt(v, hi, inset), pt(u, hi, inset));
    const ledge = (m, u, v, h, inFront, inBack) =>
      quad(m, pt(u, h, inFront), pt(v, h, inFront), pt(v, h, inBack), pt(u, h, inBack));
    const fin = (m, u, lo, hi, inFront, inBack, halfW) => {
      const u0 = Math.max(0, u - halfW);
      const u1 = Math.min(1, u + halfW);
      strip(m, u0, u1, lo, hi, inFront);
      quad(m, pt(u0, lo, inBack), pt(u0, lo, inFront), pt(u0, hi, inFront), pt(u0, hi, inBack));
      quad(m, pt(u1, lo, inFront), pt(u1, lo, inBack), pt(u1, hi, inBack), pt(u1, hi, inFront));
    };

    // Foundation plinth
    strip('base', 0, 1, bottom - y, 0, 0.04);

    // Perimeter roof parapet
    strip('roof', 0, 1, ROOF_HEIGHT, ROOF_HEIGHT + PARAPET_HEIGHT, 0.35);
    strip('roof', 0, 1, ROOF_HEIGHT, ROOF_HEIGHT + PARAPET_HEIGHT, 0.60);
    ledge('silver', 0, 1, ROOF_HEIGHT + PARAPET_HEIGHT, 0.35, 0.60);

    // =========================================================================
    // A. STREET-SIDE FACADE (NORTHEAST): 5-TIER STEPPED SOLID SILVER SAIL WALL
    //    Matches reference photo: NO upper glass window, overlapping stepped sails,
    //    recessed dark ground arcade, continuous canopy, lower-end white truss.
    // =========================================================================
    if (isStreetSail) {
      // Recessed dark ground-floor retail arcade + pillars + continuous canopy
      strip('arcade', 0, 1, 0, GROUND_HEIGHT - 0.3, 0.90);
      const pillarCount = Math.max(1, Math.floor(L / 6.5));
      for (let p = 1; p < pillarCount; p++) {
        fin('canopy', p / pillarCount, 0, GROUND_HEIGHT - 0.3, 0.22, 0.55, 0.20 / L);
      }
      ledge('canopy', 0, 1, GROUND_HEIGHT - 0.3, 0.02, 0.90); // canopy soffit
      strip('silver', 0, 1, GROUND_HEIGHT - 0.3, GROUND_HEIGHT, 0.02); // canopy fascia

      // Solid backing wall behind the stepped sails so oblique angles never show gaps
      strip('frame', 0, 1, GROUND_HEIGHT, ROOF_HEIGHT, 0.55);

      if (L > 2) {
        const count = L > 14 ? 5 : Math.max(1, Math.round(L / 6));
        for (let j = 0; j < count; j++) {
          // Slight overlap between consecutive tiers, stepping upward toward the tallest corner
          const u = Math.max(0, j / count - (j > 0 ? 0.03 : 0));
          const v = Math.min(1, (j + 1) / count);
          const frac = (j + 1) / count;
          const hLeft = 20.6 + 7.2 * (j / count);
          const hRight = 21.8 + (SAIL_HEIGHT - 21.8) * frac;
          // Tallest tier sits closest to outer plane (0.06m inset), lower tiers step back neatly
          const sailInset = 0.06 + (count - 1 - j) * 0.07;

          const topY = t => hLeft + (hRight - hLeft) * t + 0.28 * Math.sin(Math.PI * t);
          const segs = 10;
          for (let k = 0; k < segs; k++) {
            const t = k / segs;
            const s = (k + 1) / segs;
            const ut = u + (v - u) * t;
            const us = u + (v - u) * s;
            // Subtle vertical sail curvature kept strictly within [sailInset, sailInset + 0.14]
            quad(
              'silver',
              pt(ut, GROUND_HEIGHT, sailInset + 0.08),
              pt(us, GROUND_HEIGHT, sailInset + 0.08),
              pt(us, topY(s), sailInset),
              pt(ut, topY(t), sailInset)
            );
          }

          // Crisp 3D vertical shadow return on the stepped edge of each sail
          quad(
            'frame',
            pt(u, GROUND_HEIGHT, sailInset + 0.08),
            pt(u, GROUND_HEIGHT, 0.55),
            pt(u, topY(0), 0.55),
            pt(u, topY(0), sailInset)
          );
          quad(
            'frame',
            pt(v, GROUND_HEIGHT, sailInset + 0.08),
            pt(v, GROUND_HEIGHT, 0.55),
            pt(v, topY(1), 0.55),
            pt(v, topY(1), sailInset)
          );
        }

        // Small square blue corner logo badge above the canopy on the tallest sail
        if (L > 8) {
          const badgeW = Math.min(0.06, 1.1 / L);
          strip('blue', 0.94 - badgeW, 0.94, GROUND_HEIGHT + 0.45, GROUND_HEIGHT + 1.55, 0.04);
        }

        // Lower-end white triangular entrance canopy truss (seen on far left of reference photo)
        if (L > 10) {
          const uTruss = 0.14;
          const halfSpan = Math.min(0.09, 2.2 / L);
          triangle(
            'white',
            pt(uTruss - halfSpan, GROUND_HEIGHT, 0.03),
            pt(uTruss + halfSpan, GROUND_HEIGHT, 0.03),
            pt(uTruss, GROUND_HEIGHT + 1.9, 0.03)
          );
        }

        if (!streetSignEdge || L > streetSignEdge.L) {
          streetSignEdge = { a, c, L, nx, nz };
        }
      }

    // =========================================================================
    // B. CREEK-SIDE FACADE (SOUTHWEST): 6-STORY RECESSED GLASS ATRIUM + FLANKING SAILS
    //    Only main facade with the central 6-story glass atrium & twin canopy trusses.
    // =========================================================================
    } else if (isCreek) {
      const hasFlankingSails = L > 12;
      const uAtrium0 = hasFlankingSails ? 0.24 : 0.0;
      const uAtrium1 = hasFlankingSails ? 0.76 : 1.0;

      // Ground-floor recessed storefronts + overhanging creekside marquee
      strip('arcade', 0, 1, 0, GROUND_HEIGHT - 0.3, 0.85);
      const groundBays = Math.max(1, Math.ceil(L / 3.0));
      for (let j = 0; j < groundBays; j++) {
        const u = j / groundBays;
        const v = (j + 1) / groundBays;
        const trim = Math.min((v - u) * 0.12, 0.10 / L);
        strip('glass', u + trim, v - trim, 0.35, GROUND_HEIGHT - 0.45, 0.82);
      }
      ledge('canopy', 0, 1, GROUND_HEIGHT - 0.3, 0.0, 0.85);
      strip('silver', 0, 1, GROUND_HEIGHT - 0.3, GROUND_HEIGHT, 0.0);

      // 6-story recessed teal-green glass atrium with mullions & floor transoms
      const atriumSpan = uAtrium1 - uAtrium0;
      const atriumBays = Math.max(2, Math.ceil((L * atriumSpan) / 2.4));
      for (let floor = 1; floor < 6; floor++) {
        const lo = GROUND_HEIGHT + (floor - 1) * FLOOR_HEIGHT;
        const hi = GROUND_HEIGHT + floor * FLOOR_HEIGHT;
        strip('frame', uAtrium0, uAtrium1, lo, lo + 0.28, 0.32);
        for (let j = 0; j < atriumBays; j++) {
          const u = uAtrium0 + (j / atriumBays) * atriumSpan;
          const v = uAtrium0 + ((j + 1) / atriumBays) * atriumSpan;
          const trim = Math.min((v - u) * 0.14, 0.09 / L);
          strip('glass', u + trim, v - trim, lo + 0.28, hi - 0.18, 0.46);
          strip('frame', u, u + trim, lo + 0.28, hi - 0.18, 0.32);
          strip('frame', v - trim, v, lo + 0.28, hi - 0.18, 0.32);
        }
        strip('silver', uAtrium0, uAtrium1, hi - 0.18, hi, 0.32);
      }

      // Flanking curved silver Alucobond sail walls on left & right of the creek atrium
      if (hasFlankingSails) {
        const flanks = [
          { u0: 0.0, u1: uAtrium0, h0: 28.4, h1: 24.4 },
          { u0: uAtrium1, u1: 1.0, h0: 28.6, h1: 24.2 },
        ];
        for (const fl of flanks) {
          const segs = 8;
          const topY = t => fl.h0 + (fl.h1 - fl.h0) * t + 0.65 * Math.sin(Math.PI * t);
          for (let k = 0; k < segs; k++) {
            const t = k / segs;
            const s = (k + 1) / segs;
            const ut = fl.u0 + (fl.u1 - fl.u0) * t;
            const us = fl.u0 + (fl.u1 - fl.u0) * s;
            quad(
              'silver',
              pt(ut, GROUND_HEIGHT, 0.06),
              pt(us, GROUND_HEIGHT, 0.06),
              pt(us, topY(s), 0.06),
              pt(ut, topY(t), 0.06)
            );
          }
          // Vertical return walls connecting flank sails back to the recessed atrium plane
          quad('frame', pt(fl.u0, GROUND_HEIGHT, 0.06), pt(fl.u0, GROUND_HEIGHT, 0.46), pt(fl.u0, topY(0), 0.46), pt(fl.u0, topY(0), 0.06));
          quad('frame', pt(fl.u1, GROUND_HEIGHT, 0.06), pt(fl.u1, GROUND_HEIGHT, 0.46), pt(fl.u1, topY(1), 0.46), pt(fl.u1, topY(1), 0.06));
        }
      }

      // Twin triangular white steel entrance canopy trusses over the creek atrium
      if (L > 8) {
        const halfSpan = Math.min(0.085, 2.4 / L);
        for (const u of [uAtrium0 + atriumSpan * 0.32, uAtrium0 + atriumSpan * 0.68]) {
          triangle(
            'white',
            pt(u - halfSpan, GROUND_HEIGHT, 0.04),
            pt(u + halfSpan, GROUND_HEIGHT, 0.04),
            pt(u, GROUND_HEIGHT + 2.6, 0.04)
          );
        }
      }

      if (!creekSignEdge || L > creekSignEdge.L) {
        creekSignEdge = { a, c, L, nx, nz };
      }

    // =========================================================================
    // C. SIDE FACADES: RECESSED GLASS BAYS, VERTICAL FINS, LOUVERS & COBALT STRIP
    // =========================================================================
    } else {
      const bays = Math.max(1, Math.ceil(L / 2.8));

      // Recessed ground floor + canopy
      strip('arcade', 0, 1, 0, GROUND_HEIGHT - 0.3, 0.85);
      for (let j = 0; j < bays; j++) {
        const u = j / bays;
        const v = (j + 1) / bays;
        const trim = Math.min((v - u) * 0.12, 0.10 / L);
        strip('glass', u + trim, v - trim, 0.35, GROUND_HEIGHT - 0.45, 0.82);
      }
      ledge('canopy', 0, 1, GROUND_HEIGHT - 0.3, 0.02, 0.85);
      strip('silver', 0, 1, GROUND_HEIGHT - 0.3, GROUND_HEIGHT, 0.02);

      // Upper floors: recessed glass + mullions + horizontal sun-shading louvers (brise-soleil)
      for (let floor = 1; floor < 6; floor++) {
        const lo = GROUND_HEIGHT + (floor - 1) * FLOOR_HEIGHT;
        const hi = GROUND_HEIGHT + floor * FLOOR_HEIGHT;
        strip('frame', 0, 1, lo, lo + 0.32, 0.44);
        for (let j = 0; j < bays; j++) {
          const u = j / bays;
          const v = (j + 1) / bays;
          const trim = Math.min((v - u) * 0.15, 0.10 / L);
          strip('glass', u + trim, v - trim, lo + 0.32, hi - 0.22, 0.56);
          strip('frame', u, u + trim, lo + 0.32, hi - 0.22, 0.46);
          strip('frame', v - trim, v, lo + 0.32, hi - 0.22, 0.46);
        }
        strip('silver', 0, 1, hi - 0.22, hi, 0.44);

        // Horizontal brise-soleil sun-shading visor projecting inward from outer fin plane
        ledge('silver', 0.02, 0.98, hi - 0.12, 0.08, 0.52);
      }

      // Signature vertical cobalt-blue accent cladding strip
      if (L > 5) {
        strip('blue', 0.46, 0.56, GROUND_HEIGHT, ROOF_HEIGHT, 0.36);
      }

      // Vertical projecting curved architectural fin blades (flush at inset=0 to 0.56)
      if (L > 3) {
        const finCount = Math.max(2, Math.min(5, Math.round(L / 4.2)));
        for (let j = 0; j < finCount; j++) {
          const u = (j + 0.5) / finCount;
          const finH = 25.0 + 2.8 * (1 - j / Math.max(1, finCount - 1));
          fin('white', u, 0, finH, 0.0, 0.56, 0.20 / L);
        }
      }
    }
  }

  // Recessed rooftop mechanical penthouse / elevator core
  const spanX = maxX - minX;
  const spanZ = maxZ - minZ;
  if (spanX > 12 && spanZ > 12) {
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const hw = Math.min(spanX * 0.22, 6.0);
    const hd = Math.min(spanZ * 0.22, 4.5);
    const y0 = y + ROOF_HEIGHT;
    const y1 = y0 + 2.8;
    const c0 = [cx - hw, y0, cz - hd];
    const c1 = [cx + hw, y0, cz - hd];
    const c2 = [cx + hw, y0, cz + hd];
    const c3 = [cx - hw, y0, cz + hd];
    const t0 = [cx - hw, y1, cz - hd];
    const t1 = [cx + hw, y1, cz - hd];
    const t2 = [cx + hw, y1, cz + hd];
    const t3 = [cx - hw, y1, cz + hd];
    quad('frame', c0, c1, t1, t0);
    quad('frame', c1, c2, t2, t1);
    quad('frame', c2, c3, t3, t2);
    quad('frame', c3, c0, t0, t3);
    quad('roof', t0, t1, t2, t3);
  }

  // Assemble batched BufferGeometries per material
  for (const [m, pos] of Object.entries(posBuf)) {
    if (!pos.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvBuf[m], 2));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, materials[m]);
    mesh.name = 'tappoo-' + m;
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }

  // Primary TAPPOOCITY signage mounted mid-height on the tallest street-side sail
  // Inset 0.01m inside the cleared footprint (5cm proud of the 0.06m sail face -> zero z-fighting)
  const primarySign = streetSignEdge ?? creekSignEdge;
  if (primarySign) {
    const { a, c, L, nx, nz } = primarySign;
    const u = 0.78; // centered on the tallest stepped sail tier
    const sx = a.x + (c.x - a.x) * u - nx * 0.01;
    const sz = a.z + (c.z - a.z) * u - nz * 0.01;
    const sign = signBoard(
      g,
      'TAPPOOCITY',
      Math.min(L * 0.34, 8.8),
      1.65,
      sx,
      y + 11.8,
      sz,
      Math.atan2(nx, nz),
      '#e1e8ee',
      '#1372c4'
    );
    sign.name = 'TAPPOOCITY signage';
  }

  return g;
}
