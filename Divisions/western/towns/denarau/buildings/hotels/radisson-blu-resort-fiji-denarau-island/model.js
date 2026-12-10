/*
  Radisson Blu Resort Fiji Denarau Island.
  Modelled from OpenStreetMap footprints & lagoon polygons plus official resort aerial and
  entrance photography:
    - 12 three-storey white guest wings with dark shingled gable dormers, rooftop solar arrays,
      recessed balconies with dark horizontal bar railings and vertical privacy louver screens
    - White-trussed A-frame Resort Drive porte-cochère on round white columns, curved stone
      retaining wall, cascading slate water-wall with Radisson BLU sign, cycads and tiki torches
    - Multi-gable Blu Bar & Grill beachfront pavilion with glazed triangular clerestories,
      white overhanging canopies, and turquoise-accented poolside bar
    - Two real OSM lagoon pools with sandstone coping, 4-pointed white tensile shade sails,
      sculpted sandstone rockery island with tunnel water slide & thatched bure, river boulders,
      two weathered timber footbridges, round patio umbrellas, cabanas and loungers
    - Dark volcanic boulder oceanfront seawall with central beach stairs, promenade posts,
      and curtained thatched beachfront daybed cabanas
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { ball, box, cyl, gable, group, hip, windows } from '../../../../../../../city/shared/parts.js';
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
const M_WALL = mat('#f5f2ec', 'matte');
const M_PLINTH = mat('#d6cec0', 'matte');
const M_ROOF = mat('#4e4743', 'satin');
const M_ROOF_SPINE = mat('#dedad0', 'matte');
const M_SOLAR = mat('#1d2a3d', 'glass');
const M_GLASS = mat('#34464c', 'glass');
const M_GLASS_WARM = mat('#6e7b70', 'glass');
const M_TRIM = mat('#3b3531', 'matte');
const M_TIMBER = mat('#6e4d32', 'matte');
const M_DECK = mat('#a6825c', 'matte');
const M_COPING = mat('#dfd0b4', 'matte');
const M_APRON = mat('#b8b0a3', 'matte');
const M_STONE = mat('#736c62', 'matte');
const M_BOULDER = mat('#8d816f', 'matte');
const M_BASALT = mat('#4c4945', 'matte');
const M_CANVAS = mat('#f9f6ef', 'matte');
const M_UMBRELLA = mat('#355675', 'matte');
const M_LOUNGER = mat('#f3efe6', 'satin');
const M_LOUNGER_PAD = mat('#3b8ea0', 'matte');
const M_THATCH = mat('#947b4f', 'matte');
const M_WATER = mat('#44b7ba', 'gloss');
const M_WATERWALL = mat('#354f5e', 'gloss');
const M_TURQUOISE = mat('#1ba6c4', 'gloss');
const M_SLIDE = mat('#e5dbc7', 'satin');
const M_HEDGE = mat('#466e35', 'matte');
const M_SOFFIT_GLOW = mat('#f3cf8a', 'emissive');
const M_TORCH = mat('#ffae38', 'emissive');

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
  gable(wing, w, d, 1.8, M_ROOF_SPINE, 9.3, 0.45);

  // End-wall louvred windows & vertical dark privacy screen on gable ends.
  for (const end of [-1, 1]) {
    windows(wing, {
      across: 2, rows: 3, w: 1.5, h: 1.4,
      gapX: 2.2, gapY: 1.6, y0: 0.95, face: end === 1 ? 1 : 3,
      at: w / 2, color: M_GLASS, frame: M_TRIM,
    });
    box(wing, 0.16, 8.9, 0.5, M_TRIM, end * (w / 2 + 0.08), 0.2, 0);
  }

  for (const side of [-1, 1]) {
    // Continuous rows of dark blue-black rooftop solar panels (prominent in aerial photos).
    const solar = box(wing, w - 2.4, 0.1, 2.2, M_SOLAR, 0, 10.42, side * 2.1);
    solar.rotation.x = side * 0.24;

    const count = Math.floor(w / 5.5);
    windows(wing, {
      across: count, rows: 3, w: 2.5, h: 1.85,
      gapX: w / count - 2.5, gapY: 1.25, y0: 0.65, face: side === 1 ? 0 : 2,
      at: d / 2, color: M_GLASS, frame: M_TRIM,
    });

    // Ground-floor continuous lanai terrace slab.
    box(wing, w - 0.8, 0.16, 1.3, M_PLINTH, 0, 0, side * (d / 2 + 0.65));

    for (let i = 0; i < count; i++) {
      const bay = (i + 0.5) * w / count - w / 2;
      // Steep charcoal shingled pop-up gable/hip dormer over each top-floor bay.
      hip(wing, 4.4, 3.1, 1.45, M_ROOF, 8.65, 0.18, bay, side * (d / 2 + 0.42));
      // Crisp white fascia trim under dormer eave.
      box(wing, 4.3, 0.14, 0.18, M_WALL, bay, 8.56, side * (d / 2 + 1.1));
      // Vertical dark privacy louver divider between adjacent balconies.
      if (i > 0) {
        const divX = i * w / count - w / 2;
        box(wing, 0.12, 8.7, 1.05, M_TRIM, divX, 0.16, side * (d / 2 + 0.52));
      }
      for (const y of [3.1, 6.2]) {
        // Cantilevered white balcony slab + dark horizontal bar metal railings.
        box(wing, 3.85, 0.18, 1.18, M_WALL, bay, y, side * (d / 2 + 0.56));
        for (const ry of [0.34, 0.62, 0.92]) {
          box(wing, 3.85, 0.06, 0.07, M_TRIM, bay, y + ry, side * (d / 2 + 1.1));
        }
        for (const dx of [-1.8, 0, 1.8]) {
          box(wing, 0.08, 0.78, 0.08, M_TRIM, bay + dx, y + 0.18, side * (d / 2 + 1.1));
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
  const n0 = pts.length;
  const ring = (pts[0][0] === pts[n0 - 1][0] && pts[0][1] === pts[n0 - 1][1]) ? pts.slice(0, -1) : pts;
  const n = ring.length;
  if (n < 3) return null;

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
  const mesh = box(root, 0.24, from.distanceTo(to), 0.24, material);
  mesh.position.copy(from).lerp(to, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
}

function cycad(root, x, z, scale = 1) {
  // Sculptural tropical sago/cycad palm flanking the water-wall entrance sign.
  cyl(root, 0.22 * scale, 0.18 * scale, 0.55 * scale, M_TIMBER, x, 0, z, 7);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const frond = box(root, 0.24 * scale, 0.08 * scale, 1.35 * scale, M_HEDGE,
      x + Math.sin(a) * 0.65 * scale, 0.68 * scale, z + Math.cos(a) * 0.65 * scale);
    frond.rotation.y = a;
    frond.rotation.x = -0.35;
  }
}

function tikiTorch(root, x, z) {
  cyl(root, 0.05, 0.06, 2.2, M_TIMBER, x, 0, z, 6);
  ball(root, 0.14, M_TORCH, x, 2.32, z, 0.9, 1.4, 0.9, 6);
}

function lobby(root) {
  // Open-air Fijian vaulted arrival lobby seated as one group at (44, 0, 36).
  const main = group('Main lobby pavilion');
  main.position.set(44, 0, 36);
  root.add(main);

  box(main, 29, 0.7, 27, M_PLINTH, 0, -0.65, 0);
  box(main, 25, 5.6, 23, M_WALL, 0, 0.05, 0);
  windows(main, { across: 4, rows: 1, w: 4.2, h: 3.4, gapX: 1.4, gapY: 0, y0: 0.7, face: 0, at: 11.5, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 4, rows: 1, w: 4.2, h: 3.4, gapX: 1.4, gapY: 0, y0: 0.7, face: 2, at: 11.5, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 3, rows: 1, w: 4.4, h: 3.4, gapX: 1.8, gapY: 0, y0: 0.7, face: 1, at: 12.5, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 3, rows: 1, w: 4.4, h: 3.4, gapX: 1.8, gapY: 0, y0: 0.7, face: 3, at: 12.5, color: M_GLASS_WARM, frame: M_TIMBER });
  // Tall cylindrical cream columns around the open breezeway perimeter.
  for (const x of [-13.4, -4.5, 4.5, 13.4]) {
    for (const z of [-12.4, 12.4]) {
      cyl(main, 0.34, 0.32, 5.5, M_WALL, x, 0.05, z, 10);
      cyl(main, 0.38, 0.38, 0.55, M_TIMBER, x, 4.75, z, 10); // tapa-style capital band
    }
  }
  hip(main, 29.5, 27.5, 6.4, M_ROOF, 5.6, 0.85, 0, 0);
  box(main, 8.6, 1.9, 8.6, M_TRIM, 0, 10.6, 0);
  windows(main, { across: 2, rows: 1, w: 2.8, h: 1.0, gapX: 1.0, gapY: 0, y0: 11.0, face: 0, at: 4.3, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 2, rows: 1, w: 2.8, h: 1.0, gapX: 1.0, gapY: 0, y0: 11.0, face: 2, at: 4.3, color: M_GLASS_WARM, frame: M_TIMBER });
  hip(main, 9.6, 9.6, 2.2, M_ROOF, 12.2, 0.4, 0, 0);

  // Connected southern restaurant / conference wing (matches SE arm of OSM footprint).
  const southWing = group('Lobby dining wing');
  southWing.position.set(57, 0, 61);
  southWing.rotation.y = -0.28;
  root.add(southWing);
  box(southWing, 20, 0.7, 24, M_PLINTH, 0, -0.65, 0);
  box(southWing, 19, 4.6, 23, M_WALL, 0, 0.05, 0);
  windows(southWing, { across: 4, rows: 1, w: 3.0, h: 2.6, gapX: 1.3, gapY: 0, y0: 0.8, face: 1, at: 9.5, color: M_GLASS, frame: M_TRIM });
  windows(southWing, { across: 4, rows: 1, w: 3.0, h: 2.6, gapX: 1.3, gapY: 0, y0: 0.8, face: 3, at: 9.5, color: M_GLASS, frame: M_TRIM });
  hip(southWing, 20, 24, 3.6, M_ROOF, 4.65, 0.65, 0, 0);

  // Poolside lounge wing extending toward the central lagoon (NW arm of OSM lobby footprint).
  const terrace = group('Poolside lounge wing');
  terrace.position.set(32, 0, 17);
  terrace.rotation.y = -0.35;
  root.add(terrace);
  box(terrace, 18, 0.65, 11, M_PLINTH, 0, -0.65, 0);
  box(terrace, 17, 4.0, 10, M_WALL, 0, 0, 0);
  windows(terrace, { across: 3, rows: 1, w: 3.6, h: 2.5, gapX: 1.2, gapY: 0, y0: 0.6, face: 2, at: 5, color: M_GLASS_WARM, frame: M_TIMBER });
  box(terrace, 17, 0.14, 3.2, M_DECK, 0, 0, -6.4);
  hip(terrace, 18, 11.5, 2.8, M_ROOF, 4.0, 0.6, 0, 0);

  // Iconic Resort Drive porte-cochère: tall round white columns on stone pedestals,
  // exposed white-painted A-frame timber trusses, warm soffit ceiling, and curved stone water-wall sign.
  const canopy = group('Resort Drive porte-cochère');
  canopy.position.set(60, 0, 22);
  canopy.rotation.y = Math.PI * 0.45;
  root.add(canopy);
  box(canopy, 16, 0.6, 24, M_PLINTH, 0, -0.55, 0);
  box(canopy, 15, 0.16, 23, M_APRON, 0, 0.05, 0);

  for (const z of [-9, -3, 3, 9]) {
    const eave = 5.4, ridge = 10.0, half = 6.0;
    for (const x of [-half, half]) {
      box(canopy, 1.05, 1.15, 1.05, M_STONE, x, 0.15, z);       // stacked-stone pedestal
      cyl(canopy, 0.34, 0.32, eave - 1.1, M_WALL, x, 1.3, z, 10); // tall round white column
    }
    // White-painted structural A-frame trusses (tie beam, king post, rafters, diagonal struts).
    beam(canopy, [-half, eave, z], [half, eave, z], M_WALL);
    beam(canopy, [-half, eave, z], [0, ridge, z], M_WALL);
    beam(canopy, [half, eave, z], [0, ridge, z], M_WALL);
    beam(canopy, [0, eave, z], [0, ridge, z], M_WALL);
    for (const x of [-3.1, 3.1]) {
      beam(canopy, [0, eave, z], [x, (eave + ridge) / 2, z], M_WALL);
    }
  }
  // Dark charcoal shingled outer roof planes + warm uplighted white-plank inner soffit.
  const slopeLen = Math.hypot(6.8, 5.1);
  const slopeAng = Math.atan2(5.1, 6.8);
  for (const side of [-1, 1]) {
    const panel = box(canopy, slopeLen, 0.22, 21.5, M_ROOF, side * 3.4, 7.65, 0);
    panel.rotation.z = -side * slopeAng;
    const liner = box(canopy, slopeLen - 0.5, 0.08, 20.6, M_SOFFIT_GLOW, side * 3.35, 7.46, 0);
    liner.rotation.z = -side * slopeAng;
  }

  // Curved split-face stone retaining wall + cascading slate water-wall with Radisson BLU sign.
  box(canopy, 4.8, 1.45, 0.65, M_STONE, -7.2, 0, 12.1).rotation.y = 0.22;
  box(canopy, 4.8, 1.45, 0.65, M_STONE, 7.2, 0, 12.1).rotation.y = -0.22;
  box(canopy, 9.6, 1.85, 0.85, M_STONE, 0, 0, 12.7);
  box(canopy, 6.8, 1.6, 0.14, M_WATERWALL, 0, 0.15, 13.15);
  signBoard(canopy, 'Radisson BLU', 6.4, 0.92, 0, 0.55, 13.26, 0, '#1e6b9c', '#ffffff');
  // Entrance cycads, trimmed hedges, and welcoming tiki torches.
  cycad(canopy, -5.2, 13.5, 1.05);
  cycad(canopy, 5.2, 13.5, 1.05);
  box(canopy, 4.6, 0.55, 0.9, M_HEDGE, -7.8, 0, 13.4);
  box(canopy, 4.6, 0.55, 0.9, M_HEDGE, 7.8, 0, 13.4);
  tikiTorch(canopy, -9.8, 14.2);
  tikiTorch(canopy, 9.8, 14.2);
}

function bluBarAndGrill(root) {
  // Signature clustered multi-gable beachfront restaurant & poolside bar (Blu Bar & Grill),
  // matching the sawtooth shingled peaks, glazed triangular clerestories, white wrap-around
  // eaves, and white/turquoise poolside bar from the aerial photo.
  const pav = group('Beachfront dining pavilion');
  pav.position.set(-86, 0, 26);
  pav.rotation.y = 0.08;
  root.add(pav);

  box(pav, 30, 0.65, 22, M_PLINTH, 0, -0.65, 0);
  box(pav, 30, 0.22, 22, M_DECK, 0, 0, 0);

  // Wrap-around wide white overhanging canopy eaves + slender white colonnade posts.
  box(pav, 31, 0.28, 23, M_WALL, 0, 3.85, 0);
  for (const x of [-14.2, -7.1, 0, 7.1, 14.2]) {
    for (const z of [-10.2, 10.2]) cyl(pav, 0.18, 0.18, 3.65, M_WALL, x, 0.22, z, 8);
  }
  // Open-air glazed dining core beneath the canopy.
  box(pav, 19, 3.6, 13, M_WALL, 1.0, 0.22, 0);
  windows(pav, { across: 4, rows: 1, w: 3.4, h: 2.5, gapX: 1.0, gapY: 0, y0: 0.85, face: 0, at: 6.5, color: M_GLASS_WARM, frame: M_TRIM });
  windows(pav, { across: 4, rows: 1, w: 3.4, h: 2.5, gapX: 1.0, gapY: 0, y0: 0.85, face: 2, at: 6.5, color: M_GLASS_WARM, frame: M_TRIM });
  windows(pav, { across: 3, rows: 1, w: 3.2, h: 2.5, gapX: 0.9, gapY: 0, y0: 0.85, face: 3, at: 9.5, color: M_GLASS_WARM, frame: M_TRIM });

  // Clustered overlapping multi-gable dark charcoal shingled roof peaks with glazed clerestories.
  const peaks = [
    [0, 0, 14.5, 11.0, 3.2, 0],
    [-7.5, -4.2, 10.5, 8.2, 2.5, 0.12],
    [-7.5, 4.4, 10.5, 8.2, 2.5, -0.10],
    [7.8, -4.0, 10.5, 8.2, 2.4, -0.08],
    [7.8, 4.2, 10.5, 8.2, 2.4, 0.10],
    [0, -6.5, 9.5, 7.0, 2.3, Math.PI / 2],
  ];
  for (const [px, pz, pw, pd, pr, pyaw] of peaks) {
    const pk = group('Gable peak');
    pk.position.set(px, 4.1, pz);
    pk.rotation.y = pyaw;
    pav.add(pk);
    gable(pk, pw, pd, pr, M_ROOF, 0, 0.35);
    // Glazed triangular clerestory infill at both gable ends.
    for (const end of [-1, 1]) {
      box(pk, 0.16, pr * 0.55, pd * 0.58, M_GLASS_WARM, end * (pw / 2 + 0.08), 0.12, 0);
      box(pk, 0.22, 0.12, pd * 0.62, M_TIMBER, end * (pw / 2 + 0.12), pr * 0.32, 0);
    }
  }

  // White-plastered poolside/swim-up bar counter with bright turquoise tile accent on lagoon (+x/-z) edge.
  box(pav, 9.5, 1.15, 1.4, M_WALL, 10.5, 0.22, -9.2);
  box(pav, 9.5, 0.52, 0.14, M_TURQUOISE, 10.5, 0.38, -9.92);

  // Adjacent white-roofed open-sided beachfront bar/event pavilion on the sandy promenade.
  const beachBar = group('Beachfront white pavilion');
  beachBar.position.set(-106, 0, 48);
  beachBar.rotation.y = 0.05;
  root.add(beachBar);
  box(beachBar, 14, 0.5, 7.5, M_PLINTH, 0, -0.45, 0);
  box(beachBar, 13.5, 0.18, 7.0, M_DECK, 0, 0.05, 0);
  for (const x of [-6.0, 0, 6.0]) {
    for (const z of [-3.0, 3.0]) cyl(beachBar, 0.14, 0.14, 3.1, M_WALL, x, 0.22, z, 8);
  }
  gable(beachBar, 14.2, 7.6, 1.35, M_CANVAS, 3.3, 0.3);
}

function rockeryIsland(root, x, z) {
  // Sculpted sandstone rockery island with Fiji's whitewater tunnel slide mouth & thatched bure.
  const island = group('Poolside bure');
  island.position.set(x, 0, z);
  root.add(island);

  // Clustered sandstone boulders forming the central rockery mound.
  for (const [bx, bz, r, sy] of [
    [0, 0, 5.2, 0.55], [-3.8, -1.6, 3.4, 0.72], [3.6, -2.2, 3.0, 0.65],
    [-2.5, 3.2, 2.8, 0.55], [4.2, 1.8, 2.6, 0.50], [-4.8, 1.4, 2.2, 0.48],
  ]) {
    ball(island, r, M_BOULDER, bx, r * sy * 0.45, bz, 1.15, sy, 1.05, 8);
  }
  // Whitewater fiberglass tunnel slide mouth emerging from the sandstone rock cliff.
  const slide = cyl(island, 0.85, 0.92, 4.2, M_SLIDE, -4.6, 1.35, -1.8, 10);
  slide.rotation.z = 1.15;
  slide.rotation.y = 0.35;

  // Iconic golden-tan conical thatched Fijian bure perched on the rockery deck.
  cyl(island, 4.1, 4.1, 0.2, M_DECK, 1.4, 0.9, 0.6, 12);
  cyl(island, 2.1, 2.1, 1.0, M_TIMBER, 1.4, 1.1, 0.6, 12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(island, 0.12, 0.12, 3.0, M_TIMBER, 1.4 + Math.cos(a) * 3.3, 1.1, 0.6 + Math.sin(a) * 3.3, 8);
  }
  cyl(island, 4.9, 0.18, 2.85, M_THATCH, 1.4, 4.05, 0.6, 12);
}

function shadeSail(root, x, z, radius = 6.2, height = 4.6, yaw = 0) {
  // Four-pointed white tensile fabric shade canopy on a central white steel mast over the lagoon.
  const sail = group('Lagoon shade sail');
  sail.position.set(x, 0, z);
  sail.rotation.y = yaw;
  root.add(sail);
  cyl(sail, 0.14, 0.12, height, M_WALL, 0, 0, 0, 8);
  // Four diagonal white support arms + 4-sided pitched tensile canopy.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    beam(sail, [0, height - 1.1, 0], [Math.cos(a) * radius * 0.82, height - 0.15, Math.sin(a) * radius * 0.82], M_WALL);
  }
  hip(sail, radius * 1.42, radius * 1.42, 1.45, M_CANVAS, height - 0.2, 0, 0, 0);
}

function lagoonBridge(root, x, z, yaw, length = 11) {
  // Weathered timber-plank footbridge with dark vertical picket balustrade.
  const br = group('Lagoon footbridge');
  br.position.set(x, 0, z);
  br.rotation.y = yaw;
  root.add(br);
  const segs = 5;
  const segLen = length / segs;
  for (let i = 0; i < segs; i++) {
    const t = (i + 0.5) / segs - 0.5;
    const arch = Math.cos(t * Math.PI) * 0.65 + 0.35;
    const u = t * length;
    box(br, segLen + 0.1, 0.18, 2.6, M_DECK, u, arch, 0);
    for (const side of [-1.2, 1.2]) {
      box(br, 0.1, 0.92, 0.1, M_TRIM, u, arch + 0.18, side);
      box(br, segLen + 0.08, 0.09, 0.1, M_TRIM, u, arch + 1.04, side);
    }
  }
  // River-stone boulders framing both abutments.
  for (const end of [-length / 2, length / 2]) {
    for (const side of [-1.7, 1.7]) {
      ball(br, 0.95, M_BOULDER, end, 0.35, side, 1.2, 0.65, 1.0, 7);
    }
  }
}

function cabana(root, x, z, yaw = 0, thatched = false) {
  const g = group(thatched ? 'Beachfront daybed cabana' : 'Pool cabana');
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  root.add(g);
  box(g, 4.4, 0.18, 4.4, M_DECK, 0, 0.06, 0);
  for (const dx of [-1.9, 1.9]) {
    for (const dz of [-1.9, 1.9]) {
      cyl(g, 0.09, 0.09, 2.75, M_TIMBER, dx, 0.24, dz, 8);
      if (thatched) {
        // Tied-back white sheer corner curtains on beachfront bales.
        cyl(g, 0.22, 0.14, 2.55, M_CANVAS, dx * 0.92, 0.28, dz * 0.92, 6);
      }
    }
  }
  if (thatched) {
    box(g, 2.6, 0.38, 2.4, M_LOUNGER, 0, 0.24, 0); // double daybed mattress
    hip(g, 4.9, 4.9, 1.55, M_THATCH, 2.95, 0.25, 0, 0);
  } else {
    hip(g, 4.7, 4.7, 1.05, M_CANVAS, 2.95, 0.16, 0, 0);
  }
}

function patioUmbrella(root, x, z, navy = false) {
  const u = group('Patio umbrella');
  u.position.set(x, 0, z);
  root.add(u);
  cyl(u, 0.05, 0.05, 2.45, M_TRIM, 0, 0, 0, 6);
  cyl(u, 1.55, 0.08, 0.52, navy ? M_UMBRELLA : M_CANVAS, 0, 2.25, 0, 10);
}

function loungerRow(root, x, z, yaw, count = 4, withUmbrellas = true) {
  const g = group('Sun loungers');
  g.position.set(x, 0, z);
  g.rotation.y = yaw;
  root.add(g);
  const span = (count - 1) * 1.55;
  for (let i = 0; i < count; i++) {
    const u = -span / 2 + i * 1.55;
    box(g, 0.72, 0.24, 1.9, M_LOUNGER, u, 0.08, 0);
    box(g, 0.66, 0.08, 1.82, M_LOUNGER_PAD, u, 0.32, 0);
    box(g, 0.66, 0.42, 0.12, M_LOUNGER_PAD, u, 0.36, -0.82);
    if (withUmbrellas && i % 2 === 0) {
      cyl(g, 0.05, 0.05, 2.45, M_TRIM, u + 0.75, 0.08, -0.95, 6);
      cyl(g, 1.45, 0.08, 0.48, (i / 2) % 2 === 0 ? M_CANVAS : M_UMBRELLA, u + 0.75, 2.3, -0.95, 10);
    }
  }
}

function oceanfrontSeawall(root) {
  // Dark volcanic boulder riprap seawall along the western oceanfront with central beach stairs
  // and dark-timber promenade posts.
  const wall = group('Oceanfront boulder seawall');
  wall.position.set(-121, 0, 0);
  root.add(wall);

  for (let z = -66; z <= 66; z += 4.2) {
    // Central beach cove access stair break around z = -4..8.
    if (z >= -4 && z <= 8) continue;
    const jitter = Math.sin(z * 1.3) * 0.65;
    ball(wall, 1.75, M_BASALT, jitter, 0.35, z, 1.25, 0.55, 1.35, 7);
    ball(wall, 1.2, M_BOULDER, jitter - 1.1, 0.18, z + 1.5, 1.1, 0.48, 1.15, 6);
    // Dark-timber promenade railing post along the seawall crest.
    box(wall, 0.14, 1.05, 0.14, M_TRIM, 2.2, 0.05, z);
  }
  // Wide stone steps descending to the central sandy beach cove.
  for (let s = 0; s < 4; s++) {
    box(wall, 1.1, 0.24, 9.5, M_STONE, 1.8 - s * 0.9, 0.55 - s * 0.18, 2);
  }
}

export function build({ preview = false, pools = null } = {}) {
  const resort = group(meta.name);

  if (preview) {
    // Tropical resort lawn + sandy Denarau beachfront strip on the ocean (-x) side.
    box(resort, 210, 0.24, 170, '#7d9059', -18, -0.24, 0);
    box(resort, 34, 0.2, 170, '#e3d3a5', -134, -0.22, 0);
  }

  for (const wing of WINGS) guestWing(resort, wing);
  lobby(resort);
  bluBarAndGrill(resort);
  oceanfrontSeawall(resort);

  // Draped lagoon pools + concave-safe sandstone coping decks (real OSM polygons when provided).
  const activePools = (pools && pools.length) ? pools : FALLBACK_POOLS;
  activePools.forEach((pts, i) => {
    copingRibbon(resort, pts, 2.5, 0.09, M_COPING, `Lagoon deck ${i + 1}`);
    flatPoly(resort, pts, 0.06, M_WATER, `Lagoon water ${i + 1}`);
  });

  // Central sandstone rockery island with tunnel water slide & thatched bure.
  rockeryIsland(resort, -56, 2);

  // Three iconic 4-pointed white tensile shade sails over the sandy-entry lagoon edges.
  shadeSail(resort, -78, -6, 6.4, 4.7, 0.25);
  shadeSail(resort, -92, -3, 5.4, 4.4, -0.15);
  shadeSail(resort, -18, 24, 6.0, 4.6, 0.4);

  // Two weathered timber lagoon footbridges crossing narrow lagoon channels.
  lagoonBridge(resort, -72, 1, 0.55, 11);
  lagoonBridge(resort, -36, 12, -0.35, 10.5);

  // Poolside square white hipped cabanas around the lagoons.
  for (const [x, z, yaw] of [
    [-40, -1, 0.1], [-48, -28, 0.05], [-33, 35, -0.2],
    [2, -12, 0.05], [14, 34, -0.15],
  ]) {
    cabana(resort, x, z, yaw, false);
  }

  // Curtained thatched beachfront daybed cabanas (bales) facing the ocean.
  for (const [x, z, yaw] of [
    [-113, -24, 0.08], [-113, 14, 0.05], [-112, 34, -0.05],
  ]) {
    cabana(resort, x, z, yaw, true);
  }

  // Sun lounger rows with striped/navy patio umbrellas along the lagoons and beachfront.
  loungerRow(resort, -114, -10, Math.PI / 2, 5, true);
  loungerRow(resort, -22, -14, 0, 4, true);
  loungerRow(resort, -16, 47, Math.PI, 5, true);
  loungerRow(resort, -40, 39, Math.PI, 4, true);
  // Extra curved poolside umbrella cluster near the beachfront lagoon entry (matching aerial photo).
  for (const [ux, uz, navy] of [
    [-96, -22, false], [-91, -24, true], [-85, -26, false],
    [-68, -28, true], [-62, -29, false],
  ]) {
    patioUmbrella(resort, ux, uz, navy);
  }

  // Coconut & royal palms along the beachfront, lagoon islands, courtyards, and Resort Drive.
  const palms = [
    [-118, -32], [-118, -16], [-118, 28], [-115, 48], [-112, 60],
    [-82, -32], [-66, -32], [-46, -31], [-30, -31], [-3, -35],
    [-2, -15], [1, 30], [-43, 47], [-29, 44], [-12, 49],
    [13, 34], [22, 14], [60, 8], [72, 34], [68, 52],
    [71, 14], [75, 24], [-61, 10], [-48, 12],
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
