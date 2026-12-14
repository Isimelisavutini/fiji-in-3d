/*
  Blu Bar & Grill & Beachfront Pavilion: clustered sawtooth/multi-gable dark charcoal shingled
  pavilion with glazed triangular clerestories, wide wrap-around white canopy eaves, turquoise
  poolside/swim-up bar counter, and the adjacent white-roofed beachfront event pavilion.
*/
import { box, cyl, gable, group, windows } from '../../../../../../../../city/shared/parts.js';
import {
  M_CANVAS, M_DECK, M_GLASS_WARM, M_PLINTH, M_ROOF, M_TIMBER, M_TRIM, M_TURQUOISE, M_WALL,
} from '../shared/materials.js';

export function buildBluBarAndGrill(root) {
  const pav = group('Beachfront dining pavilion');
  pav.position.set(-86, 0, 26);
  pav.rotation.y = 0.08;
  root.add(pav);

  box(pav, 30, 0.65, 22, M_PLINTH, 0, -0.65, 0);
  box(pav, 30, 0.22, 22, M_DECK, 0, 0, 0);

  box(pav, 31, 0.28, 23, M_WALL, 0, 3.85, 0);
  for (const x of [-14.2, -7.1, 0, 7.1, 14.2]) {
    for (const z of [-10.2, 10.2]) cyl(pav, 0.18, 0.18, 3.65, M_WALL, x, 0.22, z, 8);
  }

  box(pav, 19, 3.6, 13, M_WALL, 1.0, 0.22, 0);
  windows(pav, { across: 4, rows: 1, w: 3.4, h: 2.5, gapX: 1.0, gapY: 0, y0: 0.85, face: 0, at: 6.5, color: M_GLASS_WARM, frame: M_TRIM });
  windows(pav, { across: 4, rows: 1, w: 3.4, h: 2.5, gapX: 1.0, gapY: 0, y0: 0.85, face: 2, at: 6.5, color: M_GLASS_WARM, frame: M_TRIM });
  windows(pav, { across: 3, rows: 1, w: 3.2, h: 2.5, gapX: 0.9, gapY: 0, y0: 0.85, face: 3, at: 9.5, color: M_GLASS_WARM, frame: M_TRIM });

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
    for (const end of [-1, 1]) {
      box(pk, 0.16, pr * 0.55, pd * 0.58, M_GLASS_WARM, end * (pw / 2 + 0.08), 0.12, 0);
      box(pk, 0.22, 0.12, pd * 0.62, M_TIMBER, end * (pw / 2 + 0.12), pr * 0.32, 0);
    }
  }

  // White-plastered poolside/swim-up bar counter with bright turquoise tile accent.
  box(pav, 9.5, 1.15, 1.4, M_WALL, 10.5, 0.22, -9.2);
  box(pav, 9.5, 0.52, 0.14, M_TURQUOISE, 10.5, 0.38, -9.92);

  // Adjacent white-roofed open-sided beachfront pavilion on the sandy promenade.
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
