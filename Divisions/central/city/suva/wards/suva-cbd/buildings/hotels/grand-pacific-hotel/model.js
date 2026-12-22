/*
  Heritage hotel: a white colonial hotel raised on its real outline from OpenStreetMap, used for the
  Grand Pacific Hotel on Victoria Parade, Suva (site.js), facing Albert Park across the road and the
  harbour behind.

  From OpenStreetMap: the outline and 2 levels.
  Reference photographs show the restored white heritage front, three entry arches, a segmental
  pediment and the name plaque. The dividing lines, heights and roof profiles are modelling estimates.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { ball, box, cyl, hip, group } from '../../../../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../../../../city/graphics/materials.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';
import { rectOutline, offsetOutline, slab } from '../../../../../../../../../city/shared/outline.js';
import { coverRects } from '../holiday-inn-suva/model.js';

export const meta = { id: 'heritage-hotel', name: 'Heritage hotel', storeys: 2, size: [100, 150] };

const WALL = '#f3ede2';
const UPPER_STUCCO = '#f7f3ea';
const TRIM = '#e7e1d4';
const EAVE_BAND = '#ded9ce';
const PLINTH = '#ddd7ca';
const ROOF_COLOUR = '#a7b2b5';
const ROOF = mat(ROOF_COLOUR, 'satin');
const HERITAGE_ROOF_RISE = 2.15;
const HERITAGE_HIP_SLOPE = 0.093;
const PARAPET_H = 0.48;
const SHUTTER = '#344b44', LOUVRE = '#465b50', GLASS = mat('#34464a', 'glass');
const FLOOR_H = 4.4;
export const VERANDAH_DEPTH = 4.0;
const BAY_W = 3.6;
const COLUMN_R = 0.24;
const COLUMN_BASE_H = 0.22;
const COLUMN_CAP_H = 0.18;
const PLINTH_H = 0.6;
const PORTICO_DEPTH = 7.0;
const PORTICO_ARCH_FRONT = PORTICO_DEPTH - 0.22;
const PEDIMENT_W = 16.2;
const PEDIMENT_RISE = 2.1;
const SIGN_PLAQUE_W = 5.4;
const IRON = mat('#2a2d2a', 'satin');
const IRON_BAR_W = 0.02;
const IRON_BAR_SPACING = 0.12;
const IRON_RAIL_H = 0.96;
const HERITAGE_SIDE_RETURN = 2.5;
const WING_FLOOR_H = 3.55;
const WING_BALCONY_D = 1.15;
const WING_WINDOW_BAY = 4.6;
const WING_WALL = '#e8e7e0';
const WING_GLAZING = mat('#536c72', 'glass');

function ring(g, P, out, inn, y, h, color) {
  const v = Q => Q.map(p => new THREE.Vector2(p.x, -p.z));
  const s = new THREE.Shape(v(offsetOutline(P, out))); s.holes.push(new THREE.Path(v(offsetOutline(P, inn))));
  const geo = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); geo.translate(0, y, 0);
  const m = new THREE.Mesh(geo, typeof color === 'string' ? mat(color) : color); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}

function addIronRail(g, width, y, z) {
  box(g, width, 0.048, 0.055, IRON, 0, y + IRON_RAIL_H - 0.048, z);
  box(g, width, 0.028, 0.032, IRON, 0, y + 0.09, z);
  const count = Math.max(1, Math.round(width / IRON_BAR_SPACING));
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * width;
    box(g, IRON_BAR_W, IRON_RAIL_H - 0.11, IRON_BAR_W, IRON, x, y + 0.07, z);
  }
}

function addVerandahRails(g, outline, y) {
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const dx = b.x - a.x, dz = b.z - a.z;
    const width = Math.hypot(dx, dz);
    if (width < 0.5) continue;
    const rail = new THREE.Group();
    rail.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    rail.rotation.y = Math.atan2(-dz, dx);
    addIronRail(rail, width, y, 0);
    g.add(rail);
  }
}

function addFacade(g, outline, storeys) {
  // Offset the outline once to determine which way each wall faces, for either winding.
  const outer = offsetOutline(outline, 0.25);
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const a = outline[i], b = outline[j];
    const dx = b.x - a.x, dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (length < 3) continue;
    const x = (a.x + b.x) / 2, z = (a.z + b.z) / 2;
    let nx = -dz / length, nz = dx / length;
    if (nx * (outer[i].x - a.x) + nz * (outer[i].z - a.z) < 0) {
      nx = -nx;
      nz = -nz;
    }
    const wall = new THREE.Group();
    wall.position.set(x, 0, z);
    wall.rotation.y = Math.atan2(nx, nz);
    g.add(wall);
    const bays = Math.max(1, Math.floor(length / BAY_W));
    for (let floor = 0; floor < storeys; floor++) {
      const sill = 1.36 + floor * FLOOR_H;
      for (let bay = 0; bay < bays; bay++) {
        const u = ((bay + 0.5) / bays - 0.5) * length;
        box(wall, 1.38, 2.24, 0.14, TRIM, u, sill - 0.06, 0.07);
        box(wall, 1.12, 1.98, 0.05, GLASS, u, sill + 0.07, 0.16);
        box(wall, 0.045, 1.98, 0.045, TRIM, u, sill + 0.07, 0.19);
        box(wall, 1.12, 0.045, 0.045, TRIM, u, sill + 1.06, 0.19);
        box(wall, 1.55, 0.11, 0.25, TRIM, u, sill - 0.1, 0.13);
        for (const side of [-1, 1]) {
          const shutter = u + side * 0.94;
          box(wall, 0.46, 2.05, 0.1, SHUTTER, shutter, sill, 0.065);
          // Street-level shutters have extra relief. Upper floors use a simpler profile.
          for (const height of floor === 0 ? [0.38, 0.93, 1.48] : []) {
            box(wall, 0.35, 0.055, 0.025, LOUVRE, shutter, sill + height, 0.125);
          }
        }
      }
    }
  }
}

function addEntryPlanter(g, x) {
  cyl(g, 0.28, 0.37, 0.53, '#925d45', x, 0.60, 5.3, 12);
  cyl(g, 0.36, 0.38, 0.08, '#ab7658', x, 1.09, 5.3, 12);
  for (let i = 0; i < 7; i++) {
    const angle = i * Math.PI * 2 / 7;
    const leaf = ball(g, 0.29, i % 2 ? '#486b39' : '#648448',
      x + Math.cos(angle) * 0.22, 1.38 + (i % 3) * 0.08, 5.3 + Math.sin(angle) * 0.22,
      1.5, 0.22, 0.52, 8);
    leaf.rotation.y = -angle;
    leaf.rotation.z = 0.38;
  }
}

// The Victoria Parade portico has three open masonry arches under the balcony.
function addPorticoArch(g, x, radius) {
  const halfBay = 1.88;
  const spring = 2.27;
  const top = PLINTH_H + FLOOR_H;
  const front = PORTICO_ARCH_FRONT;
  const shape = new THREE.Shape();
  shape.moveTo(-halfBay, 0.6);
  shape.lineTo(-radius, 0.6);
  shape.lineTo(-radius, spring);
  shape.absarc(0, spring, radius, Math.PI, 0, true);
  shape.lineTo(radius, 0.6);
  shape.lineTo(halfBay, 0.6);
  shape.lineTo(halfBay, top);
  shape.lineTo(-halfBay, top);
  shape.closePath();
  const arch = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.56, bevelEnabled: false, curveSegments: 16 }),
    mat(WALL)
  );
  arch.position.set(x, 0, front - 0.56);
  arch.castShadow = arch.receiveShadow = true;
  g.add(arch);

  const trim = new THREE.Mesh(new THREE.RingGeometry(radius, radius + 0.16, 32, 1, 0, Math.PI), mat(TRIM));
  trim.position.set(x, spring, front + 0.025);
  trim.receiveShadow = true;
  g.add(trim);
  for (const side of [-1, 1]) {
    box(g, 0.16, spring - 0.6, 0.055, TRIM, x + side * (radius + 0.08), 0.6, front);
    box(g, 0.32, 0.11, 0.09, TRIM, x + side * (radius + 0.08), spring - 0.1, front);
  }
}

function heritageBlock(g, outline, storeys) {
  slab(g, outline, PLINTH_H, FLOOR_H, WALL);
  if (storeys > 1) slab(g, outline, PLINTH_H + FLOOR_H, (storeys - 1) * FLOOR_H, UPPER_STUCCO);
  addFacade(g, outline, storeys);
}

function classicalColumn(g, x, z, y, height, radius = COLUMN_R) {
  box(g, radius * 2.7, COLUMN_BASE_H, radius * 2.7, TRIM, x, y, z);
  cyl(g, radius * 0.92, radius, height - COLUMN_BASE_H - COLUMN_CAP_H, WALL,
    x, y + COLUMN_BASE_H, z, 12);
  cyl(g, radius * 1.25, radius * 1.06, COLUMN_CAP_H, TRIM,
    x, y + height - COLUMN_CAP_H, z, 12);
}

function verandah(g, P, n) {
  // deep verandahs on every floor: a floor deck, a rail and white columns every 3.6 m
  for (let f = 1; f < n; f++) {
    const y = PLINTH_H + f * FLOOR_H;
    ring(g, P, VERANDAH_DEPTH, 0, y - 0.3, 0.3, WALL);
    addVerandahRails(g, offsetOutline(P, VERANDAH_DEPTH - 0.14), y);
  }
  const B = offsetOutline(P, VERANDAH_DEPTH - 0.25);
  for (let i = 0; i < B.length; i++) {
    const a = B[i], b = B[(i + 1) % B.length], L = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.round(L / BAY_W));
    for (let s = 0; s < k; s++) {
      const t = s / k;
      const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      for (let f = 0; f < n; f++) {
        const height = FLOOR_H - (f < n - 1 ? 0.30 : 0);
        classicalColumn(g, x, z, PLINTH_H + f * FLOOR_H, height);
      }
    }
  }
}

// Clip the traced hotel footprint along the two joins behind the heritage front.
function clipOutline(outline, distance) {
  const result = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    const da = distance(a);
    const db = distance(b);
    if (da >= 0) result.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      result.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    }
  }
  return result;
}

function splitFootprint(outline, entrance) {
  const cos = Math.cos(entrance.yaw), sin = Math.sin(entrance.yaw);
  const along = p => (p.x - entrance.x) * cos - (p.z - entrance.z) * sin;
  const half = entrance.frontage / 2 + HERITAGE_SIDE_RETURN;
  return {
    heritage: clipOutline(clipOutline(outline, p => along(p) + half), p => half - along(p)),
    leftJoin: p => -half - along(p),
    rightJoin: p => along(p) - half,
  };
}

function modernFacade(g, outline, storeys, distanceFromJoin) {
  const outer = offsetOutline(outline, 0.18);
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const dx = b.x - a.x, dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    const atJoin = Math.abs(distanceFromJoin(a)) < 0.05 && Math.abs(distanceFromJoin(b)) < 0.05;
    if (length < 3 || atJoin) continue;
    const normal = Math.sign(-dz * (outer[i].x - a.x) + dx * (outer[i].z - a.z)) || 1;
    const wall = new THREE.Group();
    wall.position.set((a.x + b.x) / 2, 0, (a.z + b.z) / 2);
    wall.rotation.y = Math.atan2(-dz * normal, dx * normal);
    g.add(wall);
    const bays = Math.max(1, Math.round(length / WING_WINDOW_BAY));
    for (let f = 0; f < storeys; f++) {
      const y = PLINTH_H + f * WING_FLOOR_H;
      const span = length - 0.8;
      box(wall, span, 1.95, 0.09, WING_GLAZING, 0, y + 0.78, 0.045);
      for (let bay = 1; bay < bays; bay++) {
        const x = (bay / bays - 0.5) * span;
        box(wall, 0.10, 1.98, 0.14, WING_WALL, x, y + 0.77, 0.075);
      }
      if (f === 0 || length < 9) continue;
      box(wall, span, 0.2, WING_BALCONY_D, WING_WALL, 0, y - 0.13, WING_BALCONY_D / 2);
      box(wall, span, 0.62, 0.07, WING_GLAZING, 0, y + 0.12, WING_BALCONY_D - 0.08);
      box(wall, span, 0.065, 0.115, TRIM, 0, y + 0.74, WING_BALCONY_D - 0.08);
    }
  }
}

function wings(g, outline, joins, storeys) {
  for (const join of joins) {
    const footprint = clipOutline(outline, join);
    if (footprint.length < 3) continue;
    const wing = group('modern-wing');
    const height = storeys * WING_FLOOR_H;
    slab(wing, footprint, 0, PLINTH_H, TRIM);
    slab(wing, footprint, PLINTH_H, height, WING_WALL);
    modernFacade(wing, footprint, storeys, join);
    const eaves = PLINTH_H + height;
    slab(wing, offsetOutline(footprint, 0.38), eaves, 0.24, WING_WALL);
    for (const r of coverRects(footprint, 8)) {
      const panel = hip(wing, r.w + 0.52, r.d + 0.52, 1.1, ROOF, eaves + 0.24, 0.7, r.x, r.z);
      panel.rotation.y = r.yaw;
    }
    g.add(wing);
  }
}

function heritageRoofPanels(g, P, eaves) {
  for (const r of coverRects(P)) {
    const m = hip(g, r.w + 0.55, r.d + 0.55, Math.min(HERITAGE_ROOF_RISE, Math.min(r.w, r.d) * HERITAGE_HIP_SLOPE), ROOF, eaves + 0.35, 0.6, r.x, r.z);
    m.rotation.y = r.yaw;
  }
}

function roof(g, P, eaves) {
  // A low metal roof sits behind the verandah parapet.
  ring(g, P, VERANDAH_DEPTH + 0.51, VERANDAH_DEPTH - 0.12, eaves - 0.16, 0.16, EAVE_BAND);
  slab(g, offsetOutline(P, VERANDAH_DEPTH + 0.6), eaves, 0.35, WALL);
  ring(g, P, VERANDAH_DEPTH + 0.57, VERANDAH_DEPTH + 0.30, eaves + 0.35, PARAPET_H, WALL);
  ring(g, P, VERANDAH_DEPTH + 0.62, VERANDAH_DEPTH + 0.25, eaves + 0.35 + PARAPET_H, 0.09, TRIM);
  heritageRoofPanels(g, P, eaves);
}

function segmentalPanel(g, width, rise, height, depth, y, z, colour) {
  const outline = new THREE.Shape();
  outline.moveTo(-width / 2, 0);
  outline.quadraticCurveTo(0, rise * 2, width / 2, 0);
  outline.lineTo(width / 2, -height);
  outline.lineTo(-width / 2, -height);
  outline.closePath();
  const panel = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: 24 }),
    mat(colour)
  );
  panel.position.set(0, y, z - depth);
  panel.castShadow = panel.receiveShadow = true;
  g.add(panel);
}

function signage(g, name, storeys, eaves) {
  if (storeys === 1) {
    signBoard(g, name.toUpperCase(), 8.1, 0.38, 0, 4.66, PORTICO_DEPTH, 0, WALL, '#34464a');
    return;
  }
  const y = eaves + PEDIMENT_RISE + 0.48;
  const z = VERANDAH_DEPTH + 0.64;
  segmentalPanel(g, SIGN_PLAQUE_W, 0.52, 0.9, 0.52, y, z, TRIM);
  segmentalPanel(g, SIGN_PLAQUE_W - 0.28, 0.37, 0.76, 0.30, y - 0.06, z + 0.03, WALL);
  const text = name.toUpperCase();
  if (text === 'GRAND PACIFIC HOTEL') {
    signBoard(g, 'GRAND', 2.15, 0.36, 0, y - 0.11, z + 0.077, 0, WALL, '#34464a');
    signBoard(g, 'PACIFIC HOTEL', 3.75, 0.38, 0, y - 0.55, z + 0.077, 0, WALL, '#34464a');
  } else {
    signBoard(g, text, 4.65, 0.46, 0, y - 0.40, z + 0.077, 0, WALL, '#34464a');
  }
}

function portico(g, entrance, n, eaves, name) {
  const e = group('heritage-portico');
  e.position.set(entrance.x, 0, entrance.z);
  e.rotation.y = entrance.yaw;
  g.add(e);
  box(e, 12, PLINTH_H, PORTICO_DEPTH, TRIM, 0, 0, PORTICO_DEPTH / 2);
  for (let step = 0; step < 3; step++) {
    box(e, 5.6, (3 - step) * 0.15, 0.32, TRIM, 0, 0, 7.16 + step * 0.32);
  }
  addEntryPlanter(e, -4.3);
  addEntryPlanter(e, 4.3);
  for (const x of [-3.76, 0, 3.76]) addPorticoArch(e, x, x === 0 ? 1.43 : 1.32);
  for (const x of [-5.54, 5.54]) {
    box(e, 0.58, 0.33, 6.28, WALL, x, 4.67, 3.14);
    box(e, 0.58, 4.07, 0.58, WALL, x, 0.6, 3.1);
  }
  const balcony = PLINTH_H + FLOOR_H + 0.42;
  box(e, 12.15, 0.42, PORTICO_DEPTH + 0.24, WALL, 0, PLINTH_H + FLOOR_H, PORTICO_DEPTH / 2);
  box(e, 12.32, 0.11, PORTICO_DEPTH + 0.38, TRIM, 0, balcony - 0.14, PORTICO_DEPTH / 2);
  addIronRail(e, 11.9, balcony, PORTICO_DEPTH);
  for (const x of [-5.88, 5.88]) {
    const side = group('balcony-return');
    side.position.set(x, 0, (VERANDAH_DEPTH + PORTICO_DEPTH) / 2);
    side.rotation.y = Math.PI / 2;
    addIronRail(side, PORTICO_DEPTH - VERANDAH_DEPTH, balcony, 0);
    e.add(side);
  }
  if (n > 1) {
    const front = VERANDAH_DEPTH + 0.61;
    segmentalPanel(e, PEDIMENT_W, PEDIMENT_RISE, 0.18, 0.67, eaves + 0.2, front, TRIM);
    segmentalPanel(e, PEDIMENT_W - 0.50, PEDIMENT_RISE - 0.20, 0.10, 0.42,
      eaves + 0.23, front + 0.035, WALL);
    box(e, PEDIMENT_W + 0.46, 0.15, 0.28, TRIM, 0, eaves + 0.08, front - 0.06);
    for (const x of [-5.5, 5.5]) {
      classicalColumn(e, x, VERANDAH_DEPTH - 0.12, balcony, eaves - balcony, 0.19);
    }
  }
  signage(e, name, n, eaves);
  box(e, 3.2, 3.2, 0.12, mat('#3b2a1e'), 0, 0.6, 0.3);                         // the front door
}

export function build({ outline = null, storeys = 2, w = 80, d = 30, name = 'Hotel', entrance = null } = {}) {
  const g = group(meta.name);
  const P = outline && outline.length >= 3 ? outline : rectOutline(w, d);
  const n = Math.max(1, Math.min(storeys, 3));

  const split = entrance?.frontage ? splitFootprint(P, entrance) : null;
  const H = split && split.heritage.length >= 3 ? split.heritage : P;
  slab(g, offsetOutline(H, VERANDAH_DEPTH), 0, PLINTH_H, PLINTH).name = 'heritage-verandah-base';
  heritageBlock(g, H, n);
  const eaves = PLINTH_H + n * FLOOR_H;
  verandah(g, H, n);
  roof(g, H, eaves);
  if (H !== P) wings(g, P, [split.leftJoin, split.rightJoin], n);
  if (entrance) portico(g, entrance, n, eaves, name);
  return g;
}
