/*
  Suvavou House itself, ported as it is from the user's pasted three.js scene "Suvavou House — Suva,
  Fiji (Exact 3D Model)" (Dec 2026): section 3 (its materials and the Fiji flag texture), section 4
  (plinth, glass core, butter-yellow piers, floor slabs, bowed peach balconies, the 7th-floor crimson
  accent and teal corner column, the cantilevered crown and roof penthouse), section 6 (the two-storey
  entrance podium: red columns with peach collars, teal canopy bays and fascia, the SUVAVOU HOUSE
  sign, the ATM sign, glazed wings, the recessed lobby with its doors and transom grille, the hedge
  and the two angled entrance flags), section 7 (the low cream annex with its sky-blue gable roof,
  the red curb posts and fence, the tall flagpole and flag) and the scene's five palms (section 8).

  Changes, and only these:
    - no point light in the lobby (the game lights it with glow after dark, night.js)
    - flags stand still (no animation loop), no wireframe / camera / lighting buttons (page UI)
    - the ATM box is built already turned (same faces), so it survives the game's batching
    - the scene's sky, clouds, sun, grass, road, footpath, street lamps with their Digicel / MyCash
      banners (no brands in the game) and the lanterns over the street are not brought over
  Coordinates are the scene's own (1 unit = 1 m, +z = the street front on Victoria Parade, -x = the
  annex side, south). model.js turns and scales the group onto the real lot.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';

/* in Node (the tests) there is no canvas: drawing calls do nothing and textures stay blank */
const HAS_DOM = typeof document !== 'undefined';
const NOOP = new Proxy(function () {}, { get: () => NOOP, apply: () => NOOP, set: () => true });
const document_ = HAS_DOM ? document : { createElement: () => ({ width: 0, height: 0, getContext: () => NOOP }) };

