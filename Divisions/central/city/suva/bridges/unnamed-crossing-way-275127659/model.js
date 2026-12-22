/*
  The Stinson Parade bridge, Suva: the curved concrete road bridge over the mouth of Nabukalou Creek,
  between the Village 6 Cinemas side and the Suva Market. From the user's photos (Street View 2019 to
  2024 and one satellite view). Its parts are one file each in parts/; path.js holds the curve.
    walls         run a little past the deck, further on the harbour side at the market end
    guard rails   green, carry on from the walls on three of the four corners
  Estimates: pier positions and shapes under water, wall heights, light spacing.
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { LENGTH, HALF } from './path.js';
import { buildDeck } from './parts/deck.js';
import { buildParapets } from './parts/parapet.js';
import { buildGuardRails } from './parts/guard-rail.js';
import { streetLight, trafficLights, warningSigns } from './parts/street-furniture.js';

export const meta = { id: 'stinson-parade-bridge', name: 'Stinson Parade bridge', osmWayId: 275127659 };
export const SIGNALS_AT = LENGTH + 11;

/* the bridge in map coordinates; `glow` is the street lights' lamp material */
export function build({ look, glow }) {
  const root = new THREE.Group(); root.name = meta.name;
  const deck = buildDeck(root, look), L = LENGTH;
  const wall = buildParapets(root, [{ side: -1, s0: 0, s1: L + 6 }, { side: 1, s0: -6, s1: L + 1.5 }]);
  const posts = buildGuardRails(root, [{ side: -1, s0: L + 6.1, s1: L + 32 }, { side: 1, s0: L + 1.6, s1: L + 24 }, { side: 1, s0: -16, s1: -6.1 }]);
  const lights = [-14, L * 0.4, L + 13, L + 33];
  for (const s of lights) root.add(streetLight(s, HALF + (s > 0 && s < L ? 0.55 : 0.6), glow));
  trafficLights(root, SIGNALS_AT);
  warningSigns(root, [[1, -HALF + 0.3], [-4.5, HALF - 0.3]]);
  return { root, ...deck, wall, posts, lights: lights.length };
}
export const model = { meta, build };
