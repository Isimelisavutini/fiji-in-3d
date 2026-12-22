/* the way the hall lies on the map: its long side runs south-east */
export const MARKET_YAW = -0.635;

export function createMarketArchitecture(THREE) {
  function makeCorrugatedTexture(baseHex, darkHex, lightHex, repeatX = 10, repeatY = 5, weathered = true) {
    if (typeof document === 'undefined') return null;   // no canvas in the Node tests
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
    if (typeof document === 'undefined') return null;   // no canvas in the Node tests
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
    if (typeof document === 'undefined') return null;   // no canvas in the Node tests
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
    if (typeof document === 'undefined') return null;   // no canvas in the Node tests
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
    if (typeof document === 'undefined') return null;   // no canvas in the Node tests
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
  const matHexBand = new THREE.MeshStandardMaterial({ color: 0xeee6d6, roughness: 0.84, side: THREE.DoubleSide });
  const matPaving = new THREE.MeshStandardMaterial({ color: 0x9a9a94, roughness: 0.92 });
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

  // =======================================================================
  // 4. SUVA MUNICIPAL MARKET COMPLEX
  // =======================================================================
  // Every roof is at its real size and place, measured from the satellite view the user sent (Dec 2026)
  // after lining it up with the OpenStreetMap streets round the block. Heights are estimates.
  // Frame: origin at the middle of the main hall, +x south-east along the hall to the hexagon,
  // +z south-west to Usher Street. Turned by MARKET_YAW it sits on the map; `u, v` are this frame's x, z.
  const marketComplex = new THREE.Group();
  const HALL_L = 83, HALL_W = 37, FLOOR_Y = 0.35, EAVE_Y = 8.6;
  const WALK_L = 69.5, WALK_D = 9.6, WALK_U = -2.7, STALLS_U = 6;

  const mesh = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const block = (parent, w, h, d, mat, x, y, z) => mesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);
  // roof planes from corner points [x, y, z] in order round each plane; the iron's ribs run down the slope
  function planes(parent, list, mat) {
    const pos = [], uv = [];
    for (let P of list) {
      const n = new THREE.Vector3().crossVectors(new THREE.Vector3().subVectors(new THREE.Vector3(...P[1]), new THREE.Vector3(...P[0])), new THREE.Vector3().subVectors(new THREE.Vector3(...P[2]), new THREE.Vector3(...P[0])));
      if (n.y < 0) P = [...P].reverse();
      const across = Math.abs(n.x) > Math.abs(n.z);
      for (let i = 1; i + 1 < P.length; i++) for (const q of [P[0], P[i], P[i + 1]]) {
        pos.push(...q);
        uv.push(...(across ? [q[2] / 60, q[0] / 30] : [q[0] / 60, q[2] / 30]));
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    return mesh(parent, geo, mat);
  }
  // the four slopes from an outer rectangle [x0, z0, x1, z1] at y0 up to an inner one at y1
  const slopes = ([a, b, c, d], y0, [e, f, g, h], y1) => [
    [[a, y0, b], [c, y0, b], [g, y1, f], [e, y1, f]], [[c, y0, b], [c, y0, d], [g, y1, h], [g, y1, f]],
    [[c, y0, d], [a, y0, d], [e, y1, h], [g, y1, h]], [[a, y0, d], [a, y0, b], [e, y1, f], [e, y1, h]]];
  // a gable roof over a rectangle, its ridge along the longer side
  const gable = ([a, b, c, d], y, rise) => c - a > d - b
    ? [[[a, y, b], [c, y, b], [c, y + rise, (b + d) / 2], [a, y + rise, (b + d) / 2]], [[a, y, d], [c, y, d], [c, y + rise, (b + d) / 2], [a, y + rise, (b + d) / 2]]]
    : [[[a, y, b], [a, y, d], [(a + c) / 2, y + rise, d], [(a + c) / 2, y + rise, b]], [[c, y, b], [c, y, d], [(a + c) / 2, y + rise, d], [(a + c) / 2, y + rise, b]]];
  // a flat roof in the outline's shape, its top at y
  function flatRoof(parent, P, y, mat, thick = 0.22) {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: thick, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 60, uv.getY(i) / 30);
    return mesh(parent, geo, mat, 0, y - thick, 0);
  }
  const matProduce = [0x4caf50, 0xf2c14e, 0xe2543b, 0x8bc34a, 0xf28c28].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  let tables = 0;
  function stall(parent, x, z, turned = false) {
    const [w, d] = turned ? [1.3, 3] : [3, 1.3];
    block(parent, w, 0.8, d, matWoodTable, x, 0.2, z);
    for (const k of [-1, 0, 1]) block(parent, 0.75, 0.3, 0.75, matProduce[(tables + k + 1) % 5], x + (turned ? 0 : k), 1, z + (turned ? k : 0));
    tables++;
  }

  // 4.1 Main 1950s double-storey hall: 86 x 39.4 m of roof
  mesh(marketComplex, new THREE.BoxGeometry(HALL_L + 1.6, FLOOR_Y, HALL_W + 1.6), new THREE.MeshStandardMaterial({ color: 0xb6bcc4, roughness: 0.82 }), 1.3, FLOOR_Y / 2, 0);
  for (let i = 0; i <= 10; i++) for (const z of [-HALL_W / 2 + 0.6, HALL_W / 2 - 0.6]) block(marketComplex, 0.65, EAVE_Y, 0.65, matCreamWall, 1.3 + (i / 10 - 0.5) * (HALL_L - 1.3), 0, z);
  for (const z of [-HALL_W / 2, HALL_W / 2]) block(marketComplex, HALL_L, 4.05, 0.35, matCreamWall, 1.3, 4.9, z);
  for (const x of [1.3 - HALL_L / 2, 1.3 + HALL_L / 2]) block(marketComplex, 0.35, 4, HALL_W, matCreamWall, x, 4.9, 0);
  for (let x = -36; x <= 38; x += 6) for (const z of [-13, -6.5, 0, 6.5]) stall(marketComplex, x, z);

  // Roof: a steep skirt up to a ridge line all round, then two bays, each rising to its own big square lantern
  const EDGE = [-41.6, -19.7, 44.2, 19.7], RING = [-34, -14.4, 36.8, 14.4], RING_Y = EAVE_Y + 2.1, BAY_Y = RING_Y + 1.5, SPLIT = -3.6;
  const LANTERNS = [[-28, -7.8, -10.4, 9.8], [2.8, -7.8, 20.4, 9.8]];
  planes(marketComplex, [...slopes(EDGE, EAVE_Y, RING, RING_Y),
    ...slopes([RING[0], RING[1], SPLIT, RING[3]], RING_Y, LANTERNS[0], BAY_Y),
    ...slopes([SPLIT, RING[1], RING[2], RING[3]], RING_Y, LANTERNS[1], BAY_Y)], matWeatheredRoof);
  for (const [a, b, c, d] of LANTERNS) {
    block(marketComplex, c - a - 0.8, 2.4, d - b - 0.8, matCreamWall, (a + c) / 2, BAY_Y - 0.6, (b + d) / 2);
    planes(marketComplex, gable([a, b, c, d], BAY_Y + 1.8, 0.8), matBeigeRoof);
  }

  // 4.2 ICONIC YELLOW & MAROON COVERED WALKWAY WITH RED STEEL ROOF TRUSSES (SW Frontage)
  const corridorGroup = new THREE.Group();
  corridorGroup.position.set(WALK_U, 0, HALL_W / 2);
  marketComplex.add(corridorGroup);

  // Concrete walkway floor
  const walkFloor = new THREE.Mesh(new THREE.BoxGeometry(WALK_L, 0.25, WALK_D), new THREE.MeshStandardMaterial({ color: 0x646a73, roughness: 0.85 }));
  walkFloor.position.set(0, 0.125, WALK_D / 2);
  walkFloor.receiveShadow = true;
  corridorGroup.add(walkFloor);

  // Bright Yellow Stall Wall with Dark Maroon Lower Dado & Open Serving Windows
  const stallWallLen = 57;
  const dado = new THREE.Mesh(new THREE.BoxGeometry(stallWallLen, 0.72, 0.36), matMaroonDado);
  dado.position.set(STALLS_U, 0.36, 0.15);
  corridorGroup.add(dado);

  // Lower yellow counter wall under serving windows + upper yellow frieze above windows
  const yellowLower = new THREE.Mesh(new THREE.BoxGeometry(stallWallLen, 0.65, 0.34), matYellowWall);
  yellowLower.position.set(STALLS_U, 1.05, 0.15);
  const yellowUpper = new THREE.Mesh(new THREE.BoxGeometry(stallWallLen, 1.35, 0.34), matYellowWall);
  yellowUpper.position.set(STALLS_U, 3.25, 0.15);
  corridorGroup.add(yellowLower, yellowUpper);

  // Dark interior stall backing behind open serving windows + vertical yellow mullions + maroon diamond plaques ('2', '5')
  const stallBack = new THREE.Mesh(new THREE.BoxGeometry(stallWallLen, 2.6, 0.2), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }));
  stallBack.position.set(STALLS_U, 2.0, -1.6);
  corridorGroup.add(stallBack);

  for (let sx = STALLS_U - 28; sx <= STALLS_U + 24; sx += 4.5) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.36), matYellowWall);
    mullion.position.set(sx, 2.05, 0.15);
    corridorGroup.add(mullion);

    // Counter goods inside window
    const goods = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.38, 0.7), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.75 }));
    goods.position.set(sx + 2.25, 1.42, -0.35);
    corridorGroup.add(goods);

    // Maroon diamond-shaped stall number plaques ('5' and '2')
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.06), (Math.floor(sx) % 2 === 0) ? matPlaque5 : matPlaque2);
    plaque.position.set(sx + 2.25, 3.35, 0.35);
    plaque.rotation.z = Math.PI / 4;
    corridorGroup.add(plaque);
  }

  // Outer Row of Yellow-and-Maroon Concrete Columns + Red Steel Roof Trusses + Corrugated Roof
  const trussRoof = new THREE.Mesh(new THREE.BoxGeometry(WALK_L, 0.14, WALK_D + 0.4), matBeigeRoof);
  trussRoof.position.set(0, 4.75, WALK_D / 2);
  trussRoof.rotation.x = 0.08;
  trussRoof.castShadow = true;
  corridorGroup.add(trussRoof);

  const interiorPointLights = [];
  for (let tx = -33; tx <= 33; tx += 6) {
    // Outer yellow concrete column base with maroon plinth + red steel upper post
    const colPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), matYellowWall);
    colPlinth.position.set(tx, 0.75, WALK_D - 0.6);
    const redPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.1, 8), matRedTruss);
    redPost.position.set(tx, 2.95, WALK_D - 0.6);
    corridorGroup.add(colPlinth, redPost);

    // Red-painted exposed steel roof truss spanning from yellow wall to outer red post
    const bottomChord = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, WALK_D - 0.6), matRedTruss);
    bottomChord.position.set(tx, 3.85, WALK_D / 2 - 0.3);
    const topChord = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, WALK_D - 0.5), matRedTruss);
    topChord.position.set(tx, 4.55, WALK_D / 2 - 0.3);
    topChord.rotation.x = 0.08;
    corridorGroup.add(bottomChord, topChord);

    // Diagonal red truss web struts
    for (let wz = 0.6; wz <= WALK_D - 1; wz += 1.2) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 0.06), matRedTruss);
      strut.position.set(tx, 4.12, wz);
      strut.rotation.x = (Math.round(wz) % 2 === 0) ? 0.55 : -0.55;
      corridorGroup.add(strut);
    }

    // Hanging corridor fluorescent/warm light
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.2), matPendantBulb);
    bulb.position.set(tx, 3.76, WALK_D / 2);
    corridorGroup.add(bulb);
  }

  // Warm interior point lights for Night / Sunset glow
  [-20, 4, 28].forEach(lx => {
    const pl = new THREE.PointLight(0xffb85c, 0.0, 28, 1.6);
    pl.position.set(lx, 3.4, 3.0);
    corridorGroup.add(pl);
    interiorPointLights.push(pl);
  });

  // 4.3 FRESH'ET SUPER BUTCHER (Curved Harris Rd West Corner — Bright Lime-Green Walls & Maroon Overhang)
  const butcherGroup = new THREE.Group();
  butcherGroup.position.set(-33.5, 0, HALL_W / 2 - 0.5);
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

  // 4.4 THE SIX-SIDED PAVILION (Rodwell Road end): 44 m from corner to corner
  const HEX = { u: 65.6, v: 4.7, r: 22, a0: -0.111, eave: 8.4, rise: 5.2, cup: 6 };
  const hexGroup = new THREE.Group();
  hexGroup.position.set(HEX.u, 0, HEX.v);
  marketComplex.add(hexGroup);
  const six = (rTop, rBottom, h, open = true) => new THREE.CylinderGeometry(rTop, rBottom, h, 6, 1, open);
  const hexed = (geo, mat, y) => { const m = mesh(hexGroup, geo, mat, 0, y, 0); m.rotation.y = Math.PI / 2 - HEX.a0; return m; };
  hexed(six(HEX.r - 0.9, HEX.r - 0.7, FLOOR_Y, false), matConcrete, FLOOR_Y / 2);
  hexed(six(HEX.r - 1.4, HEX.r - 1.4, 2.2), matHexBand, HEX.eave - 1.1);
  const spoke = k => HEX.a0 + k * Math.PI / 3;
  for (let k = 0; k < 6; k++) {
    const A = [Math.cos(spoke(k)), Math.sin(spoke(k))], B = [Math.cos(spoke(k + 1)), Math.sin(spoke(k + 1))], R = HEX.r - 1.7;
    for (const t of [0, 1 / 3, 2 / 3]) block(hexGroup, 0.7, HEX.eave, 0.7, matCreamWall, R * (A[0] + (B[0] - A[0]) * t), 0, R * (A[1] + (B[1] - A[1]) * t)).rotation.y = -spoke(k);
  }
  hexed(six(HEX.cup, HEX.r, HEX.rise), matOctagonRoof, HEX.eave + HEX.rise / 2);
  // the raised six-sided skylight with its white ribs
  const cupY = HEX.eave + HEX.rise, cupH = 1.7, cupR = HEX.cup + 0.5;
  hexed(six(HEX.cup, HEX.cup, 0.9), matCreamWall, cupY + 0.4);
  hexed(new THREE.ConeGeometry(cupR, cupH, 6), matSkylightGlass, cupY + 0.8 + cupH / 2);
  for (let k = 0; k < 6; k++) {
    const rib = mesh(hexGroup, new THREE.BoxGeometry(0.28, 0.2, Math.hypot(cupR, cupH)), matWhiteSteel, Math.cos(spoke(k)) * cupR / 2, cupY + 0.9 + cupH / 2, Math.sin(spoke(k)) * cupR / 2);
    rib.rotation.set(Math.atan2(cupH, cupR), Math.atan2(Math.cos(spoke(k)), Math.sin(spoke(k))), 0, 'YXZ');
  }
  // the market's name towards Usher Street and towards Rodwell Road
  for (const k of [1.5, -0.5]) {
    const a = spoke(k), out = (HEX.r - 1.4) * Math.cos(Math.PI / 6) + 0.2;
    mesh(hexGroup, new THREE.BoxGeometry(10.5, 1.9, 0.2), matSignSuvaMarket, Math.cos(a) * out, HEX.eave - 1.15, Math.sin(a) * out).rotation.y = Math.atan2(Math.cos(a), Math.sin(a));
  }
  for (const [ring, n] of [[6.5, 6], [12, 12]]) for (let i = 0; i < n; i++) stall(hexGroup, Math.cos(i / n * 2 * Math.PI) * ring, Math.sin(i / n * 2 * Math.PI) * ring, i % 2 === 1);

  // The dark low roof that fills the corner between the hall and the pavilion
  flatRoof(marketComplex, [[43, -19.4], [70.5, -18.2], [62, 0], [43, 9]], 7.3, matWeatheredRoof);
  for (const [x, z] of [[48, -18.6], [55, -18.4], [62, -18], [69, -17.6]]) block(marketComplex, 0.4, 7.1, 0.4, matCreamWall, x, 0, z);

  // 4.5 THE LONG BEIGE ROOF on the bus stand side: 96 x 13 m
  const NE = [[-50, -34.5], [38.5, -34.5], [46.3, -26], [46.3, -21], [-50, -21]];
  flatRoof(marketComplex, NE, 0.15, matPaving, 0.15);
  flatRoof(marketComplex, NE, 5.8, matBeigeRoof, 0.3);
  for (let x = -49; x <= 45; x += 7.8) for (const z of [-33.8, -21.6]) if (x < 38 || z > -30) mesh(marketComplex, new THREE.CylinderGeometry(0.14, 0.14, 5.5, 8), matWhiteSteel, x, 2.75, z);
  for (let x = -46; x <= 36; x += 5) for (const z of [-31.5, -27.8, -24]) stall(marketComplex, x, z);

  // The Harris Road annex, turned a little to follow the road
  const annex = new THREE.Group();
  annex.position.set(-52.1, 0, -6);
  annex.rotation.y = 0.281;
  marketComplex.add(annex);
  block(annex, 6.6, 4.4, 25.8, matCreamWall, 0, 0, 0);
  planes(annex, gable([-3.6, -13.2, 3.6, 13.2], 4.4, 0.7), matBeigeRoof);

  // Tents and sheds between the long roof and the bus stand
  const matWhiteTent = new THREE.MeshStandardMaterial({ color: 0xe9e2cf, roughness: 0.7, side: THREE.DoubleSide });
  const matRedTent = new THREE.MeshStandardMaterial({ color: 0xc9553f, roughness: 0.7, side: THREE.DoubleSide });
  const matGreyRoof = new THREE.MeshStandardMaterial({ color: 0x8b8d8c, roughness: 0.75, side: THREE.DoubleSide });
  function tent(parent, x, z, w, d, mat = matWhiteTent, yaw = 0, eave = 2.6, rise = 1.5) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;
    parent.add(g);
    planes(g, slopes([-w / 2, -d / 2, w / 2, d / 2], eave, [0, 0, 0, 0], eave + rise), mat);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(g, 0.08, eave, 0.08, matWhiteSteel, sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1));
    if (w < 7) stall(g, 0, 0);
    return g;
  }
  const row = new THREE.Group();
  row.position.set(-47.5, 0, -38.5);
  row.rotation.y = 0.309;
  marketComplex.add(row);
  for (const x of [-7.9, 0, 7.9]) tent(row, x, 0, 7.8, 9.6, matWhiteTent, 0, 3, 1.9);
  for (const [x, z] of [[-33, -44.8], [-27.1, -45.9], [-20.7, -47.8], [-15.2, -49.6], [-31.6, -39], [-26, -39.8], [-20.2, -40.8], [-14.6, -43.8], [-14.6, -38]]) tent(marketComplex, x, z, 5.2, 5.2, matWhiteTent, 0.3);
  tent(marketComplex, -2.8, -43.3, 10.4, 10.4, matGreyRoof, 0, 3.2, 1.9);
  planes(marketComplex, gable([5.9, -50, 13.6, -35], 3.6, 0.7), matBeigeRoof);
  for (const x of [6.2, 13.3]) for (const z of [-49.7, -43, -36]) block(marketComplex, 0.14, 3.6, 0.14, matWhiteSteel, x, 0, z);

  // The Rodwell Road side is square to the map: metres east and south of the middle of the hall
  const street = new THREE.Group();
  street.rotation.y = -MARKET_YAW;
  marketComplex.add(street);
  const shed = ([a, b, c, d], y, rise, mat) => {
    planes(street, gable([a, b, c, d], y, rise), mat);
    for (const x of [a + 0.2, c - 0.2]) for (let i = 0, n = Math.max(1, Math.round((d - b) / 6)); i <= n; i++) block(street, 0.18, y, 0.18, matWhiteSteel, x, 0, b + 0.2 + (d - b - 0.4) * i / n);
  };
  shed([38, -45.3, 64.2, -37.8], 3.8, 1, matBeigeRoof);                          // by the bus stand
  shed([57.6, -21.4, 68.2, 14], 4.2, 1.5, matGreyRoof);                           // the long grey roof
  for (let z = -19; z < 13; z += 4.4) for (const x of [60.2, 65.4]) stall(street, x, z, true);
  for (let x = 41; x < 63; x += 4.6) stall(street, x, -41.5);
  flatRoof(street, [[54.3, -21.2], [57.5, -21.2], [57.5, -5.8], [54.3, -5.8]], 3.6, matBeigeRoof);
  flatRoof(street, [[41.1, -31.8], [53.1, -31.8], [53.1, -7], [41.1, -15.5]], 3.4, matGreyRoof);
  for (const [x, z] of [[41.4, -31.5], [52.8, -31.5], [41.4, -23], [52.8, -20], [41.4, -15.9], [52.8, -7.6], [47, -31.5], [47, -11.8]]) block(street, 0.16, 3.3, 0.16, matWhiteSteel, x, 0, z);
  // the market police post (its exact spot is an estimate)
  block(street, 9, 3.4, 8.8, matCreamWall, 59.8, 0, -28.2);
  flatRoof(street, [[55.2, -32.8], [64.4, -32.8], [64.4, -23.6], [55.2, -23.6]], 3.7, matGreyRoof, 0.3);
  mesh(street, new THREE.BoxGeometry(6.4, 1, 0.16), matSignPolice, 64.4, 2.7, -28.2).rotation.y = Math.PI / 2;
  // tents along the footpath, blue sheets by the pavilion, and the planting at the kerb
  for (const [z, w, m] of [[-32.6, 4.8, matRedTent], [-26.6, 4.8], [-13.6, 4.8], [-7.7, 3, matRedTent], [-1.6, 4.8], [5.2, 3, matRedTent], [11.2, 4.8], [17.4, 4.8], [23.1, 4.8]]) tent(street, z < -20 ? 69.8 : 70.7, z, Math.min(w, 4.4), w, m);
  for (const [z, y] of [[17.4, 2.7], [21.6, 2.5]]) {
    block(street, 5.6, 0.06, 3.9, matBlueTarp, 65.2, y, z).rotation.z = 0.05;
    for (const x of [62.6, 67.8]) block(street, 0.08, y, 0.08, matDarkSteel, x, 0, z);
  }
  block(street, 0.6, 0.35, 45, matBridgeConcrete, 77.1, 0, -15.5);
  const matLeaf = new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 0.95 });
  for (let z = -37.5; z <= 6.5; z += 1.6) mesh(street, new THREE.IcosahedronGeometry(0.55 + 0.12 * Math.abs(Math.sin(z * 7)), 1), matLeaf, 77.1, 0.75, z);

  // The beige canopy round the south corner of the pavilion
  const APRON = [[49.6, 64.7], [50.1, 68.7], [54.6, 70.7], [61.1, 67.2], [66.6, 60.2], [68.6, 54.6]];
  flatRoof(street, APRON, 4.1, matBeigeRoof, 0.25);
  for (const [x, z] of APRON.slice(1, 5)) block(street, 0.2, 3.9, 0.2, matWhiteSteel, x + (59 - x) * 0.05, 0, z + (62 - z) * 0.05);

  // =======================================================================

  return { marketComplex, matWeatheredRoof, matBeigeRoof, matCreamWall, matRedTruss, matTealCanopy, matUNBanner, matGreyTarp, matBlueTarp, matPaleBlueWall, matMustardCinema, matConcrete, matBridgeConcrete, matSeawall, matDarkSteel, matWhiteSteel, matPendantBulb, matSignTebara, corridorGroup, interiorPointLights };
}
