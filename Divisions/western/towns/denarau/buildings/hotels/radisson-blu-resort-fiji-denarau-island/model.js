/*
  Radisson Blu Resort Fiji Denarau Island.
  Twelve 3-storey guest wings arranged around two tropical lagoon pools, a vaulted Fijian
  arrival lobby with a timber-trussed porte-cochère on Resort Drive, a beachfront dining
  pavilion, poolside bure, timber footbridge, cabanas, loungers and coastal palms.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { box, cyl, gable, group, hip, windows } from '../../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../../city/shared/materials.js';
import { signBoard } from '../../../../../../../city/shared/sign.js';
import { build as palm } from '../../../../../../../city/trees/coconut-palm/coconut-palm.js';
import { build as frangipani } from '../../../../../../../city/trees/frangipani/frangipani.js';

export const meta = {
  id: 'radisson-blu-denarau',
  name: 'Radisson Blu Resort Fiji Denarau Island',
  storeys: 3,
  size: [206, 165],
};

// Cached shared materials so batch.js merges all resort geometry cleanly by finish.
const M_WALL = mat('#f5eee4', 'matte');
const M_PLINTH = mat('#d6cec0', 'matte');
const M_ROOF = mat('#635650', 'satin');
const M_GABLE = mat('#ddd6c5', 'matte');
const M_GLASS = mat('#394b50', 'glass');
const M_GLASS_WARM = mat('#5a6b68', 'glass');
const M_TRIM = mat('#463e38', 'matte');
const M_TIMBER = mat('#7a5638', 'matte');
const M_DECK = mat('#a6825c', 'matte');
const M_COPING = mat('#dfd0b4', 'matte');
const M_APRON = mat('#b8b0a3', 'matte');
const M_STONE = mat('#625c54', 'matte');
const M_CANVAS = mat('#f7efe0', 'matte');
const M_LOUNGER = mat('#f3efe6', 'satin');
const M_LOUNGER_PAD = mat('#4396a3', 'matte');
const M_THATCH = mat('#8c744c', 'matte');
const M_WATER = mat('#44b3b6', 'gloss');
const M_STRIP = mat('#454644', 'matte');

// All 12 guest wings aligned to the real OpenStreetMap footprints in denarau/map.json:
// [x, z, width, depth, yaw]
const WINGS = [
  [-95.5, -64.3, 52, 13.6, 0.14],   // NW beachfront wing
  [-97.0, -44.6, 44.5, 13.9, 0.14], // W beachfront wing
  [-85.0, 70.3, 51.9, 15.4, 0.00],  // SW beachfront wing
  [-46, -68, 37, 14, 0.03],
  [4, -69, 55, 15, 0.05],
  [-51, -47, 34, 14, 0],
  [-6, -47, 45, 14, 0.03],
  [43, -62, 35, 13, Math.PI / 2 - 0.10],
  [30, -12, 43, 13, Math.PI / 2 - 0.22],
  [50, -17, 48, 12, Math.PI / 2 - 0.23],
  [-22, 69, 48, 15, 0.06],
  [24, 57, 34, 14, 0.44],
];

// Fallback lagoon outlines used only in standalone preview when map.json pools are not passed.
const FALLBACK_POOLS = [
  [
    [-44.1, 20.1], [-51.5, 29.0], [-62.7, 34.6], [-72.0, 26.5], [-73.2, 16.8],
    [-87.2, 6.8], [-104.0, 6.0], [-108.7, 2.1], [-106.0, -9.5], [-99.4, -14.7],
    [-87.0, -12.0], [-81.2, -5.5], [-73.5, -16.5], [-66.5, -23.4], [-52.2, -22.8],
    [-39.8, -24.0], [-42.9, -7.3], [-51.1, -5.0], [-61.4, -9.3], [-73.8, 4.8],
    [-57.9, 20.5],
  ],
  [
    [-1.5, 36.2], [-14.2, 43.6], [-29.6, 38.4], [-36.6, 26.7], [-31.8, 9.7],
    [-23.0, 1.5], [-16.3, -9.6], [-9.4, -4.5], [1.1, 3.4], [11.3, 4.3],
    [28.6, 9.3], [24.1, 10.5], [17.8, 32.2], [9.0, 28.8],
  ],
];

function guestWing(root, [x, z, w, d, yaw]) {
  const wing = group('Guest wing');
  root.add(wing);
  wing.position.set(x, 0, z);
  wing.rotation.y = yaw;

  // Plinth skirt keeps the base grounded across local Denarau terrain slopes.
  box(wing, w + 0.3, 0.65, d + 0.3, M_PLINTH, 0, -0.65, 0);
  box(wing, w, 9.3, d, M_WALL);
  gable(wing, w, d, 1.7, M_GABLE, 9.3, 0.45);

  // End-wall louvred windows & timber privacy screens so gable ends are detailed.
  for (const end of [-1, 1]) {
    windows(wing, {
      across: 2, rows: 3, w: 1.5, h: 1.4,
      gapX: 2.2, gapY: 1.6, y0: 0.95, face: end === 1 ? 1 : 3,
      at: w / 2, color: M_GLASS, frame: M_TRIM,
    });
    box(wing, 0.14, 8.8, 0.45, M_TIMBER, end * (w / 2 + 0.08), 0.2, 0);
  }

  for (const side of [-1, 1]) {
    // Dark rooftop trim strips follow the reference, with pitched façade bays below.
    box(wing, w - 2, 0.09, 0.65, M_STRIP, 0, 10.52, side * 1.5);
    box(wing, w - 2, 0.09, 0.65, M_STRIP, 0, 10.24, side * 2.7);

    const count = Math.floor(w / 5.5);
    windows(wing, {
      across: count, rows: 3, w: 2.5, h: 1.85,
      gapX: w / count - 2.5, gapY: 1.25, y0: 0.65, face: side === 1 ? 0 : 2,
      at: d / 2, color: M_GLASS, frame: M_TRIM,
    });

    // Ground-floor continuous lanai terrace slab.
    box(wing, w - 0.8, 0.16, 1.25, M_PLINTH, 0, 0, side * (d / 2 + 0.62));

    for (let i = 0; i < count; i++) {
      const bay = (i + 0.5) * w / count - w / 2;
      hip(wing, 4.2, 2.9, 1.2, M_ROOF, 8.6, 0.16, bay, side * (d / 2 + 0.4));
      // Timber soffit fascia under each dormer bay.
      box(wing, 4.0, 0.14, 0.2, M_TIMBER, bay, 8.5, side * (d / 2 + 1.05));
      for (const y of [3.1, 6.2]) {
        // Cantilevered balcony slab + top & bottom rails + vertical balusters.
        box(wing, 3.8, 0.18, 1.15, M_WALL, bay, y, side * (d / 2 + 0.54));
        box(wing, 3.8, 0.1, 0.1, M_TRIM, bay, y + 0.92, side * (d / 2 + 1.06));
        box(wing, 3.8, 0.07, 0.08, M_TRIM, bay, y + 0.22, side * (d / 2 + 1.06));
        for (const dx of [-1.75, -0.88, 0, 0.88, 1.75]) {
          box(wing, 0.08, 0.72, 0.08, M_TRIM, bay + dx, y + 0.22, side * (d / 2 + 1.06));
        }
      }
    }
  }
}

/* Flat ground/pool polygon in local coordinates (kept at origin so seatAll drapes it). */
function flatPoly(root, pts, y, material, name) {
  if (!pts || pts.length < 3) return null;
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y, 0);
  geo.deleteAttribute('uv');
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.name = name;
  root.add(mesh);
  return mesh;
}

