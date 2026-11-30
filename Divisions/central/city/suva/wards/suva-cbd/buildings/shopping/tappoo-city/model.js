import * as THREE from '../../../../../../../../../city/shared/three.js';
import { createTappooArchitecture } from './architecture.js';

export const ROOF_HEIGHT = 22.4;
export const SAIL_HEIGHT = 30.4;

export function buildTappooCity(site) {
  const { buildingGroup } = createTappooArchitecture(THREE);
  buildingGroup.name = 'tappoo-city';
  // Align the long facade with the parcel and face the glazed atrium southwest.
  let yaw = site.yaw + (site.w < site.d ? Math.PI / 2 : 0);
  if (Math.sin(yaw) * -0.55 + Math.cos(yaw) * 0.83 < 0) yaw += Math.PI;
  const size = new THREE.Box3().setFromObject(buildingGroup).getSize(new THREE.Vector3());
  const scale = Math.min(Math.max(site.w, site.d) / size.x, Math.min(site.w, site.d) / size.z);
  buildingGroup.scale.setScalar(scale);
  buildingGroup.rotation.y = yaw;
  buildingGroup.position.set(site.x, site.y ?? 0, site.z);
  return buildingGroup;
}
