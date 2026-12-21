/*
  TappooCity in the city game. It is the very same model as the 3D showcase (architecture.js):
  the creekside glass atrium between the curved sails, the stepped silver sail wall on the street
  side, the louvred side facades, the signs and the corner cafe. Nothing is redrawn here.

  The showcase model is 38 m x 22 m. In the city it is scaled evenly (so it looks exactly like the
  showcase) until it fills its OpenStreetMap footprint, turned to lie along the block, with its
  creekside atrium facing Nubukalou Creek. Its windows, louvre uplights and signs light up at dusk
  and at night like they do in the showcase.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { createTappooArchitecture } from './architecture.js';
import { footprintFrame } from './frame.js';
import { getTimeOfDay, onTimeOfDayChange, timeOfDayProfile } from '../../../../../../../../../city/world/time-of-day.js';

// The showcase model's own measurements (architecture.js), in its metres.
const SHOWCASE_ROOF = 22.4;
const SHOWCASE_TOP = 30.4;                          // top of the tallest sail
// Even scale that fits the whole model, canopies and sails included (45.8 m x 29.8 m), into the
// 71 m x 37.5 m OSM footprint (building 3898 in the Suva map). Its depth sets the scale, which also
// gives the mall about its real height.
export const SCALE = 1.26;
export const ROOF_HEIGHT = SHOWCASE_ROOF * SCALE;   // 28.2 m
export const SAIL_HEIGHT = SHOWCASE_TOP * SCALE;    // 38.3 m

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
  const fr = footprintFrame(site.P);
  // local +x along the long side; the atrium (+z) faces the creek
  const flip = fr.toLocal(...CREEK).z < 0 ? Math.PI : 0;
  const outer = new THREE.Group();
  outer.name = 'tappoo-city-site';
  outer.add(g);
  outer.scale.setScalar(SCALE);
  outer.rotation.y = fr.yaw + flip;
  outer.position.set(fr.x, site.y ?? 0, fr.z);
  return outer;
}
