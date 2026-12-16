/*
  The coconut palm rows along Victoria Parade (Grand Pacific Hotel side) and Constitution Avenue
  (Government Buildings side): upright, all of a height, in one straight evenly spaced line each
  (positions from edges.js).
*/
import * as coconutPalm from '../../../../../../../../../../city/trees/coconut-palm/coconut-palm.js';
import { avenueEdges } from './edges.js';

export function buildPalms(root, map) {
  const { palms } = avenueEdges(map);
  palms.forEach((p, i) => {
    const t = coconutPalm.build({ seed: 31 + i, scale: 1.1, upright: true });
    t.position.set(p.x, 0, p.z); t.rotation.y = i * 2.4; root.add(t);
  });
  return palms.length;
}