/* Outward sandstone coping ribbon around any closed polygon (concave-safe). */
function copingRibbon(root, pts, width, y, material, name) {
  if (!pts || pts.length < 3) return null;
  // Drop duplicate closing vertex if present.
  const n0 = pts.length;
  const ring = (pts[0][0] === pts[n0 - 1][0] && pts[0][1] === pts[n0 - 1][1]) ? pts.slice(0, -1) : pts;
  const n = ring.length;
  if (n < 3) return null;

  // Determine signed area in (x, z) so outward normals always point away from the pool interior.
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  const sign = area2 >= 0 ? -1 : 1;

  const normals = [];
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz) || 1;
    normals.push([sign * (-dz / len), sign * (dx / len)]);
  }

  const outer = [];
  for (let i = 0; i < n; i++) {
    const nPrev = normals[(i - 1 + n) % n];
    const nNext = normals[i];
    let mx = nPrev[0] + nNext[0], mz = nPrev[1] + nNext[1];
    const mLen = Math.hypot(mx, mz);
    if (mLen < 0.05) { mx = nNext[0]; mz = nNext[1]; }
    else { mx /= mLen; mz /= mLen; }
    const dot = Math.max(0.55, mx * nNext[0] + mz * nNext[1]);
    const scale = Math.min(1.6, 1 / dot) * width;
    outer.push([ring[i][0] + mx * scale, ring[i][1] + mz * scale]);
  }

  const pos = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const a = ring[i], b = ring[j], c = outer[j], d = outer[i];
    // Ensure upward-facing winding (+y normal).
    if (sign < 0) {
      pos.push(a[0], y, a[1], c[0], y, c[1], b[0], y, b[1]);
      pos.push(a[0], y, a[1], d[0], y, d[1], c[0], y, c[1]);
    } else {
      pos.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]);
      pos.push(a[0], y, a[1], c[0], y, c[1], d[0], y, d[1]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.name = name;
  root.add(mesh);
  return mesh;
}

