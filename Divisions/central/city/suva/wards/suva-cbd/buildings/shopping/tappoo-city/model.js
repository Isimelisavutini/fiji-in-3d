// Adapted from the supplied TappooCity architectural reference; approximate heights.
// Absolute local X/Z coordinates, with every surface constrained to cleared polygons.
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';

export const ROOF_HEIGHT = 21.55, SAIL_HEIGHT = 29.8;
const PARAPET_HEIGHT = 0.9;

function makePanelTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dde3e9';
  ctx.fillRect(0, 0, 128, 128);
  // Subtle ACP cladding panel seams (maps to ~2.5 m x 2.5 m tiles in world space)
  ctx.strokeStyle = 'rgba(70, 82, 95, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  ctx.beginPath();
  ctx.moveTo(0, 64); ctx.lineTo(128, 64);
  ctx.moveTo(64, 0); ctx.lineTo(64, 128);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const silverTex = makePanelTexture();

const palette = {
  silver: '#d9e0e6',
  glass:  '#165e6b',
  frame:  '#83919f',
  blue:   '#1372c4',
  roof:   '#596570',
  canopy: '#2d3640',
  base:   '#b9bfc6',
  white:  '#f1f5f9',
};

const materials = Object.fromEntries(
  Object.entries(palette).map(([k, color]) => [
    k,
    new THREE.MeshStandardMaterial({
      color,
      side: THREE.DoubleSide,
      roughness: k === 'glass' ? 0.22 : k === 'silver' ? 0.42 : 0.58,
      metalness: k === 'glass' ? 0.18 : k === 'silver' ? 0.35 : 0.22,
      ...(k === 'silver' && silverTex ? { map: silverTex, bumpMap: silverTex, bumpScale: 0.03 } : {}),
    }),
  ])
);

