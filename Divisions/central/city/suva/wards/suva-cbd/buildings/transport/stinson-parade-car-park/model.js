/*
  The multi-storey car park at the corner of Stinson Parade and Central Street, Suva, with the Suva
  Handicraft Market on its ground floor. Drawn from the user's street photos and sketch (Dec 2026);
  every part is in parts/building.js. blocks/stinson-parade-handicraft/site.js puts it on its lot.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { buildDeck } from './parts/building.js';

export const meta = { id: 'stinson-parade-car-park', name: 'Stinson Parade car park (Suva Handicraft Market)', storeys: 5, size: [49.2, 39] };

export function build() {
  const g = new THREE.Group(); g.name = meta.name;
  buildDeck(g);
  return g;
}
