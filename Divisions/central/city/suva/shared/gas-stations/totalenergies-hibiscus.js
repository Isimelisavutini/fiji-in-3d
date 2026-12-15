/*
  Station 1: TotalEnergies Hibiscus (Hibiscus Autoport)
  Corner of Victoria Parade (West, -x) & Loftus Street (South, +z), Suva CBD (-18.14308, 178.42356).

  Architectural model faithful to the concept drawing:
    - Concrete corner forecourt apron with curved kerbs, entry/exit lane arrows & drainage grate
    - Large ribbed canopy with warm bronze/charcoal upper trim, crimson red fascia stripe, glowing
      under-canopy LED strips, and TotalEnergies branding
    - 2x2 white structural columns with bay numbers (1 / 2 / Service Lane) + 4 dual-sided dispensers,
      hoses, yellow safety bollards, bins, and refuelling cars
    - TotalEnergies Bonjour / Shop convenience store with warm amber awning, sunlit glass shelves &
      roll-up garage service bay
    - Tall illuminated TotalEnergies LED fuel price totem pylon on the Victoria Parade corner
    - Corner raised planters blooming with red Fijian hibiscus bushes, fan palms, coconut palms & streetlamps
*/
import * as THREE from '../../../../../../city/shared/three.js';
import * as taxiSedan from '../../../../../../city/vehicles/taxi-sedan.js';
import * as hatchback from '../../../../../../city/vehicles/hatchback.js';
import {
  mat, addBox, addCyl, makeFasciaMaterial, makePriceBoardMaterial,
  makeShopGlassMaterial, makeGarageDoorMaterial, addLaneArrow,
  addPumpIsland, addStreetLamp, addPalm, addHibiscusBush,
} from './parts.js';

export const STATION_1_SITE = {
  id: 'totalenergies-hibiscus',
  x: -1211.5,
  z: 344.5,
  replacedFootprints: [644, 1140],
};

