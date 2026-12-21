/*
  Station 2: Mobil Service Station — Victoria Parade, Suva CBD (-18.14418, 178.42341).

  Architectural model faithful to the concept drawing:
    - Concrete forecourt facing Victoria Parade (West, -x) with dual entry/exit driveways, lane arrows,
      kerb planters & low directional monument signs
    - Ribbed cobalt-blue & white pump canopy with red pinstripe along Victoria Parade,
      with the long hip-roofed Mobil Mart right behind it on the east side
    - 3 twin-pump fuel islands (6 dispensers) with cobalt-blue trim, glowing screens, hoses, yellow
      safety bollards & refuelling cars
    - Mobil Mart convenience store with blue-and-red fascia, sunlit glass storefront, rooftop AC unit,
      accessible parking bay, ATM/ice chest & rear utility enclosure
    - Tall signature Mobil blue-and-white price totem pylon with red Pegasus crest on the Victoria Parade corner
    - Perimeter tropical coconut palms, kerb shrubs & curved streetlamps
*/
import * as THREE from '../../../../../../city/shared/three.js';
import * as taxiSedan from '../../../../../../city/vehicles/taxi-sedan.js';
import * as hatchback from '../../../../../../city/vehicles/hatchback.js';
import {
  mat, addBox, makeFasciaMaterial, makePriceBoardMaterial,
  makeShopGlassMaterial, addLaneArrow, addPumpIsland,
  addStreetLamp, addPalm, addHibiscusBush,
} from './parts.js';

/*
  Isimeli (21 Dec 2026): the station was too small and left a gap before TLTB. In aerial photos the
  forecourt runs right up to TLTB's north fence, so the whole station is built SCALE times bigger,
  its west edge on the Victoria Parade footpath and its south edge on the TLTB boundary (z 476.7).
  The small mapped building it now covers (1152) is left to the station too.
*/
const SCALE = 1.2, WEST = -1230.2, SOUTH = 476.6;
export const STATION_2_SITE = {
  id: 'mobil-victoria-parade',
  x: WEST + 12.7 * SCALE,
  z: SOUTH - 15.3 * SCALE,
  scale: SCALE,
  replacedFootprints: [7, 1152],
};

