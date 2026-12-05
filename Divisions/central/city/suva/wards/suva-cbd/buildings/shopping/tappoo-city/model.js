/*
  TappooCity in the city game, rebuilt in December 2026 from the owner's street photos (Thomson
  Street corner, the louvre facade and the view from Terry Walk). It stands on its OpenStreetMap
  footprint (frame.js) at its real size: seven floors, silver sail walls on both ends (sail.js),
  louvres, green glass and tall fins along both long sides (facade.js), and a canopied, lit
  ground floor with the red phone shop, LED screens and palms (ground.js).
  The showcase page still uses the older architecture.js.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { footprintFrame } from './frame.js';
import { tappooTextures } from './textures.js';
import { sailEnd, nameSign } from './sail.js';
import { longSide } from './facade.js';
import { groundFloor, phoneShopCorner, ledScreen, palmRow } from './ground.js';

export const GROUND_HEIGHT = 5.4;
export const FLOORS = 6;                       // above the ground floor
export const FLOOR_HEIGHT = 3.7;
export const ROOF_HEIGHT = GROUND_HEIGHT + FLOORS * FLOOR_HEIGHT;   // 27.6 m
export const SAIL_HEIGHT = ROOF_HEIGHT + 7.5;

// where the phone shop is (OSM business point) and a point on the creek walk, in map metres
const PHONE_SHOP = [-979.4, -291.7];
const CREEK = [-1025, -280];

export function buildTappooCity(site) {
  const tex = tappooTextures() || null;
  const fr = footprintFrame(site.P);
  const L = fr.L - 1.0, D = fr.D - 1.0, base = GROUND_HEIGHT, roof = ROOF_HEIGHT;
  const creek = Math.sign(fr.toLocal(...CREEK).z) || 1;
  const shop = fr.toLocal(...PHONE_SHOP);

  const g = new THREE.Group(); g.name = 'tappoo-city';
  const coreMat = new THREE.MeshStandardMaterial({ color: '#cfd3d6', roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(L - 1.2, roof - base, D - 1.2), coreMat);
  body.position.y = (roof + base) / 2; body.castShadow = body.receiveShadow = true;
  g.add(body);
  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(L - 0.6, 0.4, D - 0.6), new THREE.MeshStandardMaterial({ color: '#a9aeb2', roughness: 0.9 }));
  roofDeck.position.y = roof + 0.2; g.add(roofDeck);
  const plant = new THREE.Mesh(new THREE.BoxGeometry(L * 0.3, 3, D * 0.35), coreMat);
  plant.position.set(-L * 0.1, roof + 1.5, 0); g.add(plant);

  for (const side of [1, -1]) {
    const s = longSide(L, base, roof, FLOORS, tex);
    s.position.z = side * D / 2; if (side < 0) s.rotation.y = Math.PI;
    g.add(s);
    const end = sailEnd(D, base - 0.4, roof, side * creek, tex);
    end.position.x = side * L / 2; if (side < 0) end.rotation.y = Math.PI;
    end.add(nameSign(D, base + (roof - base) * 0.42, side * creek, tex));
    g.add(end);
    const palms = palmRow(L - 8, side > 0 ? 11 : 31);
    palms.position.z = side * (D / 2 + 4.3); g.add(palms);
  }
  g.add(groundFloor(L, D, base, tex));
  const sx = Math.sign(shop.x) || 1, sz = Math.sign(shop.z) || 1;
  g.add(phoneShopCorner(L, D, base, sx, sz, tex));
  // LED screens on the long sides, at the corners beside the sails
  for (const [x, z] of [[sx, sz], [sx, -sz], [-sx, creek]]) {
    const scr = ledScreen(tex);
    scr.position.set(x * (L / 2 - 3.4), base + 2.6, z * (D / 2 + 0.6)); if (z < 0) scr.rotation.y = Math.PI;
    g.add(scr);
  }

  g.rotation.y = fr.yaw;
  g.position.set(fr.x, site.y ?? 0, fr.z);
  return g;
}
