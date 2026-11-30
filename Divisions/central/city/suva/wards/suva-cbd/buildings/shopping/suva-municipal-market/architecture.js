export function createMarketArchitecture(THREE) {
  function makeCorrugatedTexture(baseHex, darkHex, lightHex, repeatX = 10, repeatY = 5, weathered = true) {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    const ribs = 36;
    const rw = size / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * rw;
      const g = ctx.createLinearGradient(x, 0, x + rw, 0);
      g.addColorStop(0.0, darkHex);
      g.addColorStop(0.42, baseHex);
      g.addColorStop(0.66, lightHex);
      g.addColorStop(1.0, darkHex);
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, rw, size);
    }

    if (weathered) {
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(55, 48, 42, 0.14)' : 'rgba(180, 175, 168, 0.10)';
        ctx.fillRect(Math.random() * size, Math.random() * size, 3 + Math.random() * 14, 18 + Math.random() * 70);
      }
    }
    ctx.fillStyle = 'rgba(30, 28, 26, 0.24)';
    for (let y = 0; y < size; y += 128) ctx.fillRect(0, y, size, 3);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSignTexture(mainText, subText, bg, border, fg, subFg, fontSize = 60) {
    const w = 1024, h = 192;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fg;
    ctx.font = `900 ${fontSize}px Arial, sans-serif`;
    ctx.fillText(mainText, w / 2, subText ? h / 2 - 16 : h / 2);
    if (subText) {
      ctx.fillStyle = subFg;
      ctx.font = '700 26px Arial, sans-serif';
      ctx.fillText(subText, w / 2, h / 2 + 44);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeUNWomenBannerTexture() {
    const w = 512, h = 160;
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0d9488';
    ctx.fillRect(0, 0, w, h);
    // White center rectangle with bold UN WOMEN text
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(66, 22, w - 132, h - 44);
    ctx.fillStyle = '#0284c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillText('UN WOMEN', w / 2, h / 2 + 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeDiamondPlaqueTexture(numStr) {
    const s = 128;
    const c = document.createElement('canvas');
    c.width = c.height = s;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#5c191c';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, s - 16, s - 16);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 68px Arial, sans-serif';
    ctx.fillText(numStr, s / 2, s / 2 + 4);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeConcreteTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8f969e';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7000; i++) {
      const v = 122 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 2})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 24);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Instantiate textures & shared materials
  const matWeatheredRoof = new THREE.MeshStandardMaterial({
    map: makeCorrugatedTexture('#857e74', '#635d55', '#9e978d', 11, 5, true),
    roughness: 0.62, metalness: 0.30, side: THREE.DoubleSide
  });
  const matOctagonRoof = new THREE.MeshStandardMaterial({
    map: makeCorrugatedTexture('#94918a', '#706e68', '#b0ada6', 6, 3, true),
    roughness: 0.54, metalness: 0.34, side: THREE.DoubleSide
  });
  const matBeigeRoof = new THREE.MeshStandardMaterial({
    map: makeCorrugatedTexture('#d8cbb6', '#baa990', '#e9decb', 10, 3, false),
    roughness: 0.55, metalness: 0.20, side: THREE.DoubleSide
  });
  const matMaroonRoof = new THREE.MeshStandardMaterial({
    map: makeCorrugatedTexture('#5c2326', '#3d1517', '#753135', 6, 2, false),
    roughness: 0.58, metalness: 0.28, side: THREE.DoubleSide
  });

  const matCreamWall = new THREE.MeshStandardMaterial({ color: 0xeee6d6, roughness: 0.84 });
  const matYellowWall = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.72 });
  const matMaroonDado = new THREE.MeshStandardMaterial({ color: 0x561d20, roughness: 0.78 });
  const matRedTruss = new THREE.MeshStandardMaterial({ color: 0x9b1c1c, roughness: 0.45, metalness: 0.48 });
  const matLimeGreen = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.72 });
  const matTealCanopy = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.68, side: THREE.DoubleSide });
  const matUNBanner = new THREE.MeshStandardMaterial({ map: makeUNWomenBannerTexture(), roughness: 0.65, side: THREE.DoubleSide });
  const matGreyTarp = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.75, side: THREE.DoubleSide });
  const matBlueTarp = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.72, side: THREE.DoubleSide });
  const matPaleBlueWall = new THREE.MeshStandardMaterial({ color: 0x9cb4c9, roughness: 0.80 });
  const matMustardCinema = new THREE.MeshStandardMaterial({ color: 0xea9b16, roughness: 0.72 });
  const matConcrete = new THREE.MeshStandardMaterial({ map: makeConcreteTexture(), roughness: 0.88 });
  const matBridgeConcrete = new THREE.MeshStandardMaterial({ color: 0xc2c8cf, roughness: 0.80 });
  const matSeawall = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.92 });
  const matDarkSteel = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.55 });
  const matWhiteSteel = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.45 });
  const matWoodTable = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.85 });
  const matSkylightGlass = new THREE.MeshPhysicalMaterial({ color: 0x475569, roughness: 0.15, metalness: 0.25, transparent: true, opacity: 0.78 });
  const matPendantBulb = new THREE.MeshStandardMaterial({ color: 0xfff3d1, emissive: 0xffb84d, emissiveIntensity: 0.35 });

  const matSignSuperButcher = new THREE.MeshStandardMaterial({ map: makeSignTexture('SUPER BUTCHER', '', '#f8fafc', '#1e293b', '#111827', '#111827', 86), roughness: 0.4 });
  const matSignSuvaMarket = new THREE.MeshStandardMaterial({ map: makeSignTexture('SUVA MUNICIPAL MARKET', 'FRESH PRODUCE • YAQONA • SPICES', '#0f5c52', '#fbbf24', '#ffffff', '#fde68a', 60), roughness: 0.4 });
  const matSignPolice = new THREE.MeshStandardMaterial({ map: makeSignTexture('MARKET POLICE POST', 'FIJI POLICE FORCE', '#1e3a8a', '#ffffff', '#ffffff', '#bfdbfe', 62), roughness: 0.4 });
  const matSignTebara = new THREE.MeshStandardMaterial({ map: makeSignTexture('TEBARA HALAL MEATS', 'SUVA', '#065f46', '#fde047', '#ffffff', '#fef08a', 62), roughness: 0.4 });
  const matPlaque2 = new THREE.MeshStandardMaterial({ map: makeDiamondPlaqueTexture('2'), roughness: 0.5 });
  const matPlaque5 = new THREE.MeshStandardMaterial({ map: makeDiamondPlaqueTexture('5'), roughness: 0.5 });

  // Helper: True 4-slope hipped roof
  function createHippedRoof(lenX, widZ, heightY, ridgeX, mat) {
    const hx = lenX / 2, hz = widZ / 2, rx = ridgeX / 2;
    const pos = new Float32Array([
      -hx, 0, hz,  hx, 0, hz,  rx, heightY, 0,
      -hx, 0, hz,  rx, heightY, 0, -rx, heightY, 0,
       hx, 0, -hz, -hx, 0, -hz, -rx, heightY, 0,
       hx, 0, -hz, -rx, heightY, 0, rx, heightY, 0,
      -hx, 0, -hz, -hx, 0, hz, -rx, heightY, 0,
       hx, 0, hz,  hx, 0, -hz, rx, heightY, 0
    ]);
    const uvs = new Float32Array([
      0,0, 1,0, 0.8,1,  0,0, 0.8,1, 0.2,1,
      0,0, 1,0, 0.8,1,  0,0, 0.8,1, 0.2,1,
      0,0, 1,0, 0.5,1,  0,0, 1,0, 0.5,1
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // =======================================================================
  // 4. SUVA MUNICIPAL MARKET COMPLEX (ROTATED -38 DEG NW–SE)
  // =======================================================================
  const marketComplex = new THREE.Group();




  const HALL_L = 54, HALL_W = 32, FLOOR_Y = 0.35, EAVE_Y = 8.6;

  // 4.1 Main 1950s Double-Storey Market Hall
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(HALL_L + 2, FLOOR_Y, HALL_W + 2), new THREE.MeshStandardMaterial({ color: 0xb6bcc4, roughness: 0.82 }));
  plinth.position.y = FLOOR_Y / 2;
  plinth.receiveShadow = true;
  marketComplex.add(plinth);

  // Structural columns & upper cream facade
  [-26, -17, -8.5, 0, 8.5, 17, 26].forEach(cx => {
    [-15.2, 15.2].forEach(cz => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, EAVE_Y, 0.65), matCreamWall);
      col.position.set(cx, EAVE_Y / 2, cz);
      col.castShadow = true;
      marketComplex.add(col);
    });
  });

  const upperBandSW = new THREE.Mesh(new THREE.BoxGeometry(HALL_L, 3.6, 0.35), matCreamWall);
  upperBandSW.position.set(0, 6.7, HALL_W / 2);
  const upperBandNE = upperBandSW.clone();
  upperBandNE.position.z = -HALL_W / 2;
  const upperBandNW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, HALL_W), matCreamWall);
  upperBandNW.position.set(-HALL_L / 2, 6.7, 0);
  marketComplex.add(upperBandSW, upperBandNE, upperBandNW);

  // Main weathered grey-brown corrugated hipped roof + TWO rectangular clerestory roof lanterns
  const mainRoof = createHippedRoof(HALL_L + 2.6, HALL_W + 2.6, 3.9, 32, matWeatheredRoof);
  mainRoof.position.y = EAVE_Y;
  marketComplex.add(mainRoof);

  [-11.5, 11.5].forEach(lx => {
    const lantern = new THREE.Group();
    lantern.position.set(lx, EAVE_Y + 2.1, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.0, 10.6), matCreamWall);
    base.position.y = 1.0;
    base.castShadow = true;
    const cap = createHippedRoof(13.4, 11.8, 0.65, 9.6, matBeigeRoof);
    cap.position.y = 2.0;
    lantern.add(base, cap);
    marketComplex.add(lantern);
  });

  // 4.2 ICONIC YELLOW & MAROON COVERED WALKWAY WITH RED STEEL ROOF TRUSSES (SW Frontage)
  const corridorGroup = new THREE.Group();
  corridorGroup.position.set(0, 0, HALL_W / 2);
  marketComplex.add(corridorGroup);

  // Concrete walkway floor
  const walkFloor = new THREE.Mesh(new THREE.BoxGeometry(HALL_L, 0.25, 6.4), new THREE.MeshStandardMaterial({ color: 0x646a73, roughness: 0.85 }));
  walkFloor.position.set(0, 0.125, 3.2);
  walkFloor.receiveShadow = true;
  corridorGroup.add(walkFloor);

  // Bright Yellow Stall Wall with Dark Maroon Lower Dado & Open Serving Windows
  const stallWallLen = 40;
  const dado = new THREE.Mesh(new THREE.BoxGeometry(stallWallLen, 0.72, 0.36), matMaroonDado);
  dado.position.set(4, 0.36, 0.15);
  corridorGroup.add(dado);

  // Lower yellow counter wall under serving windows + upper yellow frieze above windows
  const yellowLower = new THREE.Mesh(new THREE.BoxGeometry(stallWallLen, 0.65, 0.34), matYellowWall);
  yellowLower.position.set(4, 1.05, 0.15);
  const yellowUpper = new THREE.Mesh(new THREE.BoxGeometry(stallWallLen, 1.35, 0.34), matYellowWall);
  yellowUpper.position.set(4, 3.25, 0.15);
  corridorGroup.add(yellowLower, yellowUpper);

  // Dark interior stall backing behind open serving windows + vertical yellow mullions + maroon diamond plaques ('2', '5')
  const stallBack = new THREE.Mesh(new THREE.BoxGeometry(stallWallLen, 2.6, 0.2), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }));
  stallBack.position.set(4, 2.0, -1.6);
  corridorGroup.add(stallBack);

  for (let sx = -14; sx <= 22; sx += 4.5) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.36), matYellowWall);
    mullion.position.set(sx, 2.05, 0.15);
    corridorGroup.add(mullion);

    // Counter goods inside window
    const goods = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.38, 0.7), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.75 }));
    goods.position.set(sx + 2.25, 1.42, -0.35);
    corridorGroup.add(goods);

    // Maroon diamond-shaped stall number plaques ('5' and '2')
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.06), (Math.round(sx) % 2 === 0) ? matPlaque5 : matPlaque2);
    plaque.position.set(sx + 2.25, 3.35, 0.35);
    plaque.rotation.z = Math.PI / 4;
    corridorGroup.add(plaque);
  }

  // Outer Row of Yellow-and-Maroon Concrete Columns + Red Steel Roof Trusses + Corrugated Roof
  const trussRoof = new THREE.Mesh(new THREE.BoxGeometry(HALL_L, 0.14, 7.2), matWeatheredRoof);
  trussRoof.position.set(0, 4.75, 3.3);
  trussRoof.rotation.x = 0.08;
  trussRoof.castShadow = true;
  corridorGroup.add(trussRoof);

  const interiorPointLights = [];
  for (let tx = -24; tx <= 24; tx += 6) {
    // Outer yellow concrete column base with maroon plinth + red steel upper post
    const colPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), matYellowWall);
    colPlinth.position.set(tx, 0.75, 6.0);
    const redPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.1, 8), matRedTruss);
    redPost.position.set(tx, 3.0, 6.0);
    corridorGroup.add(colPlinth, redPost);

    // Red-painted exposed steel roof truss spanning from yellow wall to outer red post
    const bottomChord = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 6.0), matRedTruss);
    bottomChord.position.set(tx, 3.85, 3.0);
    const topChord = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 6.1), matRedTruss);
    topChord.position.set(tx, 4.45, 3.0);
    topChord.rotation.x = 0.08;
    corridorGroup.add(bottomChord, topChord);

    // Diagonal red truss web struts
    for (let wz = 0.6; wz <= 5.4; wz += 1.2) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 0.06), matRedTruss);
      strut.position.set(tx, 4.12, wz);
      strut.rotation.x = (Math.round(wz) % 2 === 0) ? 0.55 : -0.55;
      corridorGroup.add(strut);
    }

    // Hanging corridor fluorescent/warm light
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.2), matPendantBulb);
    bulb.position.set(tx, 3.76, 3.0);
    corridorGroup.add(bulb);
  }

  // Warm interior point lights for Night / Sunset glow
  [-12, 6, 24].forEach(lx => {
    const pl = new THREE.PointLight(0xffb85c, 0.0, 28, 1.6);
    pl.position.set(lx, 3.4, 3.0);
    corridorGroup.add(pl);
    interiorPointLights.push(pl);
  });

  // 4.3 FRESH'ET SUPER BUTCHER (Curved Harris Rd West Corner — Bright Lime-Green Walls & Maroon Overhang)
  const butcherGroup = new THREE.Group();
  butcherGroup.position.set(-22.5, 0, HALL_W / 2 - 0.5);
  marketComplex.add(butcherGroup);

  const butcherWall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.5, 4.2), matLimeGreen);
  butcherWall.position.set(0, 1.75, 0);
  butcherWall.castShadow = true;
  butcherWall.receiveShadow = true;

  const butcherGlass = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.6, 0.14), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.6 }));
  butcherGlass.position.set(0, 1.85, 2.12);

  // Dark maroon/reddish corrugated roof overhang supported by grey steel posts
  const butcherOverhang = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.22, 6.2), matMaroonRoof);
  butcherOverhang.position.set(-0.5, 3.85, 2.2);
  butcherOverhang.rotation.x = 0.08;
  butcherOverhang.castShadow = true;

  const butcherFascia = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.65, 0.16), matMaroonDado);
  butcherFascia.position.set(-0.5, 3.65, 5.25);

  const butcherSign = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.72, 0.18), matSignSuperButcher);
  butcherSign.position.set(-2.2, 3.68, 5.38);

  [-5.6, -1.2, 3.8].forEach(px => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.7, 8), matDarkSteel);
    post.position.set(px, 1.85, 4.9);
    butcherGroup.add(post);
  });

  // Red-and-white bollards along the curved Harris Rd concrete curb
  for (let bi = 0; bi < 4; bi++) {
    const bPos = new THREE.Group();
    bPos.position.set(-7.5 + bi * 2.6, 0, 6.4);
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.45, 8), matWhiteSteel);
    b1.position.y = 0.22;
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    b2.position.y = 0.62;
    bPos.add(b1, b2);
    butcherGroup.add(bPos);
  }

  butcherGroup.add(butcherWall, butcherGlass, butcherOverhang, butcherFascia, butcherSign);

  // 4.4 ICONIC 8-SIDED OCTAGONAL PAVILION / ROTUNDA (SE Corner)
  const octGroup = new THREE.Group();
  octGroup.position.set(35.0, 0, 3.5);
  marketComplex.add(octGroup);

  const OCT_R = 13.0, OCT_EAVE = 8.4;
  const octPlinth = new THREE.Mesh(new THREE.CylinderGeometry(OCT_R + 0.8, OCT_R + 1.0, FLOOR_Y, 8), matConcrete);
  octPlinth.position.y = FLOOR_Y / 2;
  octPlinth.rotation.y = Math.PI / 8;
  octGroup.add(octPlinth);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.72, OCT_EAVE, 0.72), matCreamWall);
    col.position.set(Math.cos(a) * (OCT_R - 0.5), OCT_EAVE / 2, Math.sin(a) * (OCT_R - 0.5));
    col.rotation.y = -a;
    col.castShadow = true;
    octGroup.add(col);
  }

  const octFascia = new THREE.Mesh(new THREE.CylinderGeometry(OCT_R + 0.15, OCT_R + 0.15, 2.0, 8, 1, true), matCreamWall);
  octFascia.position.y = OCT_EAVE - 1.0;
  octFascia.rotation.y = Math.PI / 8;
  const octRoof = new THREE.Mesh(new THREE.ConeGeometry(OCT_R + 1.2, 4.6, 8), matOctagonRoof);
  octRoof.position.y = OCT_EAVE + 2.3;
  octRoof.rotation.y = Math.PI / 8;
  octRoof.castShadow = true;
  octGroup.add(octFascia, octRoof);

  // Central Octagonal Skylight Cupola with 8 White Radial Ribs
  const cupY = OCT_EAVE + 3.45, cupR = 3.6;
  const cupGlass = new THREE.Mesh(new THREE.ConeGeometry(cupR, 2.2, 8), matSkylightGlass);
  cupGlass.position.y = cupY + 1.5;
  cupGlass.rotation.y = Math.PI / 8;
  octGroup.add(cupGlass);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, Math.hypot(cupR + 0.15, 2.25)), matWhiteSteel);
    rib.position.set(Math.cos(a) * (cupR / 2), cupY + 1.55, Math.sin(a) * (cupR / 2));
    rib.rotation.order = 'YXZ';
    rib.rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
    rib.rotation.x = Math.atan2(2.25, cupR + 0.15);
    octGroup.add(rib);
  }

  const octSign = new THREE.Mesh(new THREE.BoxGeometry(9.0, 1.6, 0.22), matSignSuvaMarket);
  octSign.position.set(0, OCT_EAVE - 1.4, OCT_R - 0.1);
  octGroup.add(octSign);

  // 4.5 NE BEIGE EXTENSION SHED, NW ANNEX, 7 WHITE TENTS & MARKET POLICE POST
  const neAnnex = new THREE.Group();
  neAnnex.position.set(2.0, 0, -22.0);
  const neRoof = createHippedRoof(56, 11.5, 1.5, 50, matBeigeRoof);
  neRoof.position.y = 5.4;
  neAnnex.add(neRoof);
  for (let x = -24; x <= 24; x += 8) {
    [-4.8, 4.8].forEach(z => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 5.4, 8), matWhiteSteel);
      p.position.set(x, 2.7, z);
      neAnnex.add(p);
    });
  }
  marketComplex.add(neAnnex);

  const nwAnnex = new THREE.Group();
  nwAnnex.position.set(-32.0, 0, -9.0);
  const nwBody = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.4, 18.5), matCreamWall);
  nwBody.position.y = 2.2;
  const nwRoof = createHippedRoof(7.2, 19.2, 0.9, 1.5, matBeigeRoof);
  nwRoof.position.y = 4.4;
  nwAnnex.add(nwBody, nwRoof);
  marketComplex.add(nwAnnex);

  // 7 White Pyramid Vendor Tents
  const matWhiteTent = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.7, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const tent = new THREE.Group();
    tent.position.set(-15.5 + i * 5.2, 0, -31.8);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.4, 4), matWhiteTent);
    cap.position.y = 3.1;
    cap.rotation.y = Math.PI / 4;
    cap.castShadow = true;
    tent.add(cap);
    marketComplex.add(tent);
  }

  // Market Police Post
  const police = new THREE.Group();
  police.position.set(33.5, 0, -25.0);
  const ppBody = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.6, 5.6), matCreamWall);
  ppBody.position.y = 1.8;
  const ppRoof = createHippedRoof(9.2, 6.4, 1.0, 4.4, matBeigeRoof);
  ppRoof.position.y = 3.6;
  const ppSign = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.0, 0.16), matSignPolice);
  ppSign.position.set(0, 3.2, -2.9);
  ppSign.rotation.y = Math.PI;
  police.add(ppBody, ppRoof, ppSign);
  marketComplex.add(police);

  // =======================================================================

  return { marketComplex, matWeatheredRoof, matBeigeRoof, matCreamWall, matRedTruss, matTealCanopy, matUNBanner, matGreyTarp, matBlueTarp, matPaleBlueWall, matMustardCinema, matConcrete, matBridgeConcrete, matSeawall, matDarkSteel, matWhiteSteel, matPendantBulb, matSignTebara, corridorGroup, interiorPointLights };
}
