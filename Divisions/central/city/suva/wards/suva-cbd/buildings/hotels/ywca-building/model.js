/*
  The YWCA building beside Sukuna Park, Suva: an exposed-concrete building of 1973, now the hotel
  De Vos on the Park (1 Central Street). Drawn from the user's four pencil sketches; every part is in
  parts/building.js. site.js puts it on its lot.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { buildYwcaBuilding } from './parts/building.js';

export const meta = { id: 'ywca-building', name: 'YWCA building (De Vos on the Park)', storeys: 7, size: [54, 32] };

export function build() {
  const g = new THREE.Group(); g.name = meta.name;
  g.userData.materials = buildYwcaBuilding(g);
  return g;
}
