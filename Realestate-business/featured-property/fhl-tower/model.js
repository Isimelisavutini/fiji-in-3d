import * as THREE from '../../../city/shared/three.js';
import {
  createFhlTowerArchitecture,
  FHL_GORDON_THURSTON_CORNER,
  FHL_TOWER_HEIGHT,
  FHL_TOWER_OSM_INDEX,
  FHL_TOWER_STOREYS,
} from './architecture.js';

export { FHL_TOWER_HEIGHT, FHL_TOWER_OSM_INDEX, FHL_TOWER_STOREYS };

export function buildFhlTower(site) {
  const { buildingGroup } = createFhlTowerArchitecture(THREE);
  buildingGroup.name = 'fhl-tower';

  // Local curved entrance corner sits around (-5.8, +14.3), facing roughly (-0.35, +0.94).
  // Orient that curved corner prow toward the Gordon St & Thurston St intersection.
  const toCornerX = FHL_GORDON_THURSTON_CORNER.x - site.x;
  const toCornerZ = FHL_GORDON_THURSTON_CORNER.z - site.z;
  const targetYaw = Math.atan2(toCornerX, toCornerZ);
  const localProwAngle = Math.atan2(-5.8, 14.3);
  const yaw = targetYaw - localProwAngle;

  // Scale horizontally to fit cleanly inside the cleared OSM parcel while preserving real 62.04 m height.
  const box = new THREE.Box3().setFromObject(buildingGroup);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const availW = Math.max(12, Math.min(site.w, site.d) * 0.94);
  const availL = Math.max(16, Math.max(site.w, site.d) * 0.94);
  const scaleXZ = Math.min(availL / size.x, availW / size.z, 1);

  const wrapper = new THREE.Group();
  wrapper.name = 'fhl-tower-site';

  // Center the architecture horizontally on its parcel origin before scaling & rotating.
  buildingGroup.position.set(-center.x * scaleXZ, 0, -center.z * scaleXZ);
  buildingGroup.scale.set(scaleXZ, 1, scaleXZ);
  wrapper.add(buildingGroup);

  // Concrete plinth skirt so the tower never floats on sloped Suva DEM terrain.
  const baseDrop = (site.y ?? 0) - (site.y0 ?? (site.y ?? 0));
  if (baseDrop > 0.05) {
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(size.x * scaleXZ * 0.92, baseDrop + 0.4, size.z * scaleXZ * 0.92),
      new THREE.MeshStandardMaterial({ color: 0x3b4248, roughness: 0.92 }),
    );
    skirt.position.set(0, -(baseDrop + 0.4) / 2 + 0.05, 0);
    skirt.receiveShadow = true;
    wrapper.add(skirt);
  }

  wrapper.rotation.y = yaw;
  wrapper.position.set(site.x, site.y ?? 0, site.z);
  return wrapper;
}