export function buildTotalEnergiesHibiscus() {
  const root = new THREE.Group();
  root.name = 'station-1-totalenergies-hibiscus';

  const concreteMat = mat('#d6d3cd', { roughness: 0.88, metalness: 0.02 });
  const curbMat = mat('#e7e5e4', { roughness: 0.8 });
  const soilMat = mat('#3f4f38', { roughness: 0.95 });
  const wallMat = mat('#f3f1ec', { roughness: 0.72 });
  const darkTrimMat = mat('#44403c', { roughness: 0.45, metalness: 0.25 });
  const bronzeMat = mat('#785842', { roughness: 0.4, metalness: 0.35 });
  const redMat = mat('#dc2626', { roughness: 0.3, metalness: 0.18 });
  const amberMat = mat('#f59e0b', { roughness: 0.35, metalness: 0.15 });
  const roofMat = mat('#e2e8f0', { roughness: 0.55, metalness: 0.2 });
  const colMat = mat('#f1f5f9', { roughness: 0.42, metalness: 0.15 });
  const ledStripMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffbeb, emissiveIntensity: 1.4, roughness: 0.2 });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, depthWrite: false });

  // 1. Concrete forecourt slab (33 m x 33 m) + perimeter kerbs
  addBox(root, 33.0, 0.14, 33.0, concreteMat, 0, 0, 0);
  // Boundary back wall (North & East perimeter)
  addBox(root, 32.6, 1.85, 0.28, wallMat, 0, 0.14, -16.2);
  addBox(root, 0.28, 1.85, 22.0, wallMat, 16.2, 0.14, -5.2);

  // Corner L-shaped raised planters facing Victoria Parade (-x) and Loftus Street (+z)
  const planters = [
    [-14.6, 11.2, 3.2, 9.6],   // West kerb along Victoria Parade (south of entry)
    [-9.2, 14.8, 10.6, 2.8],   // South kerb along Loftus Street (west of exit)
    [10.2, 14.8, 10.8, 2.8],   // East-South kerb along Loftus Street
    [-14.6, -10.5, 3.0, 10.2], // North-West kerb planter
  ];
  for (const [px, pz, pw, pd] of planters) {
    addBox(root, pw, 0.34, pd, curbMat, px, 0.14, pz);
    addBox(root, pw - 0.36, 0.26, pd - 0.36, soilMat, px, 0.24, pz);
  }

  // Painted entry/exit lane arrows & parking stripes
  addLaneArrow(root, -12.6, 0.16, 1.2, -Math.PI / 2);      // Entry from Victoria Parade
  addLaneArrow(root, 0.8, 0.16, 12.6, Math.PI);            // Exit onto Loftus Street
  addLaneArrow(root, -4.5, 0.16, 10.5, -Math.PI * 0.72);   // Forecourt turn arrow
  for (let i = 0; i < 3; i++) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 4.2), stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(-11.0 + i * 2.6, 0.155, -11.8);
    root.add(line);
  }

  // 2. Signature TotalEnergies Ribbed Canopy (center forecourt)
  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  canopy.position.set(-1.6, 0, 2.2);
  const cw = 16.4, cd = 11.2, ch = 4.65;

  // Main soffit deck & ribbed metal roof
  addBox(canopy, cw, 0.22, cd, colMat, 0, ch, 0);
  addBox(canopy, cw + 0.25, 0.38, cd + 0.25, bronzeMat, 0, ch + 0.56, 0);
  addBox(canopy, cw + 0.32, 0.26, cd + 0.32, redMat, 0, ch + 0.24, 0);
  addBox(canopy, cw - 0.5, 0.14, cd - 0.5, roofMat, 0, ch + 0.94, 0);
  for (let rx = -cw / 2 + 1.2; rx <= cw / 2 - 1.2; rx += 1.65) {
    addBox(canopy, 0.16, 0.12, cd - 0.8, mat('#cbd5e1', { roughness: 0.45 }), rx, ch + 1.06, 0);
  }

  // Glowing TotalEnergies fascia boards on West (Victoria Parade) & South (Loftus St) faces
  const fasciaMat = makeFasciaMaterial({ bg: '#dc2626', text: 'TotalEnergies', textColor: '#ffffff', w: 512, h: 96 });
  const southSign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.72), fasciaMat);
  southSign.position.set(0, ch + 0.56, cd / 2 + 0.20);
  canopy.add(southSign);
  const westSign = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.72), fasciaMat);
  westSign.position.set(-cw / 2 - 0.20, ch + 0.56, 0);
  westSign.rotation.y = -Math.PI / 2;
  canopy.add(westSign);
  const eastSign = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.72), fasciaMat);
  eastSign.position.set(cw / 2 + 0.20, ch + 0.56, 0);
  eastSign.rotation.y = Math.PI / 2;
  canopy.add(eastSign);

  // Recessed glowing LED ceiling light strips under the canopy
  for (const lz of [-2.8, 0, 2.8]) {
    addBox(canopy, cw - 3.0, 0.05, 0.28, ledStripMat, 0, ch - 0.03, lz);
  }

  // 2x2 structural white columns + red bay number / Service Lane boards
  const colPositions = [[-4.4, -2.5], [4.4, -2.5], [-4.4, 2.5], [4.4, 2.5]];
  const bayMat = makeFasciaMaterial({ bg: '#dc2626', text: 'Service Lane', textColor: '#ffffff', w: 256, h: 64 });
  for (const [cx, cz] of colPositions) {
    addBox(canopy, 0.58, ch, 0.58, colMat, cx, 0.14, cz);
    addBox(canopy, 0.66, 0.26, 0.66, darkTrimMat, cx, 0.14, cz);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.08), bayMat);
    sign.position.set(cx + (cx < 0 ? 0.75 : -0.75), 3.1, cz);
    canopy.add(sign);
  }

  // 4 dual-sided fuel pump dispensers (2 islands x 2 pumps)
  const pumps = new THREE.Group();
  pumps.name = 'fuel-dispensers';
  for (const px of [-4.4, 4.4]) {
    for (const pz of [-2.5, 2.5]) {
      addPumpIsland(pumps, {
        x: px + (px < 0 ? -1.45 : 1.45),
        z: pz,
        ry: 0,
        accent: '#dc2626',
        includeBin: true,
        includeBollards: true,
      });
    }
  }
  canopy.add(pumps);
  root.add(canopy);

  // 3. TotalEnergies Bonjour / Shop & Service Bay Building (North-East side behind canopy)
  const shop = new THREE.Group();
  shop.name = 'bonjour-shop';
  shop.position.set(5.4, 0.14, -11.4);

  // Main building body (16.4 m wide x 6.8 m deep x 4.0 m tall)
  addBox(shop, 16.4, 4.0, 6.8, wallMat, 0, 0, 0);
  addBox(shop, 16.8, 0.28, 7.2, darkTrimMat, 0, 4.0, 0);
  addBox(shop, 16.2, 0.14, 6.6, roofMat, 0, 4.28, 0);

  // Left side: Roll-up garage service bay door
  const garageDoor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.9), makeGarageDoorMaterial());
  garageDoor.position.set(-5.4, 1.48, 3.43);
  shop.add(garageDoor);
  addBox(shop, 3.7, 0.18, 0.22, darkTrimMat, -5.4, 2.96, 3.42);

  // Right side: Bonjour convenience store glass storefront + warm amber awning + header
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 2.65), makeShopGlassMaterial());
  glass.position.set(2.2, 1.38, 3.43);
  shop.add(glass);

  // Signature warm amber/orange overhang awning
  addBox(shop, 10.6, 0.18, 1.35, amberMat, 2.2, 2.86, 4.0);
  const shopHeaderMat = makeFasciaMaterial({
    bg: '#ffffff',
    text: 'TotalEnergies',
    sub: 'Bonjour / Shop',
    textColor: '#dc2626',
    accent: '#dc2626',
    w: 512,
    h: 112,
  });
  const shopHeader = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.92), shopHeaderMat);
  shopHeader.position.set(2.2, 3.55, 3.45);
  shop.add(shopHeader);

  // Outdoor display stands & ice chest by the shop entrance
  addBox(shop, 1.15, 0.95, 0.65, mat('#f97316', { roughness: 0.4 }), -0.8, 0, 3.85);
  addBox(shop, 0.95, 1.15, 0.55, mat('#38bdf8', { roughness: 0.35 }), 5.4, 0, 3.85);
  addBox(shop, 1.2, 0.65, 0.9, mat('#94a3b8', { roughness: 0.5 }), 4.5, 4.35, -1.2); // rooftop AC
  root.add(shop);

  // 4. Tall Illuminated TotalEnergies Fuel Price Totem Pylon (Victoria Parade corner)
  const pylon = new THREE.Group();
  pylon.name = 'price-pylon';
  pylon.position.set(-14.2, 0.14, 7.6);
  pylon.rotation.y = -Math.PI * 0.25; // angled towards Victoria Parade & Loftus St corner
  addBox(pylon, 1.1, 0.45, 0.75, darkTrimMat, 0, 0, 0);
  addBox(pylon, 0.72, 6.9, 0.46, bronzeMat, 0, 0.45, 0);
  const priceMat = makePriceBoardMaterial({
    bg: '#292524',
    headerBg: '#ffffff',
    brand: 'TotalEnergies',
    brandColor: '#dc2626',
    emblem: 'total',
  });
  const frontBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 3.85), priceMat);
  frontBoard.position.set(0, 5.2, 0.28);
  pylon.add(frontBoard);
  const backBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 3.85), priceMat);
  backBoard.position.set(0, 5.2, -0.28);
  backBoard.rotation.y = Math.PI;
  pylon.add(backBoard);
  addBox(pylon, 1.98, 4.02, 0.52, darkTrimMat, 0, 3.2, 0);
  root.add(pylon);

  // 5. Lush Red Fijian Hibiscus Corner Landscaping, Palms & Streetlamps
  const hibiscusSpots = [
    [-14.6, 13.8], [-14.6, 11.4], [-14.6, 9.2],
    [-12.2, 14.8], [-9.4, 14.8], [-6.6, 14.8],
    [7.2, 14.8], [10.4, 14.8], [13.2, 14.8],
  ];
  for (const [hx, hz] of hibiscusSpots) {
    addHibiscusBush(root, hx, 0.48, hz, 0.68, true);
  }
  addPalm(root, -14.8, -13.5, 6.8, 0.10);
  addPalm(root, -11.5, -14.8, 6.0, 0.06);
  addPalm(root, 14.6, -14.4, 6.6, -0.09);
  addPalm(root, 14.8, 12.6, 6.2, -0.08);
  addPalm(root, -5.2, 14.8, 3.1, 0.05); // small corner fan palm

  addStreetLamp(root, -14.4, 14.4, Math.PI * 0.25);
  addStreetLamp(root, -14.4, -10.8, Math.PI * 0.5);
  addStreetLamp(root, 12.2, 14.2, Math.PI);

  // 6. Refuelling & parked Suva cars
  const car1 = taxiSedan.build({ seed: 2 });
  car1.position.set(-4.2, 0.14, 2.2);
  car1.rotation.y = Math.PI;
  root.add(car1);

  const car2 = hatchback.build({ seed: 5 });
  car2.position.set(11.6, 0.14, -4.5);
  car2.rotation.y = -Math.PI * 0.35;
  root.add(car2);

  return root;
}