function beam(root, a, b, material = M_WALL) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const mesh = box(root, 0.23, from.distanceTo(to), 0.22, material);
  mesh.position.copy(from).lerp(to, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
}

function lobby(root) {
  // Main arrival & lobby pavilion seated as one group at (44, 0, 36).
  const main = group('Main lobby pavilion');
  main.position.set(44, 0, 36);
  root.add(main);

  // Foundation plinth + central Fijian vaulted lobby hall.
  box(main, 29, 0.7, 27, M_PLINTH, 0, -0.65, 0);
  box(main, 26, 5.6, 24, M_WALL, 0, 0.05, 0);
  // Warm glazed entrance & courtyard colonnade faces.
  windows(main, { across: 4, rows: 1, w: 4.2, h: 3.4, gapX: 1.4, gapY: 0, y0: 0.7, face: 0, at: 12, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 4, rows: 1, w: 4.2, h: 3.4, gapX: 1.4, gapY: 0, y0: 0.7, face: 2, at: 12, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 3, rows: 1, w: 4.4, h: 3.4, gapX: 1.8, gapY: 0, y0: 0.7, face: 1, at: 13, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 3, rows: 1, w: 4.4, h: 3.4, gapX: 1.8, gapY: 0, y0: 0.7, face: 3, at: 13, color: M_GLASS_WARM, frame: M_TIMBER });
  // Perimeter verandah columns.
  for (const x of [-13.4, -4.5, 4.5, 13.4]) {
    for (const z of [-12.4, 12.4]) box(main, 0.42, 5.5, 0.42, M_TIMBER, x, 0.05, z);
  }
  hip(main, 29, 27, 6.4, M_ROOF, 5.6, 0.85, 0, 0);
  // Clerestory lantern roof with glazed strip.
  box(main, 8.6, 1.9, 8.6, M_TRIM, 0, 10.6, 0);
  windows(main, { across: 2, rows: 1, w: 2.8, h: 1.0, gapX: 1.0, gapY: 0, y0: 11.0, face: 0, at: 4.3, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 2, rows: 1, w: 2.8, h: 1.0, gapX: 1.0, gapY: 0, y0: 11.0, face: 2, at: 4.3, color: M_GLASS_WARM, frame: M_TIMBER });
  hip(main, 9.6, 9.6, 2.2, M_ROOF, 12.2, 0.4, 0, 0);

  // Connected southern restaurant / conference wing (matches the SE arm of the 40-vertex OSM footprint).
  const southWing = group('Lobby dining wing');
  southWing.position.set(57, 0, 61);
  southWing.rotation.y = -0.28;
  root.add(southWing);
  box(southWing, 20, 0.7, 24, M_PLINTH, 0, -0.65, 0);
  box(southWing, 19, 4.6, 23, M_WALL, 0, 0.05, 0);
  windows(southWing, { across: 4, rows: 1, w: 3.0, h: 2.6, gapX: 1.3, gapY: 0, y0: 0.8, face: 1, at: 9.5, color: M_GLASS, frame: M_TRIM });
  windows(southWing, { across: 4, rows: 1, w: 3.0, h: 2.6, gapX: 1.3, gapY: 0, y0: 0.8, face: 3, at: 9.5, color: M_GLASS, frame: M_TRIM });
  hip(southWing, 20, 24, 3.6, M_ROOF, 4.65, 0.65, 0, 0);

  // Poolside lounge terrace wing extending toward the central lagoon (NW arm of the OSM lobby footprint).
  const terrace = group('Poolside lounge wing');
  terrace.position.set(32, 0, 17);
  terrace.rotation.y = -0.35;
  root.add(terrace);
  box(terrace, 18, 0.65, 11, M_PLINTH, 0, -0.65, 0);
  box(terrace, 17, 4.0, 10, M_WALL, 0, 0, 0);
  windows(terrace, { across: 3, rows: 1, w: 3.6, h: 2.5, gapX: 1.2, gapY: 0, y0: 0.6, face: 2, at: 5, color: M_GLASS_WARM, frame: M_TIMBER });
  box(terrace, 17, 0.14, 3.2, M_DECK, 0, 0, -6.4);
  hip(terrace, 18, 11.5, 2.8, M_ROOF, 4.0, 0.6, 0, 0);

  // Resort Drive porte-cochère aligned to the mapped arrival loop (x ≈ 65..73, z ≈ 9..31).
  const canopy = group('Resort Drive porte-cochère');
  canopy.position.set(60, 0, 22);
  canopy.rotation.y = Math.PI * 0.45;
  root.add(canopy);
  box(canopy, 16, 0.6, 24, M_PLINTH, 0, -0.55, 0);
  box(canopy, 15, 0.16, 23, M_APRON, 0, 0.05, 0);
  for (const z of [-9, -3, 3, 9]) {
    const eave = 5.2, ridge = 9.5, half = 6;
    for (const x of [-half, half]) box(canopy, 0.48, eave, 0.48, M_WALL, x, 0.15, z);
    beam(canopy, [-half, eave, z], [half, eave, z], M_TIMBER);
    beam(canopy, [-half, eave, z], [0, ridge, z], M_TIMBER);
    beam(canopy, [half, eave, z], [0, ridge, z], M_TIMBER);
    beam(canopy, [0, eave, z], [0, ridge, z], M_TIMBER);
    for (const x of [-3, 3]) beam(canopy, [0, eave, z], [x, (eave + ridge) / 2, z], M_TIMBER);
  }
  // Two thin roof planes leave the timber trusses visible from Resort Drive.
  for (const side of [-1, 1]) {
    const panel = box(canopy, Math.hypot(6.6, 4.73), 0.23, 21, M_ROOF,
      side * 3.3, 7.09, 0);
    panel.rotation.z = -side * Math.atan2(4.73, 6.6);
  }
  // Stone monument plinth & RADISSON BLU signboard facing Resort Drive.
  box(canopy, 9.2, 1.25, 0.7, M_STONE, -3, 0, 12.7);
  signBoard(canopy, 'RADISSON BLU', 7.2, 0.66, -3, 0.3, 13.09, 0, '#1e3547', '#ffffff');
}

