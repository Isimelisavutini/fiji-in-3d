/*
  FIJI RIDGE 001: the electric 4x4 expedition SUV in deep ocean teal with the masi livery, built from
  the user's own FIJI RIDGE 001 page. Each part has its own file (body, cabin, interior/, rear, arches,
  front, wheels, snorkel, roof rack) and keeps the page's code as written.

  The page drives the car towards -x; the game's vehicles face +z, so the whole car is turned a
  quarter turn here. Like the other vehicles it sits on y = 0. It is the player's own car only (not in
  the traffic mix: one is plenty, and it is far more detailed than the traffic cars).

  userData.ridge (ridge.js) runs what the page's buttons did, fed by the game's driving: lights,
  air-suspension lift, wheels and steering wheel, the live cluster and windscreen HUD, motor sound.
*/
import * as THREE from '../../shared/three.js';
import { createContactShadowTexture } from './textures.js';
import { createScreens } from './screens.js';
import { createMaterials } from './materials.js';
import { addBody } from './body.js';
import { addCabin } from './cabin.js';
import { addFloor } from './interior/floor.js';
import { addDashboard } from './interior/dashboard.js';
import { addPedals } from './interior/pedals.js';
import { addConsole } from './interior/console.js';
import { addSteeringWheel } from './interior/steering-wheel.js';
import { addSeats } from './interior/seats.js';
import { addDoorCards } from './interior/door-cards.js';
import { addOverhead } from './interior/overhead.js';
import { addRear } from './rear.js';
import { addArches } from './arches.js';
import { addFront } from './front.js';
import { addWheels } from './wheels.js';
import { addSnorkel } from './snorkel.js';
import { addRoofRack } from './roof-rack.js';
import { createRidge } from './ridge.js';

export const meta = { id: 'fiji-ridge-001', name: 'Fiji Ridge 001', length: 4.62 };

const PARTS = [addBody, addCabin, addFloor, addDashboard, addPedals, addConsole, addSteeringWheel, addSeats,
  addDoorCards, addOverhead, addRear, addArches, addFront, addWheels, addSnorkel, addRoofRack];

export function build() {
  const screens = createScreens();
  const k = { ...createMaterials(screens), hudTex: screens.hudTex };

  // the page's section 5 root, as written (only no scene.add: the game places the car)
  const vehicleRoot = new THREE.Group();

  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 2.85),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.92
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0.02, 0.025, 0);
  vehicleRoot.add(contactShadow);

  const chassisGroup = new THREE.Group();
  chassisGroup.position.y = 0.14;                  // the page's "Trail" ride height
  vehicleRoot.add(chassisGroup);

  Object.assign(k, { vehicleRoot, chassisGroup, contactShadow });
  for (const add of PARTS) Object.assign(k, add(k));

  const car = new THREE.Group();
  car.name = 'Fiji Ridge 001';
  vehicleRoot.rotation.y = Math.PI / 2;            // front from -x round to +z
  car.add(vehicleRoot);
  car.userData.ridge = createRidge(k, screens);
  return car;
}
