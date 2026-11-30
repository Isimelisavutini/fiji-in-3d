import * as THREE from '../../../../../../../../../city/shared/three.js';
import { createTappooArchitecture } from './architecture.js';

import { fitMallToBlock } from './site.js';

export const ROOF_HEIGHT = 22.4;
export const SAIL_HEIGHT = 30.4;

export function buildTappooCity(site) {
  const { buildingGroup } = createTappooArchitecture(THREE);
  buildingGroup.name = 'tappoo-city';
  // Align the long facade with the parcel and face the glazed atrium southwest.
  let yaw = site.yaw + (site.w < site.d ? Math.PI / 2 : 0);
  if (Math.sin(yaw) * -0.55 + Math.cos(yaw) * 0.83 < 0) yaw += Math.PI;
  fitMallToBlock(buildingGroup, yaw);
  buildingGroup.position.y = site.y ?? 0;
  return buildingGroup;
}
