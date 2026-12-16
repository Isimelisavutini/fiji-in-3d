// Shared photorealistic 3D architecture for FHL Tower (Fijian Holdings Limited Tower),
// Lot 3, Corner of Gordon Street & Thurston Street (extending back to Gorrie Street), Suva CBD, Fiji.
// Used by both the live 3D Suva city (/city/) and the standalone Featured Property showcase.

export const FHL_TOWER_OSM_INDEX = 1208;
export const FHL_TOWER_HEIGHT = 62.04;
export const FHL_TOWER_STOREYS = 18;
export const FHL_GORDON_THURSTON_CORNER = { x: -900.3, z: 482.5 };
export const FHL_TOWER_SITE_CENTER = { x: -920.5, z: 517.5 };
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

    // Reflective architectural blue-teal curtain wall tint matching real sunset/daylight photos
    const g = actx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#446f85');
    g.addColorStop(0.5, '#2b5064');
    g.addColorStop(1, '#3b6278');
    actx.fillStyle = g;
    actx.fillRect(0, 0, w, h);

    // Alpha map: dark opaque mullions & spandrels (1.0), semi-transparent vision glass (~0.56)
    const lc = document.createElement('canvas');
    lc.width = w;
    lc.height = h;
    const lctx = lc.getContext('2d');
    lctx.fillStyle = '#909090';
    lctx.fillRect(0, 0, w, h);

    // Roughness map: mirror-smooth glass (dark), satin aluminum frames (mid-bright)
    const rc = document.createElement('canvas');
    rc.width = w;
    rc.height = h;
    const rctx = rc.getContext('2d');
    rctx.fillStyle = '#121212';
    rctx.fillRect(0, 0, w, h);

    const floorsPerTile = 4;
    const floorH = h / floorsPerTile;
    for (let f = 0; f < floorsPerTile; f++) {
      const y = f * floorH;
      // Dark architectural spandrel band hiding the floor slab edge
      actx.fillStyle = '#142028';
      actx.fillRect(0, y, w, 38);
      lctx.fillStyle = '#f2f2f2';
      lctx.fillRect(0, y, w, 38);
      rctx.fillStyle = '#505050';
      rctx.fillRect(0, y, w, 38);

      // Subtle architectural transom bar
      actx.fillStyle = '#1e303b';
      actx.fillRect(0, y + 38, w, 5);
      lctx.fillStyle = '#d8d8d8';
      lctx.fillRect(0, y + 38, w, 5);

      // Faint sky-reflection vertical sheen per pane
      const panes = 8;
      const paneW = w / panes;
      for (let p = 0; p < panes; p++) {
        const px = p * paneW;
        const sheen = actx.createLinearGradient(px, y + 43, px + paneW, y + floorH);
        sheen.addColorStop(0, 'rgba(185, 224, 240, 0.13)');
        sheen.addColorStop(0.55, 'rgba(18, 42, 56, 0.05)');
        sheen.addColorStop(1, 'rgba(155, 206, 228, 0.11)');
        actx.fillStyle = sheen;
        actx.fillRect(px + 6, y + 43, paneW - 12, floorH - 46);
      }
    }

    // Crisp vertical aluminum mullions
    const panes = 8;
    const paneW = w / panes;
    for (let p = 0; p < panes; p++) {
      const x = p * paneW;
      actx.fillStyle = '#151c22';
      actx.fillRect(x, 0, 10, h);
      lctx.fillStyle = '#ffffff';
      lctx.fillRect(x, 0, 10, h);
      rctx.fillStyle = '#585858';
      rctx.fillRect(x, 0, 10, h);
    }

    const mk = (canvas, isColor) => {
      const t = new THREE.CanvasTexture(canvas);
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = anisotropy;
      return t;
    };

    return {
      albedo: mk(ac, true),
      alpha: mk(lc, false),
      roughness: mk(rc, false),
    };
  }

  function createOfficeCeilingTexture() {
    if (!hasCanvas) return null;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2b3238';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#fff0cc';
    for (let y = 26; y < 256; y += 56) {
      ctx.fillRect(16, y, 96, 16);
      ctx.fillRect(140, y, 96, 16);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  }

  function createSignTexture() {
    if (!hasCanvas) return null;
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 192;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);

    ctx.shadowColor = 'rgba(255, 206, 104, 0.72)';
    ctx.shadowBlur = 18;
    const grad = ctx.createLinearGradient(0, 32, 0, 152);
    grad.addColorStop(0, '#fff4cf');
    grad.addColorStop(0.5, '#f6cd6b');
    grad.addColorStop(1, '#d79e3b');
    ctx.fillStyle = grad;
    ctx.font = '800 104px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FHL TOWER', c.width / 2, c.height / 2 + 4);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  }

  function createHeightBarTexture() {
    if (!hasCanvas) return null;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#181c20';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#f4c542';
    ctx.fillRect(0, 0, 44, 64);
    ctx.fillRect(468, 0, 44, 64);
    ctx.fillStyle = '#f8e38c';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HEIGHT LIMIT 2.2M', c.width / 2, c.height / 2 + 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  }

  // Exact full-lot curved-L plan filling the Lot 3 parcel from Gordon/Thurston corner (-X,+Z)
  // all the way back to Gorrie Street (+X), clearing #384 (+Z) and #386 (-Z).
  // Shape Y is negated with CCW winding so rotateX(-PI/2) maps (x, y) -> (x, -y) cleanly into (lx, lz).
  function createPodiumFootprintShape(inset = 0) {
    const k = inset;
    const s = new THREE.Shape();
    // Rear Gorrie St edge (+34.0) -> NE Gordon St edge (-14.2 -> sy=+14.2) -> sweeping curved prow -> step-in around #384 -> SW wing (+5.8 -> sy=-5.8)
    s.moveTo(34.0 - k, 14.2 - k);
    s.lineTo(-16.0 + k * 0.5, 14.2 - k);
    s.bezierCurveTo(
      -26.5 + k, 13.8 - k,
      -29.0 + k, 2.5,
      -26.0 + k, -7.5 + k * 0.5,
    );
    s.bezierCurveTo(
      -23.2 + k, -15.5 + k,
      -13.5 + k * 0.5, -16.5 + k,
      -8.5, -13.0 + k,
    );
    s.bezierCurveTo(
      -6.8, -11.5 + k,
      -6.8, -8.0 + k,
      -6.2, -5.8 + k,
    );
    s.lineTo(34.0 - k, -5.8 + k);
    s.lineTo(34.0 - k, 14.2 - k);
    return s;
  }

  function createTowerFootprintShape(inset = 0) {
    const k = inset;
    const s = new THREE.Shape();
    s.moveTo(31.5 - k, 13.6 - k);
    s.lineTo(-15.5 + k * 0.5, 13.6 - k);
    s.bezierCurveTo(
      -25.5 + k, 13.2 - k,
      -28.0 + k, 2.2,
      -25.0 + k, -7.2 + k * 0.5,
    );
    s.bezierCurveTo(
      -22.2 + k, -14.5 + k,
      -13.2 + k * 0.5, -15.2 + k,
      -8.5, -11.8 + k,
    );
    s.bezierCurveTo(
      -7.0, -10.4 + k,
      -7.0, -7.2 + k,
      -6.4, -5.2 + k,
    );
    s.lineTo(31.5 - k, -5.2 + k);
    s.lineTo(31.5 - k, 13.6 - k);
    return s;
  }

  function extrudeVertical(shape, height, yBase, uvScale = 0.048, floorTileH = 13.2) {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: height,
      bevelEnabled: false,
      curveSegments: 40,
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

  // Evaluate a cubic bezier curve in world XZ (x, z)
  function evalBezierXZ(p0, p1, p2, p3, t) {
    const mt = 1 - t;
    const x = mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0];
    const z = mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1];
    const tx = 3 * mt * mt * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
    const tz = 3 * mt * mt * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
    const len = Math.hypot(tx, tz) || 1;
    // Outward normal for clockwise traversal from (-26, 7.5) toward (-8.5, 13.0) is (-tz/len, tx/len)
    return { x, z, tx: tx / len, tz: tz / len, nx: -tz / len, nz: tx / len };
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
    metalness: 0.24,
    roughness: 0.08,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.75,
  });

  const matCharcoal = new THREE.MeshStandardMaterial({ color: 0x161b20, roughness: 0.46, metalness: 0.60 });
  const matDarkCore = new THREE.MeshStandardMaterial({ color: 0x101519, roughness: 0.62, metalness: 0.42 });
  const matMullion = new THREE.MeshStandardMaterial({ color: 0x13191f, roughness: 0.34, metalness: 0.74 });
  const matSilverTrim = new THREE.MeshStandardMaterial({ color: 0xcbd3da, roughness: 0.28, metalness: 0.72 });
  const matConcreteCore = new THREE.MeshStandardMaterial({ color: 0x353c42, roughness: 0.85, metalness: 0.08 });
  const matFloorSlab = new THREE.MeshStandardMaterial({ color: 0x454d54, roughness: 0.80, metalness: 0.1 });
  const matWhiteBooth = new THREE.MeshStandardMaterial({ color: 0xedeae2, roughness: 0.65, metalness: 0.05 });
  const matRampConcrete = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.88, metalness: 0.04 });
  const matKerbYellow = new THREE.MeshStandardMaterial({ color: 0xe6b82e, roughness: 0.58, metalness: 0.08 });

  const ceilingTex = createOfficeCeilingTexture();
  const matCeilingGlow = new THREE.MeshStandardMaterial({
    color: 0xd9d2c4,
    map: ceilingTex,
    emissive: new THREE.Color(0xffe1a6),
    emissiveMap: ceilingTex,
    emissiveIntensity: 0.42,
    roughness: 0.55,
  });

  const matLobbyGlass = new THREE.MeshPhysicalMaterial({
    color: 0xf4dca8,
    emissive: new THREE.Color(0xffca72),
    emissiveIntensity: 0.52,
    roughness: 0.08,
    metalness: 0.14,
    reflectivity: 1.0,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
  });

  const matWarmTimber = new THREE.MeshStandardMaterial({
    color: 0xb98249,
    emissive: new THREE.Color(0xd99242),
    emissiveIntensity: 0.48,
    roughness: 0.5,
  });

  // =========================================================================
  // ZONE 1: GROUND ARRIVAL LOBBY, CANOPY, RAILINGS & THURSTON ST RAMP (0 -> 4.8 m)
  // =========================================================================
  const lobbyMesh = new THREE.Mesh(extrudeVertical(createTowerFootprintShape(0.8), 4.8, 0, 0.05), matLobbyGlass);
  lobbyMesh.name = 'fhl-lobby';
  lobbyMesh.castShadow = true;
  lobbyMesh.receiveShadow = true;
  buildingGroup.add(lobbyMesh);

  // Dark structural ground colonnade columns wrapping the podium perimeter
  const podiumShape = createPodiumFootprintShape(0);
  const podiumEdgePts = podiumShape.getSpacedPoints(46);
  for (let i = 0; i < podiumEdgePts.length; i += 2) {
    const p = podiumEdgePts[i];
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.40, 4.8, 12), matCharcoal);
    col.position.set(p.x, 2.4, -p.y);
    col.castShadow = true;
    col.receiveShadow = true;
    buildingGroup.add(col);
  }

  // Front curved prow reference frame (matches sunset photo: facing Gordon & Thurston corner)
  const prowB0 = [-26.0, 7.5];
  const prowB1 = [-23.2, 15.5];
  const prowB2 = [-13.5, 16.5];
  const prowB3 = [-8.5, 13.0];
  const prowMid = evalBezierXZ(prowB0, prowB1, prowB2, prowB3, 0.42);
  const prowFacingYaw = Math.atan2(prowMid.nx, prowMid.nz);

  // Cantilevered glass & steel spider-fin corner entrance canopy directly on the curved prow
  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'fhl-entrance-canopy';
  const canopyPivot = new THREE.Group();
  canopyPivot.position.set(prowMid.x + prowMid.nx * 1.45, 4.35, prowMid.z + prowMid.nz * 1.45);
  canopyPivot.rotation.y = prowFacingYaw;

  const canopyFrame = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.14, 3.6), matCharcoal);
  canopyPivot.add(canopyFrame);
  const canopyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 0.16, 3.35),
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
  canopyGlass.position.y = 0.06;
  canopyPivot.add(canopyGlass);

  for (let f = -4.2; f <= 4.2; f += 1.68) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.40, 3.55), matSilverTrim);
    fin.position.set(f, -0.18, 0);
    canopyPivot.add(fin);
  }
  canopyGroup.add(canopyPivot);
  buildingGroup.add(canopyGroup);

  // Corner arrival plaza slab, low stainless railings & tropical planter strip (visible in front photo)
  const plazaSlab = new THREE.Mesh(extrudeVertical(createPodiumFootprintShape(-1.35), 0.16, 0.02, 0.04), matRampConcrete);
  plazaSlab.receiveShadow = true;
  buildingGroup.add(plazaSlab);

  const matFoliageDark = new THREE.MeshStandardMaterial({ color: 0x225431, roughness: 0.86 });
  const matFoliageMid = new THREE.MeshStandardMaterial({ color: 0x2f703f, roughness: 0.82 });
  const railPostGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.05, 6);
  const shrubGeo = new THREE.DodecahedronGeometry(0.55, 1);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const p = evalBezierXZ([-16.0, -14.2], [-26.5, -13.8], [-29.0, -2.5], [-26.0, 7.5], t);
    const post = new THREE.Mesh(railPostGeo, matSilverTrim);
    post.position.set(p.x + p.nx * 1.15, 0.62, p.z + p.nz * 1.15);
    buildingGroup.add(post);
    if (i % 2 === 1) {
      const sh = new THREE.Mesh(shrubGeo, i % 4 === 1 ? matFoliageDark : matFoliageMid);
      sh.position.set(p.x + p.nx * 0.65, 0.58, p.z + p.nz * 0.65);
      sh.scale.set(1.2, 0.72, 1.1);
      buildingGroup.add(sh);
    }
  }

  // Thurston St car-park entry ramp, white security booth & HEIGHT LIMIT 2.2M bar (right side of front photo)
  const rampPt = evalBezierXZ(prowB0, prowB1, prowB2, prowB3, 0.86);
  const rampGroup = new THREE.Group();
  rampGroup.name = 'fhl-carpark-ramp';
  rampGroup.position.set(rampPt.x + rampPt.nx * 0.4, 0, rampPt.z + rampPt.nz * 0.4);
  rampGroup.rotation.y = Math.atan2(rampPt.nx, rampPt.nz);

  // Sloped concrete ramp climbing into podium
  const rampSlab = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.35, 8.2), matRampConcrete);
  rampSlab.position.set(0, 1.25, -2.2);
  rampSlab.rotation.x = 0.24;
  rampSlab.receiveShadow = true;
  rampGroup.add(rampSlab);

  // White security gatehouse booth centered on the ramp island
  const booth = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.75, 2.1), matWhiteBooth);
  booth.position.set(0.3, 1.45, 0.8);
  booth.castShadow = true;
  rampGroup.add(booth);
  const boothWindow = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.95, 1.3), matCharcoal);
  boothWindow.position.set(0.3, 1.95, 1.0);
  rampGroup.add(boothWindow);

  // Yellow/black kerbs & overhead HEIGHT LIMIT 2.2M bar
  const kerbL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 5.4), matKerbYellow);
  kerbL.position.set(-3.1, 0.22, -0.4);
  rampGroup.add(kerbL);
  const kerbR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 5.4), matKerbYellow);
  kerbR.position.set(3.2, 0.22, -0.4);
  rampGroup.add(kerbR);

  const heightBarTex = createHeightBarTexture();
  const heightBar = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.42, 0.16),
    new THREE.MeshStandardMaterial({
      color: heightBarTex ? 0xffffff : 0xf4c542,
      map: heightBarTex,
      roughness: 0.4,
    }),
  );
  heightBar.position.set(0, 3.35, 1.55);
  rampGroup.add(heightBar);

  // Boom barrier arm
  const boomArm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.08), matKerbYellow);
  boomArm.position.set(2.0, 1.05, 1.55);
  rampGroup.add(boomArm);
  buildingGroup.add(rampGroup);

  // =========================================================================
  // ZONE 2: 3-LEVEL DARK CHARCOAL VERTICAL-LOUVERED PODIUM (4.8 -> 14.4 m)
  // =========================================================================
  const mezzanineGlow = new THREE.Mesh(new THREE.BoxGeometry(11.4, 3.8, 1.0), matWarmTimber);
  mezzanineGlow.position.set(prowMid.x - prowMid.nx * 0.55, 7.1, prowMid.z - prowMid.nz * 0.55);
  mezzanineGlow.rotation.y = prowFacingYaw;
  buildingGroup.add(mezzanineGlow);

  const podiumCore = new THREE.Mesh(extrudeVertical(createPodiumFootprintShape(0.45), 9.6, 4.8, 0.04), matDarkCore);
  podiumCore.name = 'fhl-louvered-podium';
  podiumCore.castShadow = true;
  podiumCore.receiveShadow = true;
  buildingGroup.add(podiumCore);

  // Dense vertical dark-charcoal aluminum louver battens wrapping entire 61.5 m podium
  const louverPts = podiumShape.getSpacedPoints(320);
  const battenGeo = new THREE.BoxGeometry(0.16, 9.85, 0.56);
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
    const rail = new THREE.Mesh(extrudeVertical(createPodiumFootprintShape(0.15), 0.24, py, 0.04), matCharcoal);
    buildingGroup.add(rail);
  }

  // Curved brushed-gold FHL TOWER signage mounted cleanly +0.62 m OUTSIDE the dark louvers
  // so it hugs the sweeping curved prow with zero z-fighting or louver clipping!
  const signTex = createSignTexture();
  const matSign = new THREE.MeshStandardMaterial({
    color: signTex ? 0xffffff : 0xf2cc7c,
    map: signTex,
    transparent: Boolean(signTex),
    emissive: new THREE.Color(0xf6ca6e),
    emissiveMap: signTex,
    emissiveIntensity: 0.92,
    roughness: 0.24,
    metalness: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const signSegs = 14;
  const signT0 = 0.08;
  const signT1 = 0.76;
  const signOffset = 0.62;
  const signY0 = 9.75;
  const signY1 = 11.75;
  const signPos = [];
  const signUv = [];
  const signIdx = [];
  for (let i = 0; i <= signSegs; i++) {
    const u = i / signSegs;
    const t = signT0 + (signT1 - signT0) * u;
    const p = evalBezierXZ(prowB0, prowB1, prowB2, prowB3, t);
    const ox = p.x + p.nx * signOffset;
    const oz = p.z + p.nz * signOffset;
    signPos.push(ox, signY0, oz, ox, signY1, oz);
    signUv.push(u, 0, u, 1);
    if (i < signSegs) {
      const a = i * 2;
      signIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const signGeo = new THREE.BufferGeometry();
  signGeo.setAttribute('position', new THREE.Float32BufferAttribute(signPos, 3));
  signGeo.setAttribute('uv', new THREE.Float32BufferAttribute(signUv, 2));
  signGeo.setIndex(signIdx);
  signGeo.computeVertexNormals();
  const signMesh = new THREE.Mesh(signGeo, matSign);
  signMesh.name = 'FHL TOWER signage';
  buildingGroup.add(signMesh);

  // Level 5 Landscaped Podium Terrace along the Gorrie St rear podium edge
  const terracePlanter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 17.6), matFoliageDark);
  terracePlanter.position.set(32.6, 14.65, -4.2);
  buildingGroup.add(terracePlanter);

  const bushGeo = new THREE.DodecahedronGeometry(0.85, 1);
  for (let i = 0; i < 8; i++) {
    const bz = -11.6 + i * 2.15;
    const bush = new THREE.Mesh(bushGeo, i % 2 === 0 ? matFoliageDark : matFoliageMid);
    bush.position.set(32.6, 15.2, bz);
    bush.scale.set(1.1, 0.72, 1.15);
    bush.castShadow = true;
    buildingGroup.add(bush);
  }

  // =========================================================================
  // ZONE 3: 13-STOREY CURVED GLASS TOWER FILLING FULL LOT 3 (14.4 -> 57.3 m)
  // =========================================================================
  const towerShape = createTowerFootprintShape(0);
  const interiorShape = createTowerFootprintShape(0.6);

  // Elongated central reinforced-concrete elevator & service core
  const centralCore = new THREE.Mesh(new THREE.BoxGeometry(26.0, 44.5, 8.2), matConcreteCore);
  centralCore.position.set(4.0, 36.6, -4.2);
  buildingGroup.add(centralCore);

  // Real horizontal interior floor slabs + luminous LED office ceilings (13 office levels)
  const officeLevels = 13;
  const officeStartY = 14.4;
  const floorStep = 42.9 / officeLevels;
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

  // Perimeter interior structural columns behind the glass
  const innerColPts = interiorShape.getSpacedPoints(26);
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

  // Real 3D extruded vertical aluminum mullion fins around the entire curved-L tower
  const mullionPts = towerShape.getSpacedPoints(124);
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
  // ZONE 4: LEVEL 18 SKY LOUNGE, CROWN PARAPET & MECHANICAL PENTHOUSE (57.3 -> 62.04 m)
  // =========================================================================
  const l18Slab = new THREE.Mesh(slabGeo, matFloorSlab);
  l18Slab.position.y = 57.3;
  buildingGroup.add(l18Slab);

  const l18Ceil = new THREE.Mesh(ceilGeo, matCeilingGlow);
  l18Ceil.position.y = 60.55;
  buildingGroup.add(l18Ceil);

  // Level 18 rooftop terrace foliage inside the curved front prow
  for (let i = 0; i < 8; i++) {
    const t = 0.1 + (i / 7) * 0.8;
    const p = evalBezierXZ(prowB0, prowB1, prowB2, prowB3, t);
    const bush = new THREE.Mesh(bushGeo, i % 2 === 0 ? matFoliageDark : matFoliageMid);
    bush.position.set(p.x - p.nx * 3.0, 58.3, p.z - p.nz * 3.0);
    bush.scale.set(1.1, 0.85, 1.1);
    buildingGroup.add(bush);
  }

  const skySuiteMesh = new THREE.Mesh(extrudeVertical(towerShape, 3.7, 57.3, 0.055, floorStep * 4), matCurtainWall);
  skySuiteMesh.name = 'fhl-level-18';
  skySuiteMesh.castShadow = true;
  buildingGroup.add(skySuiteMesh);

  // Slim metallic roof cornice cap & crisp dark top rail matching the real sunset silhouette
  const crownCap = new THREE.Mesh(extrudeVertical(towerShape, 0.96, 61.0, 0.04), matSilverTrim);
  crownCap.name = 'fhl-crown';
  crownCap.castShadow = true;
  crownCap.receiveShadow = true;
  buildingGroup.add(crownCap);

  const crownLip = new THREE.Mesh(extrudeVertical(createTowerFootprintShape(-0.26), 0.24, 61.85, 0.04), matMullion);
  buildingGroup.add(crownLip);

  // Recessed rooftop mechanical penthouse along the rear wing (matches Google Earth rooftop HVAC plant)
  const mechCore = new THREE.Mesh(new THREE.BoxGeometry(28.0, 3.6, 10.6), matSilverTrim);
  mechCore.name = 'fhl-mechanical-core';
  mechCore.position.set(8.5, 63.8, -4.2);
  mechCore.castShadow = true;
  buildingGroup.add(mechCore);

  const mechVent = new THREE.Mesh(new THREE.BoxGeometry(26.2, 1.5, 10.72), matCharcoal);
  mechVent.position.set(8.5, 64.0, -4.2);
  buildingGroup.add(mechVent);

  return {
    buildingGroup,
    matCurtainWall,
    matLobbyGlass,
    matSign,
    matCeilingGlow,
    matWarmTimber,
    // Used by the suite tour (tour.js) to fit interiors inside the curved-L floor plate.
    createTowerFootprintShape,
    officeStartY,
    floorStep,
  };
}