export function buildMobilVictoriaParade({ scale = 1 } = {}) {
  const root = new THREE.Group();
  root.name = 'station-2-mobil-victoria-parade';

  const concreteMat = mat('#d6d3cd', { roughness: 0.88, metalness: 0.02 });
  const curbMat = mat('#e7e5e4', { roughness: 0.8 });
  const soilMat = mat('#3f4f38', { roughness: 0.95 });
  const wallMat = mat('#f4f6f8', { roughness: 0.72 });
  const mobilBlueMat = mat('#0369a1', { roughness: 0.28, metalness: 0.22 });
  const mobilRedMat = mat('#dc2626', { roughness: 0.3, metalness: 0.18 });
  const roofMat = mat('#e2e8f0', { roughness: 0.55, metalness: 0.22 });
  const colMat = mat('#f1f5f9', { roughness: 0.4, metalness: 0.15 });
  const darkTrimMat = mat('#334155', { roughness: 0.45, metalness: 0.3 });
  const ledStripMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf0f9ff, emissiveIntensity: 1.4, roughness: 0.2 });

  // 1. Concrete forecourt slab (25.4 m E-W x 30.6 m N-S) + perimeter kerb planters along Victoria Parade (-x)
  addBox(root, 25.4, 0.14, 30.6, concreteMat, 0, 0, 0);
  // Rear perimeter wall (East & North-East)
  addBox(root, 0.26, 1.8, 30.0, wallMat, 12.5, 0.14, 0);
  addBox(root, 18.0, 1.8, 0.26, wallMat, 3.5, 0.14, -15.1);

  // Victoria Parade (-x) kerb planter islands flanking the entry & exit driveways
  const planters = [
    [-11.2, -13.0, 2.8, 4.4],  // NW totem planter
    [-11.2, -0.5, 2.4, 7.6],   // West central divider kerb planter
    [-11.2, 13.0, 2.8, 4.4],   // SW exit planter
    [10.2, 13.8, 4.4, 2.4],    // South side planter (east of the shop)
  ];
  for (const [px, pz, pw, pd] of planters) {
    addBox(root, pw, 0.32, pd, curbMat, px, 0.14, pz);
    addBox(root, pw - 0.36, 0.24, pd - 0.36, soilMat, px, 0.24, pz);
  }

  // Painted entry/exit lane arrows along Victoria Parade driveways
  addLaneArrow(root, -11.0, 0.16, -7.8, -Math.PI / 2);  // North driveway entry
  addLaneArrow(root, -11.0, 0.16, 7.8, Math.PI / 2);    // South driveway exit
  addLaneArrow(root, -6.6, 0.16, 12.2, Math.PI / 2);    // Forecourt flow arrow

  // Low Mobil directional entry monument sign on central west island
  const miniSign = makeFasciaMaterial({ bg: '#ffffff', text: 'Mobil', textColor: '#0369a1', accent: '#dc2626', w: 256, h: 128 });
  addBox(root, 0.45, 1.45, 0.95, mobilBlueMat, -11.2, 0.44, -0.5);
  const miniFace = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.48), miniSign);
  miniFace.position.set(-11.44, 1.52, -0.5);
  miniFace.rotation.y = -Math.PI / 2;
  root.add(miniFace);

  // 2. Signature T-Shaped Ribbed Mobil Canopy
  const canopy = new THREE.Group();
  canopy.name = 't-canopy';
  const ch = 4.6;

  // Front wide canopy (8.4 m E-W x 19.2 m N-S along Victoria Parade)
  const fw = 8.4, fd = 19.2, fx = -3.8, fz = -0.5;
  addBox(canopy, fw, 0.20, fd, colMat, fx, ch, fz);
  addBox(canopy, fw + 0.24, 0.56, fd + 0.24, mobilBlueMat, fx, ch + 0.22, fz);
  addBox(canopy, fw + 0.30, 0.12, fd + 0.30, colMat, fx, ch + 0.78, fz);
  addBox(canopy, fw + 0.30, 0.08, fd + 0.30, mobilRedMat, fx, ch + 0.16, fz);
  addBox(canopy, fw - 0.5, 0.12, fd - 0.5, roofMat, fx, ch + 0.88, fz);
  for (let rz = fz - fd / 2 + 1.2; rz <= fz + fd / 2 - 1.2; rz += 1.6) {
    addBox(canopy, fw - 0.8, 0.10, 0.15, mat('#cbd5e1', { roughness: 0.45 }), fx, ch + 0.98, rz);
  }

  // Glowing Mobil fascia panels on West, North & South canopy faces
  const mobilFascia = makeFasciaMaterial({ bg: '#ffffff', text: 'Mobil', textColor: '#0369a1', accent: '#dc2626', w: 512, h: 96 });
  const westBanner = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.56), mobilFascia);
  westBanner.position.set(fx - fw / 2 - 0.14, ch + 0.50, fz);
  westBanner.rotation.y = -Math.PI / 2;
  canopy.add(westBanner);
  const northBanner = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.56), mobilFascia);
  northBanner.position.set(fx, ch + 0.50, fz - fd / 2 - 0.14);
  northBanner.rotation.y = Math.PI;
  canopy.add(northBanner);
  const southBanner = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.56), mobilFascia);
  southBanner.position.set(fx, ch + 0.50, fz + fd / 2 + 0.14);
  canopy.add(southBanner);

  // Under-canopy glowing LED strips
  for (const sx of [fx - 1.8, fx + 1.8]) {
    addBox(canopy, 0.26, 0.05, fd - 3.2, ledStripMat, sx, ch - 0.03, fz);
  }

  // 3 twin-pump fuel islands + structural columns (6 bays along Victoria Parade)
  const pumps = new THREE.Group();
  pumps.name = 'fuel-dispensers';
  const islandZs = [-6.3, -0.5, 5.3];
  for (const iz of islandZs) {
    // Structural column between the twin dispensers
    addBox(canopy, 0.52, ch, 0.52, colMat, fx, 0.14, iz);
    addBox(canopy, 0.58, 0.24, 0.58, mobilBlueMat, fx, 0.14, iz);
    // Twin fuel dispensers flanking the column
    addPumpIsland(pumps, { x: fx, z: iz - 1.55, ry: Math.PI / 2, accent: '#0369a1', includeBin: false, includeBollards: true });
    addPumpIsland(pumps, { x: fx, z: iz + 1.55, ry: Math.PI / 2, accent: '#0369a1', includeBin: true, includeBollards: true });
  }
  canopy.add(pumps);
  root.add(canopy);

  // 3. Mobil Mart Convenience Store: the long hip-roofed block on the east side of the canopy.
  //    Sized from the OSM outline (way 273529407) and the satellite view: about 8.6 m x 23.6 m,
  //    right against the canopy, from the north driveway to the TLTB boundary.
  const SW = 7.2, SD = 19.7, SH = 3.85;
  const shop = new THREE.Group();
  shop.name = 'mobil-mart';
  shop.position.set(4.2, 0.14, 4.45);

  addBox(shop, SW, SH, SD, wallMat, 0, 0, 0);
  addBox(shop, SW + 0.3, 0.58, SD + 0.3, mobilBlueMat, 0, SH - 0.3, 0);
  addBox(shop, SW + 0.38, 0.12, SD + 0.38, mobilRedMat, 0, SH - 0.4, 0);
  shop.add(hipRoof(SW + 0.5, SD + 0.5, 1.5, mat('#8a6a5c', { roughness: 0.8 }), SH + 0.28));

  // Long glass storefront facing west onto the forecourt, under the canopy edge
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(SD - 4.0, 2.55), makeShopGlassMaterial());
  glass.position.set(-SW / 2 - 0.03, 1.32, -0.6);
  glass.rotation.y = -Math.PI / 2;
  shop.add(glass);

  const shopBanner = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.62), mobilFascia);
  shopBanner.position.set(-SW / 2 - 0.18, SH - 0.01, -0.6);
  shopBanner.rotation.y = -Math.PI / 2;
  shop.add(shopBanner);

  // Rooftop AC unit, outdoor ATM/ice chest, and rear utility box
  addBox(shop, 1.15, 0.68, 0.95, mat('#94a3b8', { roughness: 0.5 }), 1.4, SH + 0.3, 5.5);
  addBox(shop, 0.72, 1.35, 0.95, mat('#0284c7', { roughness: 0.35 }), -SW / 2 - 0.45, 0, 2.5);
  addBox(shop, 0.65, 0.95, 1.25, mat('#e2e8f0', { roughness: 0.4 }), -SW / 2 - 0.4, 0, -8.6);
  addBox(shop, 2.2, 1.85, 2.6, mat('#cbd5e1', { roughness: 0.7 }), SW / 2 + 1.4, 0, -6.5); // utility enclosure
  root.add(shop);

  // Accessible blue parking bay south of the canopy, beside the shop
  const accBay = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), new THREE.MeshBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.75, depthWrite: false }));
  accBay.rotation.x = -Math.PI / 2;
  accBay.position.set(-2.0, 0.16, 12.0);
  root.add(accBay);

  // 4. Tall Signature Mobil Blue & White Price Totem Pylon (NW Victoria Parade corner)
  const pylon = new THREE.Group();
  pylon.name = 'price-pylon';
  pylon.position.set(-11.2, 0.14, -13.0);
  pylon.rotation.y = -Math.PI * 0.15;
  addBox(pylon, 1.15, 0.45, 0.75, darkTrimMat, 0, 0, 0);
  addBox(pylon, 1.92, 6.95, 0.54, mobilBlueMat, 0, 0.45, 0);
  const priceMat = makePriceBoardMaterial({
    bg: '#0369a1',
    headerBg: '#ffffff',
    brand: 'Mobil',
    brandColor: '#0369a1',
    emblem: 'mobil',
  });
  const frontBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 4.25), priceMat);
  frontBoard.position.set(0, 5.05, 0.29);
  pylon.add(frontBoard);
  const backBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 4.25), priceMat);
  backBoard.position.set(0, 5.05, -0.29);
  backBoard.rotation.y = Math.PI;
  pylon.add(backBoard);
  root.add(pylon);

  // 5. Tropical Suva Palms, Kerb Shrubs & Streetlamps
  const shrubs = [
    [-11.2, -11.4], [-11.2, -3.2], [-11.2, 2.2], [-11.2, 12.2], [9.4, 13.8], [11.2, 13.8],
  ];
  for (const [sx, sz] of shrubs) addHibiscusBush(root, sx, 0.44, sz, 0.58, false);

  addPalm(root, -9.2, -13.6, 5.8, 0.08);
  addPalm(root, 4.5, -13.8, 6.8, 0.07);
  // (the palm that stood at 9.8, -13.6 would now be inside the building north of the station)
  addPalm(root, 10.6, 12.6, 6.5, -0.09);

  addStreetLamp(root, -11.0, -14.2, Math.PI * 0.5);
  addStreetLamp(root, -11.0, 14.0, Math.PI * 0.5);

  // 6. Refuelling & parked Suva cars
  const car1 = taxiSedan.build({ seed: 1 });
  car1.position.set(-6.6, 0.14, -0.5);
  car1.rotation.y = 0;
  root.add(car1);

  const car2 = hatchback.build({ seed: 3 });
  car2.position.set(-1.1, 0.14, -6.3);
  car2.rotation.y = 0;
  root.add(car2);

  const car3 = taxiSedan.build({ seed: 4 });
  car3.position.set(-2.0, 0.14, 12.0);
  car3.rotation.y = Math.PI / 2;
  root.add(car3);

  // a bigger station, but the cars keep their true size
  root.scale.setScalar(scale);
  for (const car of [car1, car2, car3]) car.scale.setScalar(1 / scale);
  return root;
}

// Low hip roof: rectangle w x d at height y, ridge along z.
function hipRoof(w, d, h, material, y) {
  const r = Math.max(0, d / 2 - w / 2);
  const v = [
    -w / 2, 0, -d / 2,  w / 2, 0, -d / 2,  w / 2, 0, d / 2,  -w / 2, 0, d / 2,
    0, h, -r,  0, h, r,
  ];
  const idx = [0, 4, 1,  1, 4, 5,  1, 5, 2,  2, 5, 3,  3, 5, 4,  3, 4, 0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.position.y = y;
  m.castShadow = true;
  return m;
}