function beachfrontPavilion(root) {
  // Open-sided beachfront restaurant & bar pavilion on dry ground between the west lagoon and beach.
  const pav = group('Beachfront dining pavilion');
  pav.position.set(-92, 0, 32);
  pav.rotation.y = 0.08;
  root.add(pav);

  box(pav, 24, 0.65, 17, M_PLINTH, 0, -0.65, 0);
  box(pav, 24, 0.22, 17, M_DECK, 0, 0, 0);
  // Warm glazed inner dining core surrounded by open timber colonnade & oceanfront deck.
  box(pav, 16, 3.9, 10.5, M_WALL, 1.5, 0.22, 0);
  windows(pav, { across: 3, rows: 1, w: 3.6, h: 2.5, gapX: 1.1, gapY: 0, y0: 0.9, face: 3, at: 8, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(pav, { across: 3, rows: 1, w: 3.6, h: 2.5, gapX: 1.1, gapY: 0, y0: 0.9, face: 0, at: 5.25, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(pav, { across: 3, rows: 1, w: 3.6, h: 2.5, gapX: 1.1, gapY: 0, y0: 0.9, face: 2, at: 5.25, color: M_GLASS_WARM, frame: M_TIMBER });
  for (const x of [-11, -6, 0, 6, 11]) {
    for (const z of [-7.6, 7.6]) box(pav, 0.34, 4.0, 0.34, M_TIMBER, x, 0.22, z);
  }
  hip(pav, 24.6, 17.6, 3.9, M_ROOF, 4.15, 0.7, 0, 0);
}

function poolBarBure(root, x, z) {
  // Iconic thatched Fijian swim-up bar / poolside bure.
  const bure = group('Poolside bure');
  bure.position.set(x, 0, z);
  root.add(bure);
  cyl(bure, 4.4, 4.4, 0.6, M_PLINTH, 0, -0.5, 0, 12);
  cyl(bure, 4.2, 4.2, 0.16, M_DECK, 0, 0.08, 0, 12);
  // Circular bar counter + timber posts + conical thatched roof.
  cyl(bure, 2.3, 2.3, 1.05, M_TIMBER, 0, 0.24, 0, 12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(bure, 0.13, 0.13, 3.2, M_TIMBER, Math.cos(a) * 3.5, 0.24, Math.sin(a) * 3.5, 8);
  }
  cyl(bure, 5.1, 0.18, 2.9, M_THATCH, 0, 3.3, 0, 12);
}

function lagoonBridge(root, x, z, yaw, length = 11) {
  // Low arched timber footbridge crossing a narrow waist of the lagoon.
  const br = group('Lagoon footbridge');
  br.position.set(x, 0, z);
  br.rotation.y = yaw;
  root.add(br);
  const segs = 5;
  const segLen = length / segs;
  for (let i = 0; i < segs; i++) {
    const t = (i + 0.5) / segs - 0.5;
    const arch = Math.cos(t * Math.PI) * 0.75 + 0.35;
    const u = t * length;
    box(br, segLen + 0.1, 0.18, 2.6, M_DECK, u, arch, 0);
    for (const side of [-1.2, 1.2]) {
      box(br, 0.1, 0.9, 0.1, M_TIMBER, u, arch + 0.18, side);
      box(br, segLen + 0.08, 0.09, 0.1, M_TIMBER, u, arch + 1.02, side);
    }
  }
}

function cabana(root, x, z, yaw = 0) {
  const g = group('Pool cabana');
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  root.add(g);
  box(g, 4.4, 0.18, 4.4, M_DECK, 0, 0.06, 0);
  for (const dx of [-1.9, 1.9]) {
    for (const dz of [-1.9, 1.9]) {
      cyl(g, 0.09, 0.09, 2.75, M_TIMBER, dx, 0.24, dz, 8);
    }
  }
  hip(g, 4.7, 4.7, 1.05, M_CANVAS, 2.95, 0.16, 0, 0);
}

function loungerRow(root, x, z, yaw, count = 4) {
  const g = group('Sun loungers');
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  root.add(g);
  const span = (count - 1) * 1.45;
  for (let i = 0; i < count; i++) {
    const u = -span / 2 + i * 1.45;
    box(g, 0.72, 0.24, 1.9, M_LOUNGER, u, 0.08, 0);
    box(g, 0.66, 0.08, 1.82, M_LOUNGER_PAD, u, 0.32, 0);
    box(g, 0.66, 0.42, 0.12, M_LOUNGER_PAD, u, 0.36, -0.82);
  }
}

export function build({ preview = false, pools = null } = {}) {
  const resort = group(meta.name);

  if (preview) {
    // Tropical resort lawn + sandy Denarau beachfront strip on the ocean (-x) side.
    box(resort, 210, 0.24, 170, '#7d9059', -18, -0.24, 0);
    box(resort, 32, 0.2, 170, '#e3d3a5', -132, -0.22, 0);
  }

  for (const wing of WINGS) guestWing(resort, wing);
  lobby(resort);
  beachfrontPavilion(resort);

  // Draped lagoon pools + concave-safe sandstone coping decks (real OSM polygons when provided).
  const activePools = (pools && pools.length) ? pools : FALLBACK_POOLS;
  activePools.forEach((pts, i) => {
    copingRibbon(resort, pts, 2.4, 0.09, M_COPING, `Lagoon deck ${i + 1}`);
    flatPoly(resort, pts, 0.06, M_WATER, `Lagoon water ${i + 1}`);
  });

  // Poolside bure & arched timber footbridge over the west lagoon waist.
  poolBarBure(resort, -56, 3);
  lagoonBridge(resort, -72, 1, 0.55, 11);

  // Shade cabanas around both lagoons (placed on dry deck edges, clear of wings).
  for (const [x, z, yaw] of [
    [-40, -1, 0.1], [-48, -28, 0.05], [-33, 35, -0.2],
    [2, -12, 0.05], [14, 34, -0.15], [-80, -24, 0.12],
  ]) {
    cabana(resort, x, z, yaw);
  }

  // Sun lounger clusters along the lagoons and western Denarau beachfront.
  loungerRow(resort, -114, -6, Math.PI / 2, 5);
  loungerRow(resort, -114, 16, Math.PI / 2, 5);
  loungerRow(resort, -22, -14, 0, 4);
  loungerRow(resort, -16, 47, Math.PI, 4);
  loungerRow(resort, -40, 39, Math.PI, 3);

  // Coconut palms along the beachfront, courtyards, pools, and Resort Drive arrival.
  const palms = [
    [-118, -30], [-118, -16], [-118, 28], [-115, 48], [-112, 60],
    [-82, -32], [-66, -32], [-46, -31], [-30, -31], [-3, -35],
    [-2, -15], [1, 30], [-43, 47], [-29, 44], [-12, 49],
    [13, 34], [22, 14], [60, 10], [72, 34], [68, 52],
  ];
  for (const [seed, [x, z]] of palms.entries()) {
    const tree = palm({ seed: seed + 1 });
    tree.position.set(x, 0, z);
    resort.add(tree);
  }

  // Flowering frangipani trees in courtyard gardens and Resort Drive arrival planters.
  const frangipanis = [
    [-34, -29], [16, -24], [-68, 42], [-34, 52], [54, 12], [68, 28], [-78, 18],
  ];
  for (const [seed, [x, z]] of frangipanis.entries()) {
    const tree = frangipani({ seed: seed + 101, scale: 0.95 });
    tree.position.set(x, 0, z);
    resort.add(tree);
  }

  return resort;
}
