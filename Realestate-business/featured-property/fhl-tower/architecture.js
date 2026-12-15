// Shared photorealistic 3D architecture for FHL Tower (Fijian Holdings Limited Tower),
// Lot 3, Corner of Gordon Street & Thurston Street, Suva CBD, Fiji.
// Used by both the live 3D Suva city (/city/) and the standalone Featured Property showcase.

export const FHL_TOWER_OSM_INDEX = 1208;
export const FHL_TOWER_HEIGHT = 62.04;
export const FHL_TOWER_STOREYS = 18;
export const FHL_GORDON_THURSTON_CORNER = { x: -900.3, z: 482.5 };
export const FHL_TOWER_SITE_CENTER = { x: -911.0, z: 515.5 };
export const FHL_TOWER_YAW = Math.atan2(-0.749, -0.662);

export function createFhlTowerArchitecture(THREE, anisotropy = 1) {
  const hasCanvas = typeof document !== 'undefined';

  // High-detail transparent curtain wall glass + crisp mullion/spandrel normal/roughness feel
  function createCurtainWallTextures() {
    if (!hasCanvas) return { albedo: null, alpha: null, roughness: null };

    const w = 1024;
    const h = 1024;

    const ac = document.createElement('canvas');
    ac.width = w;
    ac.height = h;
    const actx = ac.getContext('2d');

    // Subtle reflective architectural blue-grey tint
    const g = actx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#4f7a90');
    g.addColorStop(0.5, '#355c70');
    g.addColorStop(1, '#446c80');
    actx.fillStyle = g;
    actx.fillRect(0, 0, w, h);

    // Alpha map: dark opaque mullions & spandrels (1.0), semi-transparent vision glass (~0.52)
    // so the real recessed interior floor slabs, columns, and LED ceilings show cleanly through!
    const lc = document.createElement('canvas');
    lc.width = w;
    lc.height = h;
    const lctx = lc.getContext('2d');
    lctx.fillStyle = '#888888'; // ~53% glass opacity -> reflects sky while revealing real interiors
    lctx.fillRect(0, 0, w, h);

    // Roughness map: mirror-smooth glass (dark), satin aluminum frames (mid-bright)
    const rc = document.createElement('canvas');
    rc.width = w;
    rc.height = h;
    const rctx = rc.getContext('2d');
    rctx.fillStyle = '#141414';
    rctx.fillRect(0, 0, w, h);

    const floorsPerTile = 4;
    const floorH = h / floorsPerTile;
    for (let f = 0; f < floorsPerTile; f++) {
      const y = f * floorH;
      // Dark architectural spandrel band hiding the floor slab edge
      actx.fillStyle = '#18252d';
      actx.fillRect(0, y, w, 40);
      lctx.fillStyle = '#f2f2f2';
      lctx.fillRect(0, y, w, 40);
      rctx.fillStyle = '#525252';
      rctx.fillRect(0, y, w, 40);

      // Slim mid-transom bar
      actx.fillStyle = '#202f38';
      actx.fillRect(0, y + 40, w, 5);
      lctx.fillStyle = '#d8d8d8';
      lctx.fillRect(0, y + 40, w, 5);
    }

    const cols = 8;
    const colW = w / cols;
    for (let i = 0; i < cols; i++) {
      const x = i * colW;
      actx.fillStyle = '#162128';
      actx.fillRect(x, 0, 10, h);
      lctx.fillStyle = '#fafafa';
      lctx.fillRect(x, 0, 10, h);
      rctx.fillStyle = '#606060';
      rctx.fillRect(x, 0, 10, h);
    }

    const albedo = new THREE.CanvasTexture(ac);
    albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping;
    albedo.colorSpace = THREE.SRGBColorSpace;
    albedo.anisotropy = anisotropy;

    const alpha = new THREE.CanvasTexture(lc);
    alpha.wrapS = alpha.wrapT = THREE.RepeatWrapping;
    alpha.anisotropy = anisotropy;

    const roughness = new THREE.CanvasTexture(rc);
    roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;
    roughness.anisotropy = anisotropy;

    return { albedo, alpha, roughness };
  }

  function createInteriorCeilingTexture() {
    if (!hasCanvas) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#d8d3c8';
    ctx.fillRect(0, 0, 512, 512);
    // Warm architectural LED strip rows across the office ceiling
    ctx.fillStyle = '#fff5df';
    for (let y = 32; y < 512; y += 64) {
      for (let x = 24; x < 512; x += 96) {
        ctx.fillRect(x, y, 64, 14);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSignTexture() {
    if (!hasCanvas) return null;
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.font = '700 108px "Plus Jakarta Sans", Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Brushed champagne-gold architectural lettering
    const grad = ctx.createLinearGradient(0, 30, 0, 160);
    grad.addColorStop(0, '#fff0c2');
    grad.addColorStop(0.5, '#e6bc68');
    grad.addColorStop(1, '#c79540');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(255, 212, 128, 0.5)';
    ctx.shadowBlur = 16;
    ctx.fillText('FHL TOWER', c.width / 2, c.height / 2 + 4);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  }

  // Sweeping curved-L plan matching the real FHL Tower (rounded corner prow at -X,+Z after rotateX(-PI/2))
  function createTowerFootprintShape(inset = 0) {
    const s = new THREE.Shape();
    const k = inset;
    s.moveTo(-14.5 + k, 10.5 - k);
    s.lineTo(-14.8 + k, -2.5);
    s.bezierCurveTo(
      -14.8 + k, -9.8 + k * 0.7,
      -8.8 + k * 0.7, -14.2 + k,
      -1.8, -12.6 + k,
    );
    s.bezierCurveTo(
      3.2 - k * 0.5, -11.4 + k,
      3.6 - k * 0.4, -4.2 + k,
      5.8 - k * 0.5, -4.2 + k,
    );
    s.lineTo(15.5 - k, -4.2 + k);
    s.lineTo(15.5 - k, 10.5 - k);
    s.lineTo(-14.5 + k, 10.5 - k);
    return s;
  }

  function createPodiumFootprintShape() {
    const s = new THREE.Shape();
    s.moveTo(-15.4, 11.4);
    s.lineTo(-15.6, -2.8);
    s.bezierCurveTo(-15.6, -10.6, -9.4, -15.2, -1.8, -13.5);
    s.bezierCurveTo(3.6, -12.2, 4.0, -5.2, 6.4, -5.2);
    s.lineTo(22.5, -5.2);
    s.lineTo(22.5, 11.4);
    s.lineTo(-15.4, 11.4);
    return s;
  }

  function extrudeVertical(shape, height, yBase, uvScale = 0.048, floorTileH = 13.2) {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments: 36,
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, yBase, 0);

    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = Math.abs(norm.getY(i));
      if (ny < 0.5) {
        const nx = Math.abs(norm.getX(i));
        const horiz = nx > 0.7 ? z : x;
        uv.setXY(i, horiz * uvScale, (y - yBase) / floorTileH);
      }
    }
    uv.needsUpdate = true;
    return geo;
  }

  const buildingGroup = new THREE.Group();
  buildingGroup.name = 'fhl-tower';

  const { albedo: glassAlbedo, alpha: glassAlpha, roughness: glassRough } = createCurtainWallTextures();
  const matCurtainWall = new THREE.MeshPhysicalMaterial({
    color: glassAlbedo ? 0xffffff : 0x355c70,
    map: glassAlbedo,
    alphaMap: glassAlpha,
    roughnessMap: glassRough,
    transparent: Boolean(glassAlpha),
    opacity: glassAlpha ? 0.96 : 0.72,
    roughness: 0.08,
    metalness: 0.28,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.75,
    side: THREE.DoubleSide,
  });

  const matCharcoal = new THREE.MeshStandardMaterial({ color: 0x171c21, roughness: 0.48, metalness: 0.58 });
  const matMullion = new THREE.MeshStandardMaterial({ color: 0x1d2730, roughness: 0.36, metalness: 0.72 });
  const matDarkCore = new THREE.MeshStandardMaterial({ color: 0x1e252c, roughness: 0.76, metalness: 0.22 });
  const matConcreteCore = new THREE.MeshStandardMaterial({ color: 0x8f9496, roughness: 0.85, metalness: 0.05 });
  const matSilverTrim = new THREE.MeshStandardMaterial({ color: 0xe2e7ec, roughness: 0.24, metalness: 0.78 });
  const matWarmTimber = new THREE.MeshStandardMaterial({
    color: 0xb6864f,
    emissive: new THREE.Color(0xffb866),
    emissiveIntensity: 0.28,
    roughness: 0.55,
  });
  const matFloorSlab = new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: 0.88, metalness: 0.04 });
  const ceilingTex = createInteriorCeilingTexture();
  const matCeilingGlow = new THREE.MeshStandardMaterial({
    color: 0xf7f2e8,
    map: ceilingTex,
    emissive: new THREE.Color(0xffe1a8),
    emissiveMap: ceilingTex,
    emissiveIntensity: 0.32,
    roughness: 0.65,
  });

  const matLobbyGlass = new THREE.MeshPhysicalMaterial({
    color: 0x26414b,
    emissive: new THREE.Color(0xffcf82),
    emissiveIntensity: 0.22,
    transparent: true,
    opacity: 0.54,
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    envMapIntensity: 1.6,
  });

  // =========================================================================
  // ZONE 1: GROUND LOBBY, WARM TIMBER INTERIOR & GLASS CANOPY (0 -> 4.8 m)
  // =========================================================================
  const lobbyBackCore = new THREE.Mesh(extrudeVertical(createTowerFootprintShape(2.2), 4.7, 0.05), matWarmTimber);
  lobbyBackCore.name = 'fhl-lobby-interior';
  buildingGroup.add(lobbyBackCore);

  // Warm illuminated lobby ceiling soffit
  const lobbyCeiling = new THREE.Mesh(extrudeVertical(createTowerFootprintShape(0.4), 0.28, 4.45), matCeilingGlow);
  buildingGroup.add(lobbyCeiling);

  const lobbyMesh = new THREE.Mesh(extrudeVertical(createTowerFootprintShape(0.35), 4.8, 0, 0.05), matLobbyGlass);
  lobbyMesh.name = 'fhl-lobby';
  lobbyMesh.castShadow = true;
  lobbyMesh.receiveShadow = true;
  buildingGroup.add(lobbyMesh);

  // Ground structural granite-dark colonnade columns
  const podiumShape = createPodiumFootprintShape();
  const podiumEdgePts = podiumShape.getSpacedPoints(28);
  for (let i = 0; i < podiumEdgePts.length; i += 2) {
    const p = podiumEdgePts[i];
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 4.8, 12), matCharcoal);
    col.position.set(p.x, 2.4, -p.y);
    col.castShadow = true;
    col.receiveShadow = true;
    buildingGroup.add(col);
  }

  // Cantilevered glass & steel spider-fin corner entrance canopy
  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'fhl-entrance-canopy';
  const canopyFrame = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.14, 4.1), matCharcoal);
  canopyFrame.position.set(-5.8, 4.42, 14.3);
  canopyFrame.rotation.y = -0.35;
  canopyGroup.add(canopyFrame);

  const canopyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 0.16, 3.85),
    new THREE.MeshPhysicalMaterial({
      color: 0xaad8e8,
      transparent: true,
      opacity: 0.56,
      roughness: 0.08,
      metalness: 0.2,
      clearcoat: 1.0,
      envMapIntensity: 1.6,
    }),
  );
  canopyGlass.position.set(-5.8, 4.48, 14.3);
  canopyGlass.rotation.y = -0.35;
  canopyGroup.add(canopyGlass);

  for (let f = -3.8; f <= 3.8; f += 1.52) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 4.05), matSilverTrim);
    fin.position.set(-5.8 + f * Math.cos(-0.35), 4.24, 14.3 - f * Math.sin(-0.35));
    fin.rotation.y = -0.35;
    canopyGroup.add(fin);
  }
  buildingGroup.add(canopyGroup);

  // =========================================================================
  // ZONE 2: 3-LEVEL DARK CHARCOAL VERTICAL-LOUVERED PODIUM (4.8 -> 14.4 m)
  // =========================================================================
  // Recessed warm mezzanine glow behind the front corner louvers (matches real reference photo)
  const mezzanineGlow = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 4.2, 1.4),
    matWarmTimber,
  );
  mezzanineGlow.position.set(-5.4, 7.1, 12.3);
  mezzanineGlow.rotation.y = -0.35;
  buildingGroup.add(mezzanineGlow);

  const podiumCore = new THREE.Mesh(extrudeVertical(podiumShape, 9.6, 4.8, 0.04), matDarkCore);
  podiumCore.name = 'fhl-louvered-podium';
  podiumCore.scale.set(0.975, 1, 0.975);
  podiumCore.castShadow = true;
  podiumCore.receiveShadow = true;
  buildingGroup.add(podiumCore);

  // Dense vertical dark-charcoal aluminum louver battens wrapping entire podium
  const louverPts = podiumShape.getSpacedPoints(220);
  const battenGeo = new THREE.BoxGeometry(0.16, 9.85, 0.62);
  const battenInst = new THREE.InstancedMesh(battenGeo, matCharcoal, louverPts.length);
  battenInst.name = 'fhl-podium-louvers';
  const dummy = new THREE.Object3D();
  for (let i = 0; i < louverPts.length; i++) {
    const curr = louverPts[i];
    const next = louverPts[(i + 1) % louverPts.length];
    const dx = next.x - curr.x;
    const dz = -(next.y - curr.y);
    const angle = Math.atan2(dx, dz);
    dummy.position.set(curr.x, 9.65, -curr.y);
    dummy.rotation.set(0, angle + Math.PI / 2, 0);
    dummy.updateMatrix();
    battenInst.setMatrixAt(i, dummy.matrix);
  }
  battenInst.castShadow = true;
  battenInst.receiveShadow = true;
  buildingGroup.add(battenInst);

  // Horizontal podium structural band rails behind louvers
  for (const py of [8.0, 11.2, 14.35]) {
    const rail = new THREE.Mesh(extrudeVertical(podiumShape, 0.24, py, 0.04), matCharcoal);
    buildingGroup.add(rail);
  }

  // Brushed gold FHL TOWER signage mounted prominently above the curved entrance canopy
  const signTex = createSignTexture();
  const matSign = new THREE.MeshStandardMaterial({
    color: signTex ? 0xffffff : 0xf2cc7c,
    map: signTex,
    transparent: Boolean(signTex),
    emissive: new THREE.Color(0xf6ca6e),
    emissiveMap: signTex,
    emissiveIntensity: 0.72,
    roughness: 0.26,
    metalness: 0.72,
  });
  const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.8), matSign);
  signPlane.name = 'FHL TOWER signage';
  signPlane.position.set(-5.6, 10.6, 13.85);
  signPlane.rotation.y = -0.35;
  buildingGroup.add(signPlane);

  // Level 5 Landscaped Podium Terrace (east wing)
  const matFoliageDark = new THREE.MeshStandardMaterial({ color: 0x225431, roughness: 0.86 });
  const matFoliageMid = new THREE.MeshStandardMaterial({ color: 0x2f703f, roughness: 0.82 });
  const terracePlanter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.55, 14.6), matFoliageDark);
  terracePlanter.position.set(18.6, 14.65, -3.1);
  buildingGroup.add(terracePlanter);

  // Sculpted tropical terrace shrubs on Level 5 podium deck
  const bushGeo = new THREE.DodecahedronGeometry(0.95, 1);
  for (let i = 0; i < 12; i++) {
    const bx = 16.0 + (i % 3) * 2.4;
    const bz = -9.0 + Math.floor(i / 3) * 3.8;
    const bush = new THREE.Mesh(bushGeo, i % 2 === 0 ? matFoliageDark : matFoliageMid);
    bush.position.set(bx, 15.25, bz);
    bush.scale.set(1.25, 0.75, 1.15);
    bush.castShadow = true;
    buildingGroup.add(bush);
  }

  // =========================================================================
  // ZONE 3: 13-STOREY CURVED GLASS TOWER WITH REAL RECESSED INTERIORS (14.4 -> 57.3 m)
  // =========================================================================
  const towerShape = createTowerFootprintShape(0);
  const interiorShape = createTowerFootprintShape(0.55);

  // Central structural reinforced-concrete elevator & service core visible subtly inside
  const centralCore = new THREE.Mesh(new THREE.BoxGeometry(10.5, 44.5, 7.6), matConcreteCore);
  centralCore.position.set(0.5, 36.6, -1.5);
  buildingGroup.add(centralCore);

  // Real horizontal interior floor slabs + luminous LED office ceilings (13 office levels!)
  const officeLevels = 13;
  const officeStartY = 14.4;
  const floorStep = 42.9 / officeLevels; // 3.30 m floor-to-floor
  const slabGeo = extrudeVertical(interiorShape, 0.34, 0, 0.04);
  const ceilGeo = extrudeVertical(interiorShape, 0.08, 0, 0.04);

  for (let fl = 0; fl < officeLevels; fl++) {
    const y = officeStartY + fl * floorStep;
    const slab = new THREE.Mesh(slabGeo, matFloorSlab);
    slab.position.y = y;
    slab.receiveShadow = true;
    buildingGroup.add(slab);

    const ceil = new THREE.Mesh(ceilGeo, matCeilingGlow);
    ceil.position.y = y + floorStep - 0.42;
    buildingGroup.add(ceil);
  }

  // Perimeter interior structural columns behind the curved glass (authentic architectural depth!)
  const innerColPts = interiorShape.getSpacedPoints(18);
  const innerColGeo = new THREE.CylinderGeometry(0.28, 0.28, 43.0, 8);
  const innerColInst = new THREE.InstancedMesh(innerColGeo, matConcreteCore, innerColPts.length);
  for (let i = 0; i < innerColPts.length; i++) {
    dummy.position.set(innerColPts[i].x, 35.9, -innerColPts[i].y);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    innerColInst.setMatrixAt(i, dummy.matrix);
  }
  buildingGroup.add(innerColInst);

  // Outer see-through physical clearcoat curtain wall glass
  const towerMesh = new THREE.Mesh(extrudeVertical(towerShape, 42.9, 14.4, 0.055, floorStep * 4), matCurtainWall);
  towerMesh.name = 'fhl-curtain-wall';
  towerMesh.castShadow = true;
  towerMesh.receiveShadow = true;
  buildingGroup.add(towerMesh);

  // Real 3D extruded vertical aluminum mullion fins around the entire curved-L tower!
  const mullionPts = towerShape.getSpacedPoints(88);
  const mullionGeo = new THREE.BoxGeometry(0.11, 46.6, 0.28);
  const mullionInst = new THREE.InstancedMesh(mullionGeo, matMullion, mullionPts.length);
  mullionInst.name = 'fhl-3d-mullions';
  for (let i = 0; i < mullionPts.length; i++) {
    const curr = mullionPts[i];
    const next = mullionPts[(i + 1) % mullionPts.length];
    const dx = next.x - curr.x;
    const dz = -(next.y - curr.y);
    const angle = Math.atan2(dx, dz);
    dummy.position.set(curr.x, 37.7, -curr.y);
    dummy.rotation.set(0, angle + Math.PI / 2, 0);
    dummy.updateMatrix();
    mullionInst.setMatrixAt(i, dummy.matrix);
  }
  mullionInst.castShadow = true;
  buildingGroup.add(mullionInst);

  // =========================================================================
  // ZONE 4: LEVEL 18 SKY LOUNGE, ROOFTOP GREENERY & SILVER CROWN (57.3 -> 62.04 m)
  // =========================================================================
  const l18Slab = new THREE.Mesh(slabGeo, matFloorSlab);
  l18Slab.position.y = 57.3;
  buildingGroup.add(l18Slab);

  const l18Ceil = new THREE.Mesh(ceilGeo, matCeilingGlow);
  l18Ceil.position.y = 60.55;
  buildingGroup.add(l18Ceil);

  // Lush Level 18 rooftop terrace foliage visible behind the curved top glass
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const angle = -0.35 + t * 1.45;
    const bush = new THREE.Mesh(bushGeo, i % 2 === 0 ? matFoliageDark : matFoliageMid);
    bush.position.set(-4.0 - Math.sin(angle) * 7.8, 58.3, 3.5 + Math.cos(angle) * 7.2);
    bush.scale.set(1.1, 0.85, 1.1);
    buildingGroup.add(bush);
  }

  const skySuiteMesh = new THREE.Mesh(extrudeVertical(towerShape, 3.7, 57.3, 0.055, floorStep * 4), matCurtainWall);
  skySuiteMesh.name = 'fhl-level-18';
  skySuiteMesh.castShadow = true;
  buildingGroup.add(skySuiteMesh);

  // Slim beveled metallic silver roof cornice parapet cap
  const crownCap = new THREE.Mesh(extrudeVertical(towerShape, 1.04, 61.0, 0.04), matSilverTrim);
  crownCap.name = 'fhl-crown';
  crownCap.castShadow = true;
  crownCap.receiveShadow = true;
  buildingGroup.add(crownCap);

  // Subtle recessed metallic crown lip
  const crownLip = new THREE.Mesh(extrudeVertical(createTowerFootprintShape(-0.22), 0.34, 61.7, 0.04), matSilverTrim);
  buildingGroup.add(crownLip);

  // Recessed rooftop mechanical penthouse core with louvered mechanical vents
  const mechCore = new THREE.Mesh(new THREE.BoxGeometry(16.5, 3.8, 8.2), matSilverTrim);
  mechCore.name = 'fhl-mechanical-core';
  mechCore.position.set(2.0, 63.9, -4.0);
  mechCore.castShadow = true;
  buildingGroup.add(mechCore);

  const mechVent = new THREE.Mesh(new THREE.BoxGeometry(14.8, 1.6, 8.32), matCharcoal);
  mechVent.position.set(2.0, 64.1, -4.0);
  buildingGroup.add(mechVent);

  return {
    buildingGroup,
    matCurtainWall,
    matLobbyGlass,
    matSign,
    matCeilingGlow,
    matWarmTimber,
  };
}
