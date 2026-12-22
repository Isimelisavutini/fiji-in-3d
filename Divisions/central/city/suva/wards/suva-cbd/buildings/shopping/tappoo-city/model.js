/*
  TappooCity in the city game. It is the very same model as the 3D showcase (architecture.js):
  the creekside glass atrium between the curved sails, the stepped silver sail wall on the street
  side, the louvred side facades, the signs and the corner cafe. Nothing is redrawn here.

  The showcase model is 38 m x 22 m. In the city it is enlarged to fill its whole block (see LOT),
  with its creekside atrium facing Nubukalou Creek. Its windows, louvre uplights and signs light up at dusk
  and at night like they do in the showcase.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { createTappooArchitecture } from './architecture.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../city/graphics/time-of-day.js';

// The showcase model's own measurements (architecture.js), in its metres.
const SHOWCASE_ROOF = 22.4;
const SHOWCASE_TOP = 30.4;                          // top of the tallest sail
// The mall fills its whole block, from Scott Street to Thomson Street and from Usher Street to
// the creek walk, as on the satellite view. LOT is the largest rectangle that fits inside the
// block's usable frontage (site.js), in map metres: centre, long side, short side and the
// direction of the long side. The showcase model (45.8 m x 29.8 m with its sails and canopies)
// is stretched along its length to fill it and scaled evenly across, so its storeys keep the
// showcase's proportions.
export const LOT = { x: -1006, z: -293, L: 77, D: 40, angle: 35 * Math.PI / 180 };
const MODEL_L = 45.8, MODEL_D = 29.8;
export const SCALE = LOT.D / MODEL_D;               // 1.34 across and up
export const STRETCH = LOT.L / MODEL_L;             // 1.68 along the block
export const ROOF_HEIGHT = SHOWCASE_ROOF * SCALE;   // 30.1 m
export const SAIL_HEIGHT = SHOWCASE_TOP * SCALE;    // 40.8 m

// a point on the creek walk beside the mall, in map metres
const CREEK = [-1025, -280];

// The model is made once; each build is a copy sharing its geometry and materials, so one
// time-of-day listener lights every copy.
let template = null;
function showcaseModel() {
  if (template) return template;
  const arch = createTappooArchitecture(THREE);
  const g = arch.buildingGroup;
  g.name = 'tappoo-city';
  // The showcase's interior point lights are for its close-up night views; in the city they would
  // add a light to every material on screen, so the glowing materials carry the night look alone.
  for (const light of arch.interiorPointLights) light.removeFromParent();
  g.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    if (o.material === arch.matTealGlass) o.name = 'tappoo-glass';
    if (o.material === arch.matSignage) o.name = 'sign: TAPPOOCITY';
  });
  // Centre the model's full extent (sails and canopies too) on its origin.
  const mid = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
  g.position.set(-mid.x, 0, -mid.z);

  // Night glow, using the showcase's own formula for its time-of-day lighting.
  const glow = minutes => {
    const p = timeOfDayProfile(minutes);
    const k = THREE.MathUtils.clamp(p.night * 1.15 + p.warmth * 0.35, 0, 1.2);
    arch.matInteriorGlow.emissiveIntensity = 0.12 + k * 2.1;
    arch.matCafeGlow.emissiveIntensity = 0.22 + k * 1.9;
    arch.matLouverUplight.emissiveIntensity = k * 2.2;
    arch.matSignage.emissiveIntensity = 0.08 + k * 1.25;
    arch.matTealGlass.opacity = THREE.MathUtils.lerp(0.60, 0.40, Math.min(k, 1));
  };
  glow(getTimeOfDay());
  onTimeOfDayChange(glow);
  template = g;
  return g;
}

export function buildTappooCity(site) {
  const g = showcaseModel().clone();
  const ux = Math.cos(LOT.angle), uz = Math.sin(LOT.angle);
  // local +x along the block; the atrium (+z) faces the creek
  const creekZ = -(CREEK[0] - LOT.x) * uz + (CREEK[1] - LOT.z) * ux;
  const flip = creekZ < 0 ? Math.PI : 0;
  const outer = new THREE.Group();
  outer.name = 'tappoo-city-site';
  outer.add(g);
  outer.scale.set(STRETCH, SCALE, SCALE);
  outer.rotation.y = -LOT.angle + flip;
  outer.position.set(LOT.x, site.y ?? 0, LOT.z);
  return outer;
}
