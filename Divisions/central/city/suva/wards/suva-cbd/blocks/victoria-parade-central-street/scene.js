/*
  McDonald's Suva, the Regal Building (Value City) and the Fiji Airways / FinanceHub building on
  Victoria Parade: ported as they are from the user's pasted three.js scene "Suva City 3D —
  McDonald's, Regal (Value City) & Fiji Airways" (Dec 2026), sections 2 (helpers and procedural
  textures), 3 (the green street guardrail and the traffic cones) and 4, 5, 6 (the three buildings).

  Changes, and only these:
    - each building is built into the group it is given, at the group's origin (the scene put the
      groups at x -1.5, y 0.18 and z -15 / 0 / 16.5); site.js puts them on the map
    - palms are returned as plant() calls, so site.js can plant them at true size
    - text textures can be flipped (flipText): the real block is the mirror image of the scene (the
      scene has Sukuna Park north of McDonald's; on the map it is south, with Central Street at the
      Fiji Airways corner), so site.js mirrors the scene and flips the lettering back to read right
    - the Regal (section 5) and Fiji Airways (section 6) buildings are now built from the user's
      sketches instead (their own folders)
    - left out: the Golden Arches disc on the McDonald's corner (no logos in the game), the BSP
      eDollar banner (no brand adverts, as with the Digicel / MyCash banners on Suvavou House), the
      scene's sky, lights, ground, roads, footpath, park lawn, labels, buttons and camera
  Coordinates are the scene's own (1 unit = 1 m): +x towards Victoria Parade, +z towards the
  Fiji Airways corner, -z towards McDonald's and the park.
*/
import * as THREE from '../../../../../../../../city/shared/three.js';

/* in Node (the tests) there is no canvas: drawing calls do nothing and textures stay blank */
const HAS_DOM = typeof document !== 'undefined';
const NOOP = new Proxy(function () {}, { get: () => NOOP, apply: () => NOOP, set: () => true });
const document_ = HAS_DOM ? document : { createElement: () => ({ width: 0, height: 0, getContext: () => NOOP }) };

const opts = { flipText: false };
export function setTextFlip(on) { opts.flipText = !!on; }
export function textTexture(c) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (opts.flipText) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; }
  return t;
}

// =========================================================================
// 2. HELPERS & PROCEDURAL TEXTURES
// =========================================================================
export function makeSignTexture(w, h, bg, color, lines, fontSizeScale = 0.56, border = null) {
  const c = document_.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  if (border) { ctx.strokeStyle = border; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w - 8, h - 8); }
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  lines.forEach((line, idx) => {
    const fs = Math.round((h / (lines.length + 0.35)) * fontSizeScale);
    ctx.font = `800 ${fs}px Inter, sans-serif`;
    ctx.fillText(line, w / 2, ((idx + 1) / (lines.length + 1)) * h);
  });
  return textTexture(c);
}

export function createCorrugatedGreenMat() {
  const c = document_.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2d7d46'; ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(10,35,18,0.28)';
    ctx.fillRect(x, 0, 4, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 2);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.25 });
}

export function createHippedRoof(w, d, h, mat) {
  const hw = w / 2, hd = d / 2;
  const rx = w >= d ? Math.max(0.3, hw - hd * 0.85) : 0;
  const rz = d > w ? Math.max(0.3, hd - hw * 0.85) : 0;
  const p = [];
  const tri = (a, b, c) => p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  const bl = [-hw, 0, hd], br = [hw, 0, hd], tr = [hw, 0, -hd], tl = [-hw, 0, -hd];
  if (w >= d) {
    const r1 = [-rx, h, 0], r2 = [rx, h, 0];
    tri(bl, br, r2); tri(bl, r2, r1); tri(tr, tl, r1); tri(tr, r1, r2); tri(tl, bl, r1); tri(br, tr, r2);
  } else {
    const r1 = [0, h, -rz], r2 = [0, h, rz];
    tri(br, tr, r1); tri(br, r1, r2); tri(tl, bl, r2); tri(tl, r2, r1); tri(tr, tl, r1); tri(bl, br, r2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true; return m;
}

export function createPalm(x, z, h = 11.5, scale = 0.9) {
  const p = new THREE.Group(); p.position.set(x, 0, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.3 * scale, h, 10),
    new THREE.MeshStandardMaterial({ color: 0x7c756c, roughness: 0.88 })
  );
  trunk.position.y = h / 2; trunk.castShadow = true; p.add(trunk);
  const fMat = new THREE.MeshStandardMaterial({ color: 0x2f6b29, roughness: 0.65, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const fg = new THREE.ConeGeometry(0.55 * scale, 2.8 * scale, 4); fg.translate(0, 1.4 * scale, 0);
    const f = new THREE.Mesh(fg, fMat);
    f.position.y = h - 0.1; f.rotation.z = 0.55 + (i % 3) * 0.42; f.rotation.y = (i / 14) * Math.PI * 2;
    f.scale.set(1, 1, 0.24); f.castShadow = true; p.add(f);
  }
  return p;
}

// =========================================================================
// 3. GUARDRAIL & CONES (the scene's street furniture in front of the block)
// =========================================================================
export const railGreenMat = new THREE.MeshStandardMaterial({ color: 0x275a38, roughness: 0.45, metalness: 0.4 });

/* one run of the green steel street guardrail along the kerb, from z0 to z1 at x (scene section 3) */
export function addGuardrailSegment(parent, x, zStart, zEnd) {
  const len = Math.abs(zEnd - zStart);
  const zMid = (zStart + zEnd) / 2;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, len), railGreenMat);
  topBar.position.set(x, 1.15, zMid); parent.add(topBar);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, len), railGreenMat);
  botBar.position.set(x, 0.35, zMid); parent.add(botBar);
  for (let z = zStart; z <= zEnd; z += 0.38) {
    const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.82, 6), railGreenMat);
    picket.position.set(x, 0.75, z); parent.add(picket);
  }
}

const coneMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
export function createCone() {
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 12), coneMat);
  cone.position.y = 0.36; cone.castShadow = true; return cone;
}

// =========================================================================
// 4. BUILDING 1: MCDONALD'S SUVA
// =========================================================================
export function buildMcDonaldsSuva(group) {
  const greenRoofMat = createCorrugatedGreenMat();
  const weatherboardMat = new THREE.MeshStandardMaterial({ color: 0xcbc4b4, roughness: 0.72 });

  // Main Single-Storey Heritage Timber Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(15.2, 4.4, 17.5), weatherboardMat);
  body.position.set(-1.0, 2.2, 0); body.castShadow = true; body.receiveShadow = true;
  group.add(body);
  // Forest-Green Hipped Corrugated Roof (matched to satellite aerial plan)
  const roof = createHippedRoof(16.8, 19.2, 2.45, greenRoofMat);
  roof.position.set(-1.0, 4.4, 0); group.add(roof);

  // Secondary rear hipped wing roof extending West behind main McDonald's roof
  const rearWingBody = new THREE.Mesh(new THREE.BoxGeometry(9.0, 4.0, 8.8), weatherboardMat);
  rearWingBody.position.set(-9.5, 2.0, -3.2); rearWingBody.castShadow = true; rearWingBody.receiveShadow = true;
  group.add(rearWingBody);
  const rearWingRoof = createHippedRoof(10.2, 10.0, 1.9, greenRoofMat);
  rearWingRoof.position.set(-9.5, 4.0, -3.2); group.add(rearWingRoof);

  // Wrap-Around Curved Green Corrugated Bullnose Awning
  const awningEast = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 19.8), greenRoofMat);
  awningEast.position.set(8.4, 3.32, 0.2); awningEast.rotation.z = -0.18; awningEast.castShadow = true;
  group.add(awningEast);

  const bullnoseEast = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 19.8, 16, 1, false, 0, Math.PI), greenRoofMat);
  bullnoseEast.rotation.x = Math.PI / 2; bullnoseEast.rotation.z = Math.PI;
  bullnoseEast.position.set(10.25, 2.68, 0.2); group.add(bullnoseEast);

  const awningNorth = new THREE.Mesh(new THREE.BoxGeometry(17.8, 0.24, 3.6), greenRoofMat);
  awningNorth.position.set(0.2, 3.32, -10.2); awningNorth.rotation.x = -0.18; awningNorth.castShadow = true;
  group.add(awningNorth);

  // Slender Green Verandah Columns
  for (let z = -9.0; z <= 9.0; z += 4.5) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.95, 10), railGreenMat);
    col.position.set(10.0, 1.48, z); col.castShadow = true; group.add(col);
  }
  for (let x = -7.0; x <= 9.0; x += 4.0) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.95, 10), railGreenMat);
    col.position.set(x, 1.48, -11.4); col.castShadow = true; group.add(col);
  }

  // Illuminated "McDonald's" Fascia Signs (East & North)
  const mcSignTex = makeSignTexture(512, 110, '#22262a', '#ffffff', ['McDonald\'s'], 0.62);
  const mcSignMat = new THREE.MeshStandardMaterial({ map: mcSignTex, emissive: 0x111111 });
  const mcSignEast = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.15, 5.4), mcSignMat);
  mcSignEast.position.set(7.3, 4.95, -0.5); group.add(mcSignEast);

  const mcSignNorth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.15, 0.2), mcSignMat);
  mcSignNorth.position.set(1.5, 4.95, -9.6); group.add(mcSignNorth);

  // Side Terracotta Planters
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.8 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8 });
  [[-5.0, -10.8], [-1.5, -10.8], [2.0, -10.8]].forEach(([px, pz]) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.32, 0.65, 10), potMat);
    pot.position.set(px, 0.32, pz); group.add(pot);
    const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), shrubMat);
    shrub.position.set(px, 0.85, pz); group.add(shrub);
  });

  return {
    signMats: [mcSignMat],
    // Tropical Palms (planted by site.js at true size)
    palms: [{ x: 6.5, z: -12.6, build: () => createPalm(0, 0, 8.8, 0.72) }, { x: 1.2, z: -16.8, build: () => createPalm(0, 0, 13.5, 0.92) }],
    materials: { wall: weatherboardMat, roof: greenRoofMat },
  };
}

// Section 5 of the scene (the Regal Building) was replaced on the user's ask by a model drawn from
// their pencil sketch of its front: buildings/shopping/regal-building/parts/building.js
// Section 6 of the scene (the Fiji Airways building) was replaced on the user's ask by a model drawn
// from their two pencil sketches of the real building: buildings/offices/fiji-airways-building/parts/building.js
