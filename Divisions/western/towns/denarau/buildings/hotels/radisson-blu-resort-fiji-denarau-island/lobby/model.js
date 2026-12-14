/*
  Lobby Complex: open-air Fijian vaulted arrival pavilion with cylindrical tapa-banded columns
  and clerestory lantern, connected southern dining/conference wing, and poolside lounge wing.
*/
import { box, cyl, group, hip, windows } from '../../../../../../../../city/shared/parts.js';
import {
  M_DECK, M_GLASS, M_GLASS_WARM, M_PLINTH, M_ROOF, M_TIMBER, M_TRIM, M_WALL,
} from '../shared/materials.js';

export function buildLobby(root) {
  const main = group('Main lobby pavilion');
  main.position.set(44, 0, 36);
  root.add(main);

  box(main, 29, 0.7, 27, M_PLINTH, 0, -0.65, 0);
  box(main, 25, 5.6, 23, M_WALL, 0, 0.05, 0);
  windows(main, { across: 4, rows: 1, w: 4.2, h: 3.4, gapX: 1.4, gapY: 0, y0: 0.7, face: 0, at: 11.5, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 4, rows: 1, w: 4.2, h: 3.4, gapX: 1.4, gapY: 0, y0: 0.7, face: 2, at: 11.5, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 3, rows: 1, w: 4.4, h: 3.4, gapX: 1.8, gapY: 0, y0: 0.7, face: 1, at: 12.5, color: M_GLASS_WARM, frame: M_TIMBER });
  windows(main, { across: 3, rows: 1, w: 4.4, h: 3.4, gapX: 1.8, gapY: 0, y0: 0.7, face: 3, at: 12.5, color: M_GLASS_WARM, frame: M_TIMBER });

  for (const x of [-13.4, -4.5, 4.5, 13.4]) {
    for (const z of [-12.4, 12.4]) {
      cyl(main, 0.34, 0.32, 5.5, M_WALL, x, 0.05, z, 10);
      cyl(main, 0.38, 0.38, 0.55, M_TIMBER, x, 4.75, z, 10);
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
}
