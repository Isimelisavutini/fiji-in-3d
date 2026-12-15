import * as THREE from '../../../city/shared/three.js';
import {
  createFhlTowerArchitecture,
  FHL_TOWER_HEIGHT,
  FHL_TOWER_OSM_INDEX,
  FHL_TOWER_SITE_CENTER,
  FHL_TOWER_STOREYS,
  FHL_TOWER_YAW,
} from './architecture.js';

export { FHL_TOWER_HEIGHT, FHL_TOWER_OSM_INDEX, FHL_TOWER_SITE_CENTER, FHL_TOWER_STOREYS, FHL_TOWER_YAW };

export function buildFhlTower(site) {
  const { buildingGroup } = createFhlTowerArchitecture(THREE);
  buildingGroup.name = 'fhl-tower';

  // architecture.js is authored in exact 1:1 world metres anchored at FHL_TOWER_SITE_CENTER
  // spanning from the Gordon St / Thurston St corner all the way back to Gorrie Street.
  const box = new THREE.Box3().setFromObject(buildingGroup);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  const wrapper = new THREE.Group();
  wrapper.name = 'fhl-tower-site';
  wrapper.add(buildingGroup);

  // Concrete plinth skirt so the tower never floats on sloped Suva DEM terrain.
  const baseDrop = (site.y ?? 0) - (site.y0 ?? (site.y ?? 0));
  if (baseDrop > 0.05) {
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(size.x * 0.9, baseDrop + 0.4, size.z * 0.65),
      new THREE.MeshStandardMaterial({ color: 0x3b4248, roughness: 0.92 }),
    );
    skirt.position.set(center.x, -(baseDrop + 0.4) / 2 + 0.05, -4.0);
    skirt.receiveShadow = true;
    wrapper.add(skirt);
  }

  wrapper.rotation.y = FHL_TOWER_YAW;
  wrapper.position.set(FHL_TOWER_SITE_CENTER.x, site.y ?? 0, FHL_TOWER_SITE_CENTER.z);
  return wrapper;
}
