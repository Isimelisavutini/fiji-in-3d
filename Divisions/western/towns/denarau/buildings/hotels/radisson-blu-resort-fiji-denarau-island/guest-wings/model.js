/*
  Guest Wings: all 12 three-storey white guest accommodation wings aligned to OpenStreetMap
  footprints (including the 3 oceanfront wings), with dark charcoal shingled gable dormers,
  rooftop solar panel arrays, recessed balconies with horizontal bar railings, vertical privacy
  louver dividers, ground-floor lanais, plinth skirts, and end-wall louvres.
*/
import { box, gable, group, hip, windows } from '../../../../../../../../city/shared/parts.js';
import {
  M_GLASS, M_PLINTH, M_ROOF, M_ROOF_SPINE, M_SOLAR, M_TRIM, M_WALL,
} from '../shared/materials.js';

// [x, z, width, depth, yaw]
export const WINGS = [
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

function guestWing(root, [x, z, w, d, yaw]) {
  const wing = group('Guest wing');
  root.add(wing);
  wing.position.set(x, 0, z);
  wing.rotation.y = yaw;

  box(wing, w + 0.3, 0.65, d + 0.3, M_PLINTH, 0, -0.65, 0);
  box(wing, w, 9.3, d, M_WALL);
  gable(wing, w, d, 1.8, M_ROOF_SPINE, 9.3, 0.45);

  for (const end of [-1, 1]) {
    windows(wing, {
      across: 2, rows: 3, w: 1.5, h: 1.4,
      gapX: 2.2, gapY: 1.6, y0: 0.95, face: end === 1 ? 1 : 3,
      at: w / 2, color: M_GLASS, frame: M_TRIM,
    });
    box(wing, 0.16, 8.9, 0.5, M_TRIM, end * (w / 2 + 0.08), 0.2, 0);
  }

  for (const side of [-1, 1]) {
    const solar = box(wing, w - 2.4, 0.1, 2.2, M_SOLAR, 0, 10.42, side * 2.1);
    solar.rotation.x = side * 0.24;

    const count = Math.floor(w / 5.5);
    windows(wing, {
      across: count, rows: 3, w: 2.5, h: 1.85,
      gapX: w / count - 2.5, gapY: 1.25, y0: 0.65, face: side === 1 ? 0 : 2,
      at: d / 2, color: M_GLASS, frame: M_TRIM,
    });

    box(wing, w - 0.8, 0.16, 1.3, M_PLINTH, 0, 0, side * (d / 2 + 0.65));

    for (let i = 0; i < count; i++) {
      const bay = (i + 0.5) * w / count - w / 2;
      hip(wing, 4.4, 3.1, 1.45, M_ROOF, 8.65, 0.18, bay, side * (d / 2 + 0.42));
      box(wing, 4.3, 0.14, 0.18, M_WALL, bay, 8.56, side * (d / 2 + 1.1));
      if (i > 0) {
        const divX = i * w / count - w / 2;
        box(wing, 0.12, 8.7, 1.05, M_TRIM, divX, 0.16, side * (d / 2 + 0.52));
      }
      for (const y of [3.1, 6.2]) {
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

export function buildGuestWings(root) {
  for (const wing of WINGS) guestWing(root, wing);
}
