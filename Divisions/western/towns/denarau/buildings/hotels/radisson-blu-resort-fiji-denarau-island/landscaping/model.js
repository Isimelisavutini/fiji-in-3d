/*
  Landscaping: coconut and royal palms along the beachfront, lagoon islands, courtyards, and
  Resort Drive frontage, plus flowering frangipani trees in courtyard gardens.
*/
import { build as palm } from '../../../../../../../../city/trees/coconut-palm/coconut-palm.js';
import { build as frangipani } from '../../../../../../../../city/trees/frangipani/frangipani.js';

const PALMS = [
  [-118, -32], [-118, -16], [-118, 28], [-115, 48], [-112, 60],
  [-82, -32], [-66, -32], [-46, -31], [-30, -31], [-3, -35],
  [-2, -15], [1, 30], [-43, 47], [-29, 44], [-12, 49],
  [13, 34], [22, 14], [60, 8], [72, 34], [68, 52],
  [71, 14], [75, 24], [-61, 10], [-48, 12],
];

const FRANGIPANIS = [
  [-34, -29], [16, -24], [-68, 42], [-34, 52], [54, 12], [68, 28], [-78, 18],
];

export function buildLandscaping(root) {
  for (const [seed, [x, z]] of PALMS.entries()) {
    const tree = palm({ seed: seed + 1 });
    tree.position.set(x, 0, z);
    root.add(tree);
  }
  for (const [seed, [x, z]] of FRANGIPANIS.entries()) {
    const tree = frangipani({ seed: seed + 101, scale: 0.95 });
    tree.position.set(x, 0, z);
    root.add(tree);
  }
}
