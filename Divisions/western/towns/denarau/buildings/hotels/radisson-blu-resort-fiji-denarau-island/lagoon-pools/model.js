/*
  Lagoon Pools: two real OpenStreetMap lagoon pool polygons with sandstone coping decks,
  sculpted sandstone rockery island with Fiji's whitewater tunnel slide & thatched Fijian bure,
  three 4-pointed white tensile shade sails, two weathered timber footbridges with river-stone
  abutments, square white poolside cabanas, patio umbrellas, and poolside sun loungers.
*/
import { ball, box, cyl, group, hip } from '../../../../../../../../city/shared/parts.js';
import { beam, cabana, copingRibbon, flatPoly, loungerRow } from '../shared/helpers.js';
import {
  M_BOULDER, M_CANVAS, M_COPING, M_DECK, M_SLIDE, M_THATCH, M_TIMBER, M_TRIM, M_UMBRELLA, M_WALL, M_WATER,
} from '../shared/materials.js';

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

function rockeryIsland(root, x, z) {
  const island = group('Poolside bure');
  island.position.set(x, 0, z);
  root.add(island);

  for (const [bx, bz, r, sy] of [
    [0, 0, 5.2, 0.55], [-3.8, -1.6, 3.4, 0.72], [3.6, -2.2, 3.0, 0.65],
    [-2.5, 3.2, 2.8, 0.55], [4.2, 1.8, 2.6, 0.50], [-4.8, 1.4, 2.2, 0.48],
  ]) {
    ball(island, r, M_BOULDER, bx, r * sy * 0.45, bz, 1.15, sy, 1.05, 8);
  }

  const slide = cyl(island, 0.85, 0.92, 4.2, M_SLIDE, -4.6, 1.35, -1.8, 10);
  slide.rotation.z = 1.15;
  slide.rotation.y = 0.35;

  cyl(island, 4.1, 4.1, 0.2, M_DECK, 1.4, 0.9, 0.6, 12);
  cyl(island, 2.1, 2.1, 1.0, M_TIMBER, 1.4, 1.1, 0.6, 12);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    cyl(island, 0.12, 0.12, 3.0, M_TIMBER, 1.4 + Math.cos(a) * 3.3, 1.1, 0.6 + Math.sin(a) * 3.3, 8);
  }
  cyl(island, 4.9, 0.18, 2.85, M_THATCH, 1.4, 4.05, 0.6, 12);
}

function shadeSail(root, x, z, radius = 6.2, height = 4.6, yaw = 0) {
  const sail = group('Lagoon shade sail');
  sail.position.set(x, 0, z);
  sail.rotation.y = yaw;
  root.add(sail);
  cyl(sail, 0.14, 0.12, height, M_WALL, 0, 0, 0, 8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    beam(sail, [0, height - 1.1, 0], [Math.cos(a) * radius * 0.82, height - 0.15, Math.sin(a) * radius * 0.82], M_WALL);
  }
  hip(sail, radius * 1.42, radius * 1.42, 1.45, M_CANVAS, height - 0.2, 0, 0, 0);
}

function lagoonBridge(root, x, z, yaw, length = 11) {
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
  for (const end of [-length / 2, length / 2]) {
    for (const side of [-1.7, 1.7]) {
      ball(br, 0.95, M_BOULDER, end, 0.35, side, 1.2, 0.65, 1.0, 7);
    }
  }
}

function patioUmbrella(root, x, z, navy = false) {
  const u = group('Patio umbrella');
  u.position.set(x, 0, z);
  root.add(u);
  cyl(u, 0.05, 0.05, 2.45, M_TRIM, 0, 0, 0, 6);
  cyl(u, 1.55, 0.08, 0.52, navy ? M_UMBRELLA : M_CANVAS, 0, 2.25, 0, 10);
}

export function buildLagoonPools(root, { pools = null } = {}) {
  const activePools = (pools && pools.length) ? pools : FALLBACK_POOLS;
  activePools.forEach((pts, i) => {
    copingRibbon(root, pts, 2.5, 0.09, M_COPING, `Lagoon deck ${i + 1}`);
    flatPoly(root, pts, 0.06, M_WATER, `Lagoon water ${i + 1}`);
  });

  rockeryIsland(root, -56, 2);

  shadeSail(root, -78, -6, 6.4, 4.7, 0.25);
  shadeSail(root, -92, -3, 5.4, 4.4, -0.15);
  shadeSail(root, -18, 24, 6.0, 4.6, 0.4);

  lagoonBridge(root, -72, 1, 0.55, 11);
  lagoonBridge(root, -36, 12, -0.35, 10.5);

  for (const [x, z, yaw] of [
    [-40, -1, 0.1], [-48, -28, 0.05], [-33, 35, -0.2],
    [2, -12, 0.05], [14, 34, -0.15],
  ]) {
    cabana(root, x, z, yaw, false);
  }

  loungerRow(root, -22, -14, 0, 4, true);
  loungerRow(root, -16, 47, Math.PI, 5, true);
  loungerRow(root, -40, 39, Math.PI, 4, true);

  for (const [ux, uz, navy] of [
    [-96, -22, false], [-91, -24, true], [-85, -26, false],
    [-68, -28, true], [-62, -29, false],
  ]) {
    patioUmbrella(root, ux, uz, navy);
  }
}
