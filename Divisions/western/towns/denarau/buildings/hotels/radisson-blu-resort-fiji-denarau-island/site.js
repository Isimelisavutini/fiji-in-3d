import { batch } from '../../../../../../../city/shared/batch.js';
import { terrain } from '../../../../../../../city/world/terrain/heights.js';
import { build } from './model.js';

// Metre coordinates in the city projection, aligned to the mapped resort wings.
const X = -112978;
const Z = -40280;

export function isRadissonFootprint({ p }) {
  let x = 0, z = 0;
  for (let i = 0; i < p.length; i += 2) {
    x += p[i] - X;
    z += p[i + 1] - Z;
  }
  x /= p.length / 2;
  z /= p.length / 2;
  return x >= -70 && x <= 78 && z >= -80 && z <= 78;
}

export function buildRadissonBlu(scene) {
  const model = build();
  model.position.set(X, terrain.ground(X, Z), Z);
  const resort = batch(model, 'radisson-blu-denarau');
  scene.add(resort);
  return resort;
}