export function buildTappooCity(b) {
  const g = new THREE.Group();
  g.name = 'tappoo-city';
  const y = b.y ?? 0, bottom = b.y0 ?? y;
  const posBuf = {}, uvBuf = {};

  const uvOf = p => [(p[0] + p[2]) * 0.35, (p[1] - y) * 0.35];
  const triangle = (mat, a, c, d, ua = uvOf(a), uc = uvOf(c), ud = uvOf(d)) => {
    (posBuf[mat] ??= []).push(...a, ...c, ...d);
    (uvBuf[mat] ??= []).push(...ua, ...uc, ...ud);
  };
  const quad = (mat, a, c, d, e) => {
    triangle(mat, a, c, d);
    triangle(mat, a, d, e);
  };

  const area = P => P.reduce((s, p, i) => {
    const q = P[(i + 1) % P.length];
    return s + p.x * q.z - q.x * p.z;
  }, 0) / 2;

  // Remove internal partition edges by splitting at all collinear endpoints.
  const parts = b.parts ?? [b.P], all = parts.flat(), edges = new Map();
  const key = p => Math.round(p.x * 1e5) + ',' + Math.round(p.z * 1e5);

  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const raw of parts) {
    const P = area(raw) < 0 ? raw.slice().reverse() : raw;
    for (const p of P) {
      if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
    }
    const tri = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p.x, p.z)), []);
    for (const t of tri) {
      triangle('roof', ...t.map(i => [P[i].x, y + ROOF_HEIGHT, P[i].z]));
    }
    for (let i = 0; i < P.length; i++) {
      const a = P[i], c = P[(i + 1) % P.length], dx = c.x - a.x, dz = c.z - a.z, L2 = dx * dx + dz * dz;
      if (L2 < 1e-12) continue;
      const ts = [0, 1];
      for (const p of all) {
        const t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2;
        if (t > 1e-6 && t < 1 - 1e-6 && Math.abs(dx * (p.z - a.z) - dz * (p.x - a.x)) / Math.sqrt(L2) < 1e-5) {
          ts.push(t);
        }
      }
      ts.sort((u, v) => u - v);
      for (let j = 1; j < ts.length; j++) {
        if (ts[j] - ts[j - 1] < 1e-6) continue;
        const at = t => ({ x: a.x + dx * t, z: a.z + dz * t });
        const p = at(ts[j - 1]), q = at(ts[j]);
        const k = [key(p), key(q)].sort().join('|');
        if (edges.has(k)) edges.delete(k); else edges.set(k, [p, q]);
      }
    }
  }

  // Creek side faces southwest; street sail wall faces northeast.
  const westSouth = { x: -0.55, z: 0.83 };
  let signEdge = null;

  for (const [a, c] of edges.values()) {
    const dx = c.x - a.x, dz = c.z - a.z, L = Math.hypot(dx, dz);
    if (L < 0.05) continue;
    const nx = dz / L, nz = -dx / L;
    const creek = nx * westSouth.x + nz * westSouth.z > 0.35;

    // Positive inset pushes geometry inward into the footprint (zero outward projection).
    const pt = (u, h, inset = 0) => [a.x + dx * u - nx * inset, y + h, a.z + dz * u - nz * inset];
    const strip = (m, u, v, lo, hi, inset = 0) =>
      quad(m, pt(u, lo, inset), pt(v, lo, inset), pt(v, hi, inset), pt(u, hi, inset));
    const ledge = (m, u, v, h, inFront, inBack) =>
      quad(m, pt(u, h, inFront), pt(v, h, inFront), pt(v, h, inBack), pt(u, h, inBack));
    const fin = (m, u, lo, hi, inFront, inBack, halfW) => {
      const u0 = Math.max(0, u - halfW), u1 = Math.min(1, u + halfW);
      strip(m, u0, u1, lo, hi, inFront);
      quad(m, pt(u0, lo, inBack), pt(u0, lo, inFront), pt(u0, hi, inFront), pt(u0, hi, inBack));
      quad(m, pt(u1, lo, inFront), pt(u1, lo, inBack), pt(u1, hi, inBack), pt(u1, hi, inFront));
    };

    // Foundation plinth
    strip('base', 0, 1, bottom - y, 0, 0.05);

    // 1. Recessed ground-floor retail arcade + dark canopy soffit & fascia
    const bays = Math.max(1, Math.ceil(L / 2.8));
    strip('frame', 0, 1, 0, 4.0, 0.9);
    for (let j = 0; j < bays; j++) {
      const u = j / bays, v = (j + 1) / bays, trim = Math.min((v - u) * 0.12, 0.1 / L);
      strip('glass', u + trim, v - trim, 0.3, 3.85, 0.88);
    }
    ledge('canopy', 0, 1, 4.0, 0.0, 0.9);
    strip('canopy', 0, 1, 4.0, 4.35, 0.0);

    // 2. Upper floors (recessed glass + proud mullions + spandrels)
    for (let floor = 1; floor < 6; floor++) {
      const lo = 4.3 + (floor - 1) * 3.45, hi = 4.3 + floor * 3.45;
      strip('frame', 0, 1, lo, lo + 0.35, 0.3);
      for (let j = 0; j < bays; j++) {
        const u = j / bays, v = (j + 1) / bays, trim = Math.min((v - u) * 0.15, 0.1 / L);
        strip('glass', u + trim, v - trim, lo + 0.35, hi - 0.22, 0.45);
        strip('frame', u, u + trim, lo + 0.35, hi - 0.22, 0.32);
        strip('frame', v - trim, v, lo + 0.35, hi - 0.22, 0.32);
      }
      strip('silver', 0, 1, hi - 0.22, hi, 0.3);
      if (creek) ledge('silver', 0, 1, lo + 0.35, 0.05, 0.45); // Horizontal louver deck
    }

    // 3. Perimeter roof parapet
    strip('roof', 0, 1, ROOF_HEIGHT, ROOF_HEIGHT + PARAPET_HEIGHT, 0.3);
    strip('roof', 0, 1, ROOF_HEIGHT, ROOF_HEIGHT + PARAPET_HEIGHT, 0.55);
    ledge('silver', 0, 1, ROOF_HEIGHT + PARAPET_HEIGHT, 0.3, 0.55);

    // 4. Street-side stepped silver sails with 3D returns vs. creek-side fins & trusses
    if (!creek && L > 2) {
      const count = Math.max(1, Math.min(4, Math.round(L / 8)));
      for (let j = 0; j < count; j++) {
        const u = j / count, v = (j + 0.92) / count;
        const h0 = 23 + 6.8 * ((j + 1) / count);
        const sailInset = 0.02 + (count - 1 - j) * 0.04;
        const top = t => h0 - 2.2 * (1 - t) + 0.6 * Math.sin(Math.PI * t);
        for (let k = 0; k < 12; k++) {
          const t = k / 12, s = (k + 1) / 12;
          quad('silver',
            pt(u + (v - u) * t, 4.35, sailInset),
            pt(u + (v - u) * s, 4.35, sailInset),
            pt(u + (v - u) * s, top(s), sailInset),
            pt(u + (v - u) * t, top(t), sailInset)
          );
        }
        // Solid 3D return on the tall edge of each sail
        quad('frame',
          pt(v, 4.35, sailInset), pt(v, 4.35, 0.35),
          pt(v, top(1), 0.35), pt(v, top(1), sailInset)
        );
      }
      if (!signEdge || L > signEdge.L) signEdge = { a, c, L, nx, nz };
    } else if (creek && L > 2) {
      const finCount = Math.max(1, Math.floor(L / 7));
      for (let j = 0; j < finCount; j++) {
        fin('white', (j + 0.15) / finCount, 0, 24, 0.0, 0.45, 0.18 / L);
      }
      // Twin triangular entrance trusses
      if (L > 7) {
        for (const u of [0.25, 0.65]) {
          triangle('white', pt(u - 0.12, 4.3, 0.02), pt(u + 0.12, 4.3, 0.02), pt(u, 6.4, 0.02));
        }
      }
    }
  }

  // 5. Recessed rooftop mechanical penthouse / elevator core
  const spanX = maxX - minX, spanZ = maxZ - minZ;
  if (spanX > 12 && spanZ > 12) {
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const hw = Math.min(spanX * 0.22, 6), hd = Math.min(spanZ * 0.22, 5);
    const y0 = y + ROOF_HEIGHT, y1 = y0 + 2.8;
    const c0 = [cx - hw, y0, cz - hd], c1 = [cx + hw, y0, cz - hd], c2 = [cx + hw, y0, cz + hd], c3 = [cx - hw, y0, cz + hd];
    const t0 = [cx - hw, y1, cz - hd], t1 = [cx + hw, y1, cz - hd], t2 = [cx + hw, y1, cz + hd], t3 = [cx - hw, y1, cz + hd];
    quad('frame', c0, c1, t1, t0);
    quad('frame', c1, c2, t2, t1);
    quad('frame', c2, c3, t3, t2);
    quad('frame', c3, c0, t0, t3);
    quad('roof', t0, t1, t2, t3);
  }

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

  // 6. Repositioned TAPPOOCITY signage: mid-height on the tallest street-side sail
  if (signEdge) {
    const { a, c, L, nx, nz } = signEdge;
    const u = 0.62; // offset slightly toward the tallest sail
    const sx = a.x + (c.x - a.x) * u + nx * 0.06;
    const sz = a.z + (c.z - a.z) * u + nz * 0.06;
    const sign = signBoard(
      g, 'TAPPOOCITY', Math.min(L * 0.55, 11), 1.6,
      sx, y + 13.0, sz, Math.atan2(nx, nz),
      '#e1e8ee', '#1372c4'
    );
    sign.name = 'TAPPOOCITY signage';
  }

  return g;
}