export function buildSuvavouScene(building) {
  // =========================================================================
  // 3. Shared Materials & Procedural Textures
  // =========================================================================
  const mat = {
    butter: new THREE.MeshStandardMaterial({ color: 0xe8d282, roughness: 0.62 }),
    butterShade: new THREE.MeshStandardMaterial({ color: 0xd4bc6c, roughness: 0.68 }),
    peach: new THREE.MeshStandardMaterial({ color: 0xd9a473, roughness: 0.58 }),
    crimson: new THREE.MeshStandardMaterial({ color: 0xa62c2c, roughness: 0.55 }),
    tealColumn: new THREE.MeshStandardMaterial({ color: 0x1e6878, roughness: 0.5 }),
    podiumTeal: new THREE.MeshStandardMaterial({ color: 0x1b6680, roughness: 0.48 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x1d4959, roughness: 0.15, metalness: 0.65 }),
    mullion: new THREE.MeshStandardMaterial({ color: 0x2c3942, roughness: 0.45, metalness: 0.4 }),
    railing: new THREE.MeshStandardMaterial({ color: 0x243038, roughness: 0.5, metalness: 0.35 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.8 }),
    annexWall: new THREE.MeshStandardMaterial({ color: 0xe7deb8, roughness: 0.68 }),
    annexRoof: new THREE.MeshStandardMaterial({ color: 0x5ca4cf, roughness: 0.55 }),
    curbRed: new THREE.MeshStandardMaterial({ color: 0x8f3a34, roughness: 0.75 }),
    grass: new THREE.MeshStandardMaterial({ color: 0x4d7c42, roughness: 0.94 }),
    asphalt: new THREE.MeshStandardMaterial({ color: 0x3b4148, roughness: 0.9 }),
    sidewalk: new THREE.MeshStandardMaterial({ color: 0xb8b3a8, roughness: 0.82 }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6b5b4b, roughness: 0.9 }),
    frond: new THREE.MeshStandardMaterial({ color: 0x2f6b2e, roughness: 0.78, side: THREE.DoubleSide })
  };

  function createFijiFlagTexture() {
    const c = document_.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#68bfe3';
    ctx.fillRect(0, 0, c.width, c.height);

    // Canton Union Jack styling
    const cw = c.width * 0.5;
    const ch = c.height * 0.5;
    ctx.fillStyle = '#012169';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(cw, ch);
    ctx.moveTo(cw, 0); ctx.lineTo(0, ch);
    ctx.stroke();
    ctx.strokeStyle = '#c8102e';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(cw, ch);
    ctx.moveTo(cw, 0); ctx.lineTo(0, ch);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cw * 0.4, 0, cw * 0.2, ch);
    ctx.fillRect(0, ch * 0.4, cw, ch * 0.2);
    ctx.fillStyle = '#c8102e';
    ctx.fillRect(cw * 0.43, 0, cw * 0.14, ch);
    ctx.fillRect(0, ch * 0.43, cw, ch * 0.14);

    // Shield emblem on right half
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(c.width * 0.71, c.height * 0.27, 56, 78);
    ctx.strokeStyle = '#c8102e';
    ctx.lineWidth = 6;
    ctx.strokeRect(c.width * 0.71, c.height * 0.27, 56, 78);
    return new THREE.CanvasTexture(c);
  }

  // =========================================================================
  // 4. Root Building Group & Main Tower Geometry
  // =========================================================================
  const TOWER_W = 20.4;
  const TOWER_D = 16.4;
  const PODIUM_H = 5.4;
  const FLOOR_H = 2.65;
  const FLOORS = 9;
  const TOWER_H = PODIUM_H + FLOORS * FLOOR_H;

  // Grounded concrete plinth + core
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W + 1.2, 0.3, TOWER_D + 1.2), mat.sidewalk);
  plinth.position.y = 0.15;
  plinth.receiveShadow = true;
  building.add(plinth);

  const core = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W - 0.6, TOWER_H, TOWER_D - 0.6), mat.glass);
  core.position.y = TOWER_H / 2;
  core.castShadow = true;
  core.receiveShadow = true;
  building.add(core);

  // Butter-yellow vertical piers grounded to y = 0
  const pierXs = [-TOWER_W / 2, -TOWER_W / 4, 0, TOWER_W / 4, TOWER_W / 2];
  pierXs.forEach((px) => {
    [-TOWER_D / 2, TOWER_D / 2].forEach((pz) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, TOWER_H, 0.95), mat.butter);
      pier.position.set(px, TOWER_H / 2, pz);
      pier.castShadow = true;
      pier.receiveShadow = true;
      building.add(pier);
    });
  });

  // Floor slabs, bowed peach balconies & 7th-floor crimson corner accent
  for (let f = 0; f < FLOORS; f++) {
    const y = PODIUM_H + f * FLOOR_H;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W + 0.9, 0.42, TOWER_D + 0.9), mat.butterShade);
    slab.position.y = y;
    slab.castShadow = true;
    slab.receiveShadow = true;
    building.add(slab);

    // Bowed balcony fascia on front (+Z) and back (-Z)
    const bowGeo = new THREE.BoxGeometry(TOWER_W * 0.56, 0.56, 1.35);
    const bowFront = new THREE.Mesh(bowGeo, mat.peach);
    bowFront.position.set(0, y + 0.25, TOWER_D / 2 + 0.95);
    bowFront.castShadow = true;
    building.add(bowFront);

    const bowBack = bowFront.clone();
    bowBack.position.z = -(TOWER_D / 2 + 0.95);
    building.add(bowBack);

    // 7th-floor signature crimson accent band & teal corner column
    if (f === 6) {
      const accent = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 1.1), mat.crimson);
      accent.position.set(-TOWER_W / 2 + 2.1, y + FLOOR_H * 0.65, TOWER_D / 2 + 0.35);
      building.add(accent);

      const tealCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, FLOOR_H * 1.4, 12), mat.tealColumn);
      tealCol.position.set(-TOWER_W / 2 + 0.45, y + FLOOR_H * 0.5, TOWER_D / 2 + 0.45);
      building.add(tealCol);
    }
  }

  // Cantilevered coffered crown overhang & roof comms
  const crown = new THREE.Mesh(new THREE.BoxGeometry(TOWER_W + 4.4, 1.65, TOWER_D + 4.4), mat.butter);
  crown.position.y = TOWER_H + 0.65;
  crown.castShadow = true;
  building.add(crown);

  const roofPenthouse = new THREE.Mesh(new THREE.BoxGeometry(9.5, 3.2, 7.5), mat.butterShade);
  roofPenthouse.position.y = TOWER_H + 2.9;
  roofPenthouse.castShadow = true;
  building.add(roofPenthouse);

  // =========================================================================
  // 6. Two-Story Front Entrance Podium (+Z Street-Facing Side)
  // =========================================================================
  function createSuvavouSignTexture() {
    const c = document_.createElement('canvas');
    c.width = 1024;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#15566d';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
    ctx.fillStyle = '#f5f1e3';
    ctx.font = '700 84px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 4;
    ctx.fillText('SUVAVOU HOUSE', c.width / 2, c.height / 2 + 4);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createATMSignTexture() {
    const c = document_.createElement('canvas');
    c.width = 256;
    c.height = 384;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f4c81';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#e8f1fb';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, c.width - 24, c.height - 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 88px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ATM', c.width / 2, 145);
    ctx.font = '600 44px Inter, Arial, sans-serif';
    ctx.fillText('24 HR', c.width / 2, 235);
    ctx.font = '700 56px Inter, Arial, sans-serif';
    ctx.fillText('←', c.width / 2, 305);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createTransomGrilleTexture() {
    const c = document_.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#18242e';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#6c7a89';
    ctx.lineWidth = 6;
    for (let x = 0; x <= c.width; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, c.height);
      ctx.stroke();
    }
    for (let y = 0; y <= c.height; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(c.width, y);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1.5);
    return tex;
  }

  const podiumGroup = new THREE.Group();
  building.add(podiumGroup);

  const podiumW = TOWER_W + 7.2; // 27.6 wide projecting past main tower sides
  const podiumZFront = TOWER_D / 2 + 5.1; // 13.3
  const podiumZBack = TOWER_D / 2 - 0.6;
  const podiumDepth = podiumZFront - podiumZBack;
  const podiumCenterZ = (podiumZFront + podiumZBack) / 2;

  const podiumTealDark = new THREE.MeshStandardMaterial({ color: 0x15566d, roughness: 0.48, metalness: 0.08 });
  const podiumRedCol = new THREE.MeshStandardMaterial({ color: 0xa8322d, roughness: 0.55, metalness: 0.04 });
  const collarPeach = new THREE.MeshStandardMaterial({ color: 0xd9a473, roughness: 0.58 });
  const lobbyTileMat = new THREE.MeshStandardMaterial({ color: 0xc8c0b0, roughness: 0.35, metalness: 0.05 });
  const darkFrameMat = new THREE.MeshStandardMaterial({ color: 0x1f2933, roughness: 0.4, metalness: 0.35 });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff1cc,
    emissive: 0xffc86b,
    emissiveIntensity: 0.85,
    roughness: 0.3
  });
  const grilleMat = new THREE.MeshStandardMaterial({
    map: createTransomGrilleTexture(),
    roughness: 0.5,
    metalness: 0.3
  });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x2e6b2e, roughness: 0.92 });
  const podiumFlags = [];

  // Ground-level concrete steps / podium apron transition
  const apron = new THREE.Mesh(new THREE.BoxGeometry(podiumW + 2.2, 0.32, podiumDepth + 2.0), mat.sidewalk);
  apron.position.set(0, 0.16, podiumCenterZ + 0.5);
  apron.receiveShadow = true;
  podiumGroup.add(apron);

  const step1 = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.18, 1.4), mat.sidewalk);
  step1.position.set(0, 0.09, podiumZFront + 1.05);
  step1.receiveShadow = true;
  podiumGroup.add(step1);

  // Podium structural roof slab & base wall behind colonnade
  const podiumRoof = new THREE.Mesh(
    new THREE.BoxGeometry(podiumW, 0.45, podiumDepth),
    podiumTealDark
  );
  podiumRoof.position.set(0, PODIUM_H + 0.1, podiumCenterZ);
  podiumRoof.castShadow = true;
  podiumRoof.receiveShadow = true;
  podiumGroup.add(podiumRoof);

  // Continuous deep cerulean-teal overhanging fascia beam
  const fasciaBeam = new THREE.Mesh(
    new THREE.BoxGeometry(podiumW + 0.5, 1.45, 0.9),
    mat.podiumTeal
  );
  fasciaBeam.position.set(0, PODIUM_H + 0.48, podiumZFront + 0.15);
  fasciaBeam.castShadow = true;
  podiumGroup.add(fasciaBeam);

  // Left & right two-story glazed podium wing walls (leaving center open for recessed lobby)
  [-9.1, 9.1].forEach((wx) => {
    const wingGlass = new THREE.Mesh(new THREE.BoxGeometry(8.4, PODIUM_H - 0.5, 0.32), mat.glass);
    wingGlass.position.set(wx, PODIUM_H / 2 + 0.05, podiumZFront - 1.35);
    podiumGroup.add(wingGlass);

    // Mid-level horizontal peach spandrel band across wing facades
    const wingBand = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.72, 0.85), collarPeach);
    wingBand.position.set(wx, PODIUM_H * 0.5, podiumZFront - 1.05);
    wingBand.castShadow = true;
    podiumGroup.add(wingBand);

    // Window mullions on wing bays
    for (let m = -2; m <= 2; m++) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, PODIUM_H - 0.5, 0.42), darkFrameMat);
      mullion.position.set(wx + m * 1.65, PODIUM_H / 2 + 0.05, podiumZFront - 1.35);
      podiumGroup.add(mullion);
    }
  });

  // Side return teal fascias for left & right podium edges
  [-1, 1].forEach((side) => {
    const sideFascia = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.45, podiumDepth + 0.9),
      podiumTealDark
    );
    sideFascia.position.set(side * (podiumW / 2 + 0.1), PODIUM_H + 0.48, podiumCenterZ + 0.15);
    sideFascia.castShadow = true;
    podiumGroup.add(sideFascia);
  });

  // Red cylindrical columns with peach-beige mid-level collar bands + notched teal canopy bays
  const colXs = [-12.5, -8.8, -4.4, 4.4, 8.8, 12.5];
  colXs.forEach((cx, idx) => {
    // Heavy crimson/terracotta cylindrical column
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, PODIUM_H, 16), podiumRedCol);
    col.position.set(cx, PODIUM_H / 2, podiumZFront - 0.18);
    col.castShadow = true;
    col.receiveShadow = true;
    podiumGroup.add(col);

    // Rounded/boxed peach-beige structural collar band at 1st/2nd floor mid-level
    const collarBox = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.88, 1.22), collarPeach);
    collarBox.position.set(cx, PODIUM_H * 0.5, podiumZFront - 0.18);
    collarBox.castShadow = true;
    podiumGroup.add(collarBox);

    const collarRing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.92, 16), collarPeach);
    collarRing.position.set(cx, PODIUM_H * 0.5, podiumZFront - 0.18);
    podiumGroup.add(collarRing);

    // Rhythmic protruding rectangular cerulean-teal canopy bay aligned above each column
    const bay = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.56, 1.35), mat.podiumTeal);
    bay.position.set(cx, PODIUM_H + 0.5, podiumZFront + 0.72);
    bay.castShadow = true;
    podiumGroup.add(bay);

    // Small blue projecting ATM box sign on inner-left column (index 2, x = -4.4)
    if (idx === 2) {
      const atmTex = createATMSignTexture();
      const atmMat = new THREE.MeshStandardMaterial({ map: atmTex, roughness: 0.4 });
      // the scene's 0.18 x 1.05 x 0.68 box turned a quarter (rotation.y = PI / 2), built turned
      const atmBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.05, 0.18), [
        podiumTealDark, podiumTealDark, podiumTealDark, podiumTealDark, atmMat, atmMat
      ]);
      atmBox.position.set(cx + 0.75, 2.35, podiumZFront + 0.35);
      atmBox.castShadow = true;
      podiumGroup.add(atmBox);

      const atmBracket = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.12), darkFrameMat);
      atmBracket.position.set(cx + 0.38, 2.35, podiumZFront + 0.12);
      podiumGroup.add(atmBracket);
    }
  });

  // Raised "SUVAVOU HOUSE" signage centered on the cerulean-teal fascia over the entrance bay
  const signTex = createSuvavouSignTexture();
  const signPlate = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 1.02, 0.16),
    [
      podiumTealDark, podiumTealDark, podiumTealDark, podiumTealDark,
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.35, metalness: 0.08 }),
      podiumTealDark
    ]
  );
  signPlate.position.set(0, PODIUM_H + 0.48, podiumZFront + 0.68);
  podiumGroup.add(signPlate);

  // -------------------------------------------------------------------------
  // Recessed Double-Height Central Entrance Lobby
  // -------------------------------------------------------------------------
  const lobbyW = 7.9;
  const lobbyFloor = new THREE.Mesh(new THREE.BoxGeometry(lobbyW + 0.4, 0.14, 4.4), lobbyTileMat);
  lobbyFloor.position.set(0, 0.32, podiumZFront - 2.0);
  lobbyFloor.receiveShadow = true;
  podiumGroup.add(lobbyFloor);

  // Interior ceiling soffit & warm recessed ceiling lights
  const lobbyCeil = new THREE.Mesh(new THREE.BoxGeometry(lobbyW, 0.2, 4.2), mat.butterShade);
  lobbyCeil.position.set(0, PODIUM_H - 0.15, podiumZFront - 2.0);
  podiumGroup.add(lobbyCeil);

  [-2.1, 0, 2.1].forEach((lx) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.55), warmGlowMat);
    panel.position.set(lx, PODIUM_H - 0.26, podiumZFront - 1.8);
    podiumGroup.add(panel);
  });

  // (the scene's lobby PointLight is left out: night.js brightens the glow panels instead)

  // Side inner walls of the recessed alcove
  [-lobbyW / 2, lobbyW / 2].forEach((swx) => {
    const alcoveSide = new THREE.Mesh(new THREE.BoxGeometry(0.35, PODIUM_H, 4.2), podiumTealDark);
    alcoveSide.position.set(swx, PODIUM_H / 2, podiumZFront - 2.0);
    podiumGroup.add(alcoveSide);
  });

  // Back dark-framed glass curtain wall
  const backWallGlass = new THREE.Mesh(new THREE.BoxGeometry(lobbyW, PODIUM_H - 0.2, 0.22), mat.glass);
  backWallGlass.position.set(0, PODIUM_H / 2, podiumZFront - 3.9);
  podiumGroup.add(backWallGlass);

  // Decorative vertical transom grille above the double entrance doors
  const transomGrille = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 0.14), grilleMat);
  transomGrille.position.set(0, 4.15, podiumZFront - 3.72);
  podiumGroup.add(transomGrille);

  // Double glass entrance doors & dark frame
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.9, 2.85, 0.28), darkFrameMat);
  doorFrame.position.set(0, 1.72, podiumZFront - 3.75);
  podiumGroup.add(doorFrame);

  [-0.88, 0.88].forEach((dx) => {
    const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.58, 0.34), mat.glass);
    doorGlass.position.set(dx, 1.62, podiumZFront - 3.75);
    podiumGroup.add(doorGlass);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.65, 8), mat.silver);
    handle.position.set(dx > 0 ? dx - 0.62 : dx + 0.62, 1.38, podiumZFront - 3.5);
    podiumGroup.add(handle);
  });

  // Ground-level manicured green hedge connecting toward the left annex
  const hedge = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.1, 1.25), hedgeMat);
  hedge.position.set(-10.2, 0.65, podiumZFront + 1.15);
  hedge.castShadow = true;
  hedge.receiveShadow = true;
  podiumGroup.add(hedge);

  // Angled Fiji flagpoles projecting from upper podium edge just left of "SUVAVOU HOUSE"
  [-2.4, -1.1].forEach((fx, i) => {
    const angPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.2, 8), mat.silver);
    angPole.position.set(fx, PODIUM_H + 2.15, podiumZFront + 1.65);
    angPole.rotation.x = 0.62;
    angPole.castShadow = true;
    podiumGroup.add(angPole);

    const pFlagGeo = new THREE.PlaneGeometry(1.9, 1.0, 16, 8);
    const pFlag = new THREE.Mesh(
      pFlagGeo,
      new THREE.MeshStandardMaterial({ map: createFijiFlagTexture(), roughness: 0.6, side: THREE.DoubleSide })
    );
    pFlag.position.set(fx + 0.92, PODIUM_H + 3.05 - i * 0.15, podiumZFront + 2.65);
    pFlag.rotation.y = 0.18;
    podiumGroup.add(pFlag);
    podiumFlags.push({ mesh: pFlag, geo: pFlagGeo, phase: i * 1.4 });
  });

  // =========================================================================
  // 7. Left Low Annex (Pale Cream-Yellow + Sealed Sky-Blue Corrugated Gable Roof)
  // =========================================================================
  const annexGroup = new THREE.Group();
  annexGroup.position.set(-15.5, 0, 8.2);
  building.add(annexGroup);

  const AX_W = 11.2;
  const AX_D = 7.6;
  const AX_H = 3.0;
  const RIDGE_H = 1.45;

  const annexBody = new THREE.Mesh(new THREE.BoxGeometry(AX_W, AX_H, AX_D), mat.annexWall);
  annexBody.position.y = AX_H / 2;
  annexBody.castShadow = true;
  annexBody.receiveShadow = true;
  annexGroup.add(annexBody);

  // Solid extruded gable ends closing the roof tightly with ZERO gaps
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-AX_D / 2, 0);
  gableShape.lineTo(AX_D / 2, 0);
  gableShape.lineTo(0, RIDGE_H);
  gableShape.closePath();

  const gableGeom = new THREE.ExtrudeGeometry(gableShape, { depth: AX_W, bevelEnabled: false });
  gableGeom.rotateY(Math.PI / 2);
  const gableMesh = new THREE.Mesh(gableGeom, mat.annexWall);
  gableMesh.position.set(-AX_W / 2, AX_H, 0);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  annexGroup.add(gableMesh);

  // Overhanging sky-blue corrugated roof slopes matching the exact gable angle
  const slopeAngle = Math.atan2(RIDGE_H, AX_D / 2);
  const slopeLen = Math.hypot(RIDGE_H, AX_D / 2) + 0.65;

  const roofSlopeFront = new THREE.Mesh(new THREE.BoxGeometry(AX_W + 0.9, 0.16, slopeLen), mat.annexRoof);
  roofSlopeFront.position.set(0, AX_H + RIDGE_H / 2 - 0.02, (AX_D / 2) * 0.5 + 0.15);
  roofSlopeFront.rotation.x = slopeAngle;
  roofSlopeFront.castShadow = true;
  annexGroup.add(roofSlopeFront);

  const roofSlopeBack = new THREE.Mesh(new THREE.BoxGeometry(AX_W + 0.9, 0.16, slopeLen), mat.annexRoof);
  roofSlopeBack.position.set(0, AX_H + RIDGE_H / 2 - 0.02, -(AX_D / 2) * 0.5 - 0.15);
  roofSlopeBack.rotation.x = -slopeAngle;
  roofSlopeBack.castShadow = true;
  annexGroup.add(roofSlopeBack);

  // Blue ridge cap sealing the top peak
  const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(AX_W + 0.95, 0.18, 0.36), mat.podiumTeal);
  ridgeCap.position.set(0, AX_H + RIDGE_H + 0.05, 0);
  annexGroup.add(ridgeCap);

  // Clean blue fascia boards along the front & back eaves
  const fasciaFront = new THREE.Mesh(new THREE.BoxGeometry(AX_W + 0.95, 0.24, 0.12), mat.podiumTeal);
  fasciaFront.position.set(0, AX_H - 0.12, AX_D / 2 + 0.58);
  annexGroup.add(fasciaFront);

  const fasciaBack = fasciaFront.clone();
  fasciaBack.position.z = -(AX_D / 2 + 0.58);
  annexGroup.add(fasciaBack);

  // Dark steel perimeter fence & reddish-brown curb posts
  for (let fx = -21.5; fx <= -9.5; fx += 2.4) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.45, 0.42), mat.curbRed);
    post.position.set(fx, 0.72, 13.6);
    post.castShadow = true;
    building.add(post);
  }
  const fenceRail = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.95, 0.1), mat.railing);
  fenceRail.position.set(-15.5, 0.9, 13.6);
  building.add(fenceRail);

  // Flagpole + Fiji Flag
  const poleX = -8.2;
  const poleZ = 15.6;
  const poleH = 12.6;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, poleH, 12), mat.silver);
  pole.position.set(poleX, poleH / 2, poleZ);
  pole.castShadow = true;
  building.add(pole);

  const flagGeo = new THREE.PlaneGeometry(4.4, 2.2, 24, 10);
  const flagMesh = new THREE.Mesh(
    flagGeo,
    new THREE.MeshStandardMaterial({ map: createFijiFlagTexture(), roughness: 0.6, side: THREE.DoubleSide })
  );
  flagMesh.position.set(poleX + 2.25, poleH - 1.35, poleZ);
  flagMesh.castShadow = true;
  building.add(flagMesh);

  // =========================================================================
  // 8. (part) Lush Tropical Palms
  // =========================================================================
  function createPalm(height, scale = 1) {
    const palm = new THREE.Group();
    const segs = 7;
    for (let i = 0; i < segs; i++) {
      const t = i / segs;
      const s = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24 * (1 - t * 0.45), 0.32 * (1 - t * 0.45), height / segs + 0.18, 7),
        mat.trunk
      );
      s.position.set(Math.sin(t * 1.1) * 0.65, (i + 0.5) * (height / segs), 0);
      s.rotation.z = -t * 0.14;
      s.castShadow = true;
      palm.add(s);
    }
    const cy = height;
    const cx = Math.sin(1.1) * 0.65;
    for (let f = 0; f < 10; f++) {
      const ang = (f / 10) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.62, 4.6, 4), mat.frond);
      frond.scale.set(0.42, 1, 1.45);
      frond.position.set(cx + Math.cos(ang) * 1.65, cy + 0.35, Math.sin(ang) * 1.65);
      frond.rotation.z = -Math.cos(ang) * 1.18;
      frond.rotation.x = Math.sin(ang) * 1.18;
      frond.castShadow = true;
      palm.add(frond);
    }
    palm.scale.setScalar(scale);
    return palm;
  }

  const palms = [
    [-23.8, 12.2, 13.0, 1.2],
    [-20.8, 7.6, 15.2, 0.92],
    [-27.5, 10.5, 8.5, 1.1],
    [21.8, 10.2, 13.2, 1.08],
    [28.5, 12.0, 9.5, 1.18]
  ].map(([x, h, z, s]) => ({ x, z, h, s, build: () => createPalm(h, s) }));

  return { mat, podiumTealDark, warmGlowMat, glass: [mat.glass], podiumFlags, flagMesh, palms, TOWER_H, PODIUM_H };
}
