/*
  The Fiji Airways / FinanceHub building at the corner of Victoria Parade and Central Street, Suva,
  drawn from the user's two pencil sketches of the real building (Dec 2026):
    - Victoria Parade front: five upper floors of ribbon windows between deep horizontal bands, each
      floor shaded by a thin projecting slab, closed off by a solid pier on the Regal side
    - Central Street side: the deep concrete egg-crate (brise-soleil) grid, each cell with its own
      small vertical louvres, and the tall stair tower with slot windows at the far (west) end
    - ground floor: shopfronts with diamond-patterned glass between square columns, set back under
      a deep cantilevered canopy that wraps the corner, signs on its fascia
    - the big LED billboard standing on the canopy at the corner, on struts back to the facade
      (billboard.js: moving text)
    - flat roof with parapet, plant room and a mast on the stair tower
  Left out from the sketches: the BSP Life banner and the Digicel pole banner (no brand adverts),
  the traffic island and lights (the game has its own), people and cars.
  The FinanceHub, Jody's and drive-thru signs are kept from the user's earlier scene.

  Model frame (1 unit = 1 m): x = 0 is the Victoria Parade face, the building runs back to x = -D;
  z = +W/2 is the Central Street face, z = -W/2 the Regal side. Ground at y = 0.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { makeSignTexture } from '../../../../blocks/victoria-parade-central-street/scene.js';
import { createBillboard } from './billboard.js';

export const D = 41.5;      // along Central Street (OpenStreetMap lot depth)
export const W = 24.6;      // along Victoria Parade (OpenStreetMap lot frontage)
export const G = 4.2;       // ground floor
export const F = 3.5;       // upper floors
export const NF = 5;
export const TOP = G + NF * F;   // 21.7 m
const CANOPY = 3.2;         // cantilever over the footpaths
const STAIR = 5;            // stair tower width (along Central Street)

const HAS_DOM = typeof document !== 'undefined';

function diamondGlass() {
  const m = new THREE.MeshStandardMaterial({ color: 0x2a3a44, roughness: 0.15, metalness: 0.35 });
  if (!HAS_DOM) return m;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5d717c'; ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(235,240,245,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(64, 64); ctx.lineTo(128, 128); ctx.moveTo(0, 64); ctx.lineTo(64, 0); ctx.lineTo(128, 64); ctx.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  m.map = t; m.color.set(0xffffff);
  return m;
}

export function buildFijiAirwaysBuilding(group) {
  const concrete = new THREE.MeshStandardMaterial({ color: 0xd8d0c2, roughness: 0.7 });
  const shade = new THREE.MeshStandardMaterial({ color: 0xc4bbac, roughness: 0.75 });
  const soffit = new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.8 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x1e2a33, roughness: 0.12, metalness: 0.2 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x4b5560, roughness: 0.5, metalness: 0.4 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.45, metalness: 0.5 });
  const shopGlass = diamondGlass();

  const box = (w, h, d, x, y, z, mat, name) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (name) m.name = name; group.add(m); return m;
  };
  // boxes by their extents
  const span = (x0, x1, y0, y1, z0, z1, mat, name) => box(x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, mat, name);
  const zN = W / 2, zS = -W / 2;

  // the building's core (its walls), set back 1 m behind the two street faces
  span(-D, -1.0, 0, TOP, zS, zN - 1.0, concrete, 'Fiji Airways building core');

  // ---- ground floor: diamond-glass shopfronts between square columns, under the canopy ----
  const shopVP = span(-1.0, -0.9, 0.2, G - 0.45, zS + 1.6, zN - 1.0, shopGlass, 'Shopfront glass (Victoria Parade)');
  const shopCS = span(-D + STAIR, -1.0, 0.2, G - 0.45, zN - 1.0, zN - 0.9, shopGlass, 'Shopfront glass (Central Street)');
  if (shopGlass.map) {   // tile the diamonds about every 1.2 m
    for (const [m, len] of [[shopVP, zN - 1.0 - zS - 1.6], [shopCS, D - STAIR - 1.0]]) {
      const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len / 1.2, uv.getY(i) * (G - 0.65) / 1.2);
    }
  }
  for (let z = zS + 1.0; z <= zN - 0.2; z += 4.6) box(0.6, G - 0.3, 0.6, -0.3, (G - 0.3) / 2, Math.min(z, zN - 0.3), concrete);
  for (let x = -0.3 - 4.6; x >= -D + STAIR; x -= 4.6) box(0.6, G - 0.3, 0.6, x, (G - 0.3) / 2, zN - 0.3, concrete);
  box(0.6, G - 0.3, 0.6, -0.3, (G - 0.3) / 2, zN - 0.3, concrete);
  // door frames on both fronts
  for (const z of [-6, 4]) span(-0.95, -0.8, 0.2, 2.6, z - 1.1, z + 1.1, frame);
  span(-20, -17.8, 0.2, 2.6, zN - 0.95, zN - 0.8, frame);
  // stall risers
  span(-1.0, -0.7, 0, 0.45, zS + 1.6, zN - 1.0, shade);
  span(-D + STAIR, -1.0, 0, 0.45, zN - 1.0, zN - 0.7, shade);

  // the canopy wrapping the corner: slab over the footprint plus the cantilever, fascia round its edge
  span(-D, CANOPY, G - 0.4, G + 0.1, zS, zN + CANOPY, soffit, 'Corner canopy');
  span(CANOPY - 0.25, CANOPY, G - 0.75, G + 0.35, zS, zN + CANOPY, concrete);                 // Victoria Parade fascia
  span(-D + STAIR, CANOPY, G - 0.75, G + 0.35, zN + CANOPY - 0.25, zN + CANOPY, concrete);    // Central Street fascia

  // ---- Victoria Parade front: ribbon windows between deep bands ----
  for (let f = 0; f < NF; f++) {
    const y0 = G + f * F;
    span(-1.0, 0, y0, y0 + 1.0, zS + 1.6, zN - 1.0, concrete);                      // deep spandrel band
    span(-1.0, -0.92, y0 + 1.0, y0 + F, zS + 1.6, zN - 1.0, glass);                  // window strip
    for (let z = zS + 1.6; z <= zN - 1.0 + 0.01; z += 1.35) span(-0.95, -0.82, y0 + 1.0, y0 + F, z - 0.05, z + 0.05, frame);
    span(-1.0, 0.45, y0 + F - 0.22, y0 + F, zS + 1.6, zN - 0.6, shade);              // thin sun shade
  }
  span(-1.0, 0, TOP - 0.4, TOP + 0.9, zS + 1.6, zN - 1.0, concrete);                 // parapet band
  span(-1.6, 0.35, G, TOP + 0.9, zS, zS + 1.6, concrete, 'Solid pier (Regal side)');

  // ---- Central Street side: the egg-crate grid ----
  const gx0 = -D + STAIR, gx1 = 0;
  span(gx0, gx1, G, TOP, zN - 1.0, zN - 0.92, glass);                                // glass behind the grid
  for (let f = 0; f <= NF; f++) {
    const y = G + f * F;
    span(gx0, gx1, y - (f === 0 ? 0 : 0.3), y + (f === NF ? 0.9 : 0), zN - 1.0, zN + 0.15, concrete);   // horizontal slabs (top one = parapet)
  }
  const bays = 9, bay = (gx1 - gx0) / bays;
  for (let b = 0; b <= bays; b++) span(gx0 + b * bay - 0.16, gx0 + b * bay + 0.16, G, TOP, zN - 1.0, zN + 0.15, concrete);   // fins
  for (let f = 0; f < NF; f++) for (let b = 0; b < bays; b++) {
    const y0 = G + f * F, xm = gx0 + (b + 0.5) * bay;
    for (const dx of [-bay / 6, bay / 6]) span(xm + dx - 0.05, xm + dx + 0.05, y0, y0 + F - 0.3, zN - 0.95, zN - 0.15, shade);    // cell louvres
    span(gx0 + b * bay + 0.16, gx0 + (b + 1) * bay - 0.16, y0 + 0.9, y0 + 1.0, zN - 0.95, zN - 0.2, shade);                     // sill
  }

  // the stair tower at the west end of Central Street, above the roof, with slot windows
  span(-D, -D + STAIR, 0, TOP + 3.4, zN - 3.6, zN + 0.3, concrete, 'Stair tower');
  for (let f = 0; f < NF; f++) span(-D + STAIR / 2 - 0.35, -D + STAIR / 2 + 0.35, G + f * F + 0.6, G + f * F + 2.8, zN + 0.3, zN + 0.36, glass);
  box(0.12, 5, 0.12, -D + 1.2, TOP + 3.4 + 2.5, zN - 1.5, steel, 'Mast');

  // ---- Regal side and back: punched window rows above the Regal roof ----
  for (let f = 0; f < NF; f++) {
    const y0 = G + f * F;
    span(-D + 3, -3, y0 + 1.1, y0 + 2.7, zS - 0.06, zS, glass);
    span(-D - 0.06, -D, y0 + 1.1, y0 + 2.7, zS + 3, zN - 4.5, glass);
  }

  // ---- roof: parapet, deck, plant room ----
  span(-D, -1.0, TOP, TOP + 0.9, zS, zS + 0.3, concrete);
  span(-D, -D + 0.3, TOP, TOP + 0.9, zS, zN - 1.0, concrete);
  span(-D + 0.3, -1.0, TOP, TOP + 0.08, zS + 0.3, zN - 1.0, new THREE.MeshStandardMaterial({ color: 0x5b6066, roughness: 0.9 }));
  span(-24, -12, TOP, TOP + 2.6, -4, 4, shade, 'Plant room');

  // ---- signs on the canopy fascia ----
  const signs = [];
  const sign = (tex, w, h, x, y, z, turn, emissive) => {
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: emissive || 0x000000, emissiveIntensity: emissive ? 0.25 : 1 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = turn; group.add(m); signs.push(mat); return m;
  };
  const faTex = makeSignTexture(512, 110, '#e5e7eb', '#1f2937', ['FIJI AIRWAYS'], 0.6);
  sign(faTex, 6.2, 1.0, CANOPY + 0.02, G - 0.2, 6.2, Math.PI / 2);
  sign(faTex, 6.2, 1.0, -3.5, G - 0.2, zN + CANOPY + 0.02, 0);
  const travelTex = makeSignTexture(512, 110, '#f8fafc', '#0f4c81', ['Travel Centre'], 0.56);
  sign(travelTex, 4.6, 0.85, -0.8, 3.0, 6.2, Math.PI / 2);
  const fhTex = makeSignTexture(512, 110, '#f3f4f6', '#e11d74', ['FinanceHub'], 0.65);
  const fhMat = sign(fhTex, 6.0, 1.0, CANOPY + 0.02, G - 0.2, -6.0, Math.PI / 2, 0x3b0722).material;
  const jodysTex = makeSignTexture(256, 96, '#991b1b', '#ffffff', ["JODY'S"], 0.6);
  sign(jodysTex, 3.2, 1.0, -16, G - 0.2, zN + CANOPY + 0.02, 0);
  const dtTex = makeSignTexture(384, 110, '#b91c1c', '#facc15', ["McDonald's", 'DRIVE-THRU ->'], 0.48);
  sign(dtTex, 3.8, 1.05, -D + STAIR + 3, G - 0.2, zN + CANOPY + 0.02, 0);

  // ---- the corner billboard on the canopy, on struts back to the facade ----
  const bb = createBillboard(9.6, 5.4);
  const bbAt = { x: 1.2, y: G + 0.15 + 0.9 + 3.05, z: 5.6 };
  bb.group.position.set(bbAt.x, bbAt.y, bbAt.z); bb.group.rotation.y = -0.38;   // turned a little towards the junction
  group.add(bb.group);
  for (const z of [bbAt.z - 3.2, bbAt.z + 3.2]) {           // legs down to the canopy
    span(bbAt.x - 0.9, bbAt.x - 0.6, G + 0.1, bbAt.y - 2.9, z - 0.15, z + 0.15, steel);
  }
  for (const [y, z] of [[bbAt.y + 1.8, bbAt.z - 2.4], [bbAt.y, bbAt.z], [bbAt.y - 1.6, bbAt.z + 2.4]]) {   // struts to the facade
    const a = new THREE.Vector3(bbAt.x - 1.0, y, z), b = new THREE.Vector3(-0.9, y + 2.2, z - 1.2);
    const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 6), steel);
    m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    group.add(m);
  }

  return { signMats: [fhMat], billboard: bb, materials: { wall: concrete, glass } };
}
