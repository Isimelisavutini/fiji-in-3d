// Both the city (model.js) and the architectural showcase build the mall from this geometry.
export function createTappooArchitecture(THREE, anisotropy = 1) {
  const hasCanvas = typeof document !== 'undefined';
  function createAlucobondTextures() {
    const size = 1024;
    const cols = 4;
    const rows = 16;
    const panelW = size / cols;
    const panelH = size / rows;
    const seam = 3;

    const albedoCanvas = document.createElement('canvas');
    albedoCanvas.width = albedoCanvas.height = size;
    const aCtx = albedoCanvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    aCtx.fillStyle = '#526071';
    aCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = '#d4d4d4';
    rCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#242424';
    bCtx.fillRect(0, 0, size, size);

    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2 === 1) ? panelW * 0.5 : 0;
      for (let c = -1; c <= cols; c++) {
        const x = c * panelW + stagger;
        const y = r * panelH;

        const shade = 224 + Math.floor(rand() * 14);
        const coolBlue = Math.min(255, shade + 6);
        const grad = aCtx.createLinearGradient(x, y, x, y + panelH);
        grad.addColorStop(0, `rgb(${shade + 4}, ${shade + 6}, ${coolBlue + 6})`);
        grad.addColorStop(1, `rgb(${shade - 6}, ${shade - 4}, ${coolBlue - 2})`);

        aCtx.fillStyle = grad;
        aCtx.fillRect(x + seam * 0.5, y + seam * 0.5, panelW - seam, panelH - seam);

        aCtx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        aCtx.fillRect(x + seam * 0.5, y + seam * 0.5, panelW - seam, 2);

        const rVal = 72 + Math.floor(rand() * 22);
        rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
        rCtx.fillRect(x + seam * 0.5, y + seam * 0.5, panelW - seam, panelH - seam);

        bCtx.fillStyle = '#ececec';
        bCtx.fillRect(x + seam * 0.5, y + seam * 0.5, panelW - seam, panelH - seam);
      }
    }

    const setupTex = (canvas, isColor) => {
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = anisotropy;
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    return {
      map: setupTex(albedoCanvas, true),
      roughnessMap: setupTex(roughCanvas, false),
      bumpMap: setupTex(bumpCanvas, false)
    };
  }

  /**
   * Generates crisp "TAPPOOCITY" dimensional channel-letter signage texture
   * matching the reference photo ("TAPPOO" bright sky-blue, "CITY" deep navy).
   */
  function createSignageTextures() {
    const w = 1024, h = 256;

    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = w; colorCanvas.height = h;
    const ctx = colorCanvas.getContext('2d');

    const emCanvas = document.createElement('canvas');
    emCanvas.width = w; emCanvas.height = h;
    const eCtx = emCanvas.getContext('2d');

    ctx.clearRect(0, 0, w, h);
    eCtx.fillStyle = '#000000';
    eCtx.fillRect(0, 0, w, h);

    const drawWord = (targetCtx, isEmissive) => {
      targetCtx.font = '900 128px Inter, Arial, sans-serif';
      targetCtx.textBaseline = 'middle';
      targetCtx.textAlign = 'left';

      const startX = 52;
      const centerY = h / 2 + 4;

      // Subtle architectural shadow directly behind individual letters
      if (!isEmissive) {
        targetCtx.save();
        targetCtx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        targetCtx.fillText('TAPPOOCITY', startX + 7, centerY + 8);
        targetCtx.restore();
      }

      // "TAPPOO" in vibrant cerulean/royal blue
      targetCtx.lineWidth = 6;
      targetCtx.strokeStyle = isEmissive ? '#7dd3fc' : '#f1f5f9';
      targetCtx.fillStyle = isEmissive ? '#38bdf8' : '#1479c9';
      targetCtx.strokeText('TAPPOO', startX, centerY);
      targetCtx.fillText('TAPPOO', startX, centerY);

      const tappooWidth = targetCtx.measureText('TAPPOO').width - 2;

      // "CITY" in deep navy/slate
      targetCtx.strokeStyle = isEmissive ? '#93c5fd' : '#e2e8f0';
      targetCtx.fillStyle = isEmissive ? '#cbd5e1' : '#1e3a5f';
      targetCtx.strokeText('CITY', startX + tappooWidth, centerY);
      targetCtx.fillText('CITY', startX + tappooWidth, centerY);
    };

    drawWord(ctx, false);
    drawWord(eCtx, true);

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;

    const emissiveMap = new THREE.CanvasTexture(emCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;

    return { map, emissiveMap };
  }

  /**
   * Generates the small square blue corner badge seen above the canopy.
   */
  function createCornerBadgeTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0f3d6e';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 112, 112);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TC', 64, 66);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * Generates a procedural asphalt road texture with lane markings.
   */

  const alucobondTex = hasCanvas ? createAlucobondTextures() : {};
  const signageTex = hasCanvas ? createSignageTextures() : {};
  const badgeTex = hasCanvas ? createCornerBadgeTexture() : null;

  const matAlucobond = new THREE.MeshStandardMaterial({
    map: alucobondTex.map,
    roughnessMap: alucobondTex.roughnessMap,
    bumpMap: alucobondTex.bumpMap,
    bumpScale: 0.06,
    metalness: 0.42,
    roughness: 0.40,
    envMapIntensity: 1.15
  });

  const matAluFrame = new THREE.MeshStandardMaterial({
    color: 0xd0d9e2,
    metalness: 0.62,
    roughness: 0.34,
    envMapIntensity: 1.1
  });

  const matDarkAlu = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.52,
    roughness: 0.45
  });

  const matCobaltAccent = new THREE.MeshStandardMaterial({
    color: 0x1668d4,
    metalness: 0.35,
    roughness: 0.35,
    envMapIntensity: 1.0
  });

  const matTealGlass = new THREE.MeshPhysicalMaterial({
    color: 0x1b7174,
    metalness: 0.12,
    roughness: 0.07,
    transparent: true,
    opacity: 0.58,
    reflectivity: 0.92,
    envMapIntensity: 1.55,
    side: THREE.DoubleSide
  });

  const matInteriorGlow = new THREE.MeshStandardMaterial({
    color: 0xfff3d6,
    emissive: 0xffb85c,
    emissiveIntensity: 0.2,
    roughness: 0.8
  });

  const matLouverUplight = new THREE.MeshStandardMaterial({
    color: 0xffe4b5,
    emissive: 0xffae42,
    emissiveIntensity: 0.0,
    roughness: 0.5
  });

  const matCafeGlow = new THREE.MeshStandardMaterial({
    color: 0xffe9c2,
    emissive: 0xffa63d,
    emissiveIntensity: 0.35,
    roughness: 0.6
  });

  const matSignage = new THREE.MeshStandardMaterial({
    map: signageTex.map,
    emissiveMap: signageTex.emissiveMap,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.15,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.28,
    metalness: 0.22
  });

  const matWhiteSteel = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.4,
    roughness: 0.35
  });

  const matAwning = new THREE.MeshStandardMaterial({
    color: 0xe8edf2,
    roughness: 0.72,
    metalness: 0.05,
    side: THREE.DoubleSide
  });

  // =========================================================================
  // 5. CUSTOM PARAMETRIC ARCHITECTURAL GEOMETRY HELPERS
  // =========================================================================

  /**
   * Builds a thick, smooth, curved sail cladding shell with sloped top profile
   * and clean world-scaled UVs so the Alucobond panels tile crisply.
   */
  function createCurvedSailWall({
    width,
    baseY = 4.2,
    leftTopY,
    rightTopY,
    archHeight = 0.8,
    horizontalBulge = 2.0,
    horizontalSweep = 0.0,
    verticalBulge = 1.1,
    thickness = 0.7,
    segU = 24,
    segV = 20,
    uvScale = 0.085
  }) {
    const positions = [];
    const uvs = [];
    const indices = [];

    const evalPoint = (u, v, isBack) => {
      const x = (u - 0.5) * width;
      const topY = THREE.MathUtils.lerp(leftTopY, rightTopY, u) + Math.sin(u * Math.PI) * archHeight;
      const y = THREE.MathUtils.lerp(baseY, topY, v);

      const hCurve = Math.sin(u * Math.PI) * horizontalBulge + u * horizontalSweep;
      const vCurve = Math.sin(v * Math.PI) * verticalBulge;
      const z = hCurve + vCurve - (isBack ? thickness : 0);

      return { x, y, z };
    };

    const cols = segU + 1;
    const rows = segV + 1;

    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      for (let i = 0; i <= segU; i++) {
        const u = i / segU;
        const p = evalPoint(u, v, false);
        positions.push(p.x, p.y, p.z);
        uvs.push(u * width * uvScale, (p.y - baseY) * uvScale);
      }
    }

    const backOffset = cols * rows;
    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      for (let i = 0; i <= segU; i++) {
        const u = i / segU;
        const p = evalPoint(u, v, true);
        positions.push(p.x, p.y, p.z);
        uvs.push(u * width * uvScale, (p.y - baseY) * uvScale);
      }
    }

    for (let j = 0; j < segV; j++) {
      for (let i = 0; i < segU; i++) {
        const a = j * cols + i;
        const b = a + 1;
        const c = (j + 1) * cols + i;
        const d = c + 1;
        indices.push(a, b, d, a, d, c);
      }
    }

    for (let j = 0; j < segV; j++) {
      for (let i = 0; i < segU; i++) {
        const a = backOffset + j * cols + i;
        const b = a + 1;
        const c = backOffset + (j + 1) * cols + i;
        const d = c + 1;
        indices.push(a, d, b, a, c, d);
      }
    }

    for (let i = 0; i < segU; i++) {
      const f1 = segV * cols + i, f2 = f1 + 1;
      const b1 = backOffset + f1, b2 = backOffset + f2;
      indices.push(f1, f2, b2, f1, b2, b1);
    }
    for (let i = 0; i < segU; i++) {
      const f1 = i, f2 = i + 1;
      const b1 = backOffset + f1, b2 = backOffset + f2;
      indices.push(f1, b2, f2, f1, b1, b2);
    }
    for (let j = 0; j < segV; j++) {
      const f1 = j * cols, f2 = (j + 1) * cols;
      const b1 = backOffset + f1, b2 = backOffset + f2;
      indices.push(f1, f2, b2, f1, b2, b1);
    }
    for (let j = 0; j < segV; j++) {
      const f1 = j * cols + segU, f2 = (j + 1) * cols + segU;
      const b1 = backOffset + f1, b2 = backOffset + f2;
      indices.push(f1, b2, f2, f1, b1, b2);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, matAlucobond);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  /**
   * Builds a vertical projecting curved architectural fin blade for the side facades.
   */
  function createCurvedFinBlade(height = 26.5, maxDepth = 2.6, thickness = 0.42) {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(1.2, 0);

    const steps = 18;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const y = t * height;
      const depth = 1.2 + Math.sin(t * Math.PI * 0.92) * (maxDepth - 0.9) * (1 - t * 0.22);
      shape.lineTo(depth, y);
    }
    shape.lineTo(0, height - 1.4);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.04,
      bevelThickness: 0.04
    });
    geo.translate(0, 0, -thickness * 0.5);

    const mesh = new THREE.Mesh(geo, matAlucobond);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // =========================================================================
  // 6. BUILD TAPPOOCITY MAIN BUILDING
  // =========================================================================
  const buildingGroup = new THREE.Group();

  const B_WIDTH = 38;     // X: -19 to +19
  const B_DEPTH = 22;     // Z: -11 to +11
  const FLOOR_H = 3.6;
  const GROUND_H = 4.4;
  const NUM_UPPER = 5;    // Ground + 5 upper = 6 stories
  const ROOF_Y = GROUND_H + NUM_UPPER * FLOOR_H; // 22.4

  const interiorPointLights = [];

  // 6.1 Structural Core & Interior Floor Slabs
  const matSlab = new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.75 });
  const matCoreWall = new THREE.MeshStandardMaterial({ color: 0x384454, roughness: 0.85 });

  const coreMesh = new THREE.Mesh(new THREE.BoxGeometry(B_WIDTH - 4.5, ROOF_Y - 0.5, B_DEPTH - 5.5), matCoreWall);
  coreMesh.position.set(0, (ROOF_Y - 0.5) / 2, -1.2);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  buildingGroup.add(coreMesh);

  const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(B_WIDTH - 0.6, 0.8, B_DEPTH - 0.6), matDarkAlu);
  roofDeck.position.set(0, ROOF_Y + 0.2, 0);
  roofDeck.castShadow = true;
  roofDeck.receiveShadow = true;
  buildingGroup.add(roofDeck);

  const penthouse = new THREE.Mesh(new THREE.BoxGeometry(12, 2.8, 7), matAluFrame);
  penthouse.position.set(2, ROOF_Y + 1.8, -2);
  penthouse.castShadow = true;
  buildingGroup.add(penthouse);

  for (let f = 0; f <= NUM_UPPER; f++) {
    const y = f === 0 ? 0.2 : GROUND_H + (f - 1) * FLOOR_H;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(B_WIDTH - 1.2, 0.42, B_DEPTH - 1.2), matSlab);
    slab.position.set(0, y, 0);
    slab.receiveShadow = true;
    buildingGroup.add(slab);

    if (f > 0) {
      const ceilStripFront = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.16, 2.6), matInteriorGlow);
      ceilStripFront.position.set(-1.2, y - 0.28, 7.6);
      buildingGroup.add(ceilStripFront);

      const ceilStripLeft = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, B_DEPTH - 4.0), matInteriorGlow);
      ceilStripLeft.position.set(-17.0, y - 0.28, 0);
      buildingGroup.add(ceilStripLeft);

      const ceilStripRight = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, B_DEPTH - 4.0), matInteriorGlow);
      ceilStripRight.position.set(17.0, y - 0.28, 0);
      buildingGroup.add(ceilStripRight);
    }
  }

  // Interior Crisscrossing Escalators inside the 6-Story Creekside Glass Atrium
  const matEscSide = new THREE.MeshStandardMaterial({ color: 0xb8c4d0, metalness: 0.7, roughness: 0.25 });
  for (let f = 0; f < NUM_UPPER; f++) {
    const yStart = (f === 0 ? 0.4 : GROUND_H + (f - 1) * FLOOR_H);
    const yEnd = GROUND_H + f * FLOOR_H;
    const midY = (yStart + yEnd) * 0.5;
    const dir = f % 2 === 0 ? 1 : -1;
    const spanX = 6.2;
    const riseY = yEnd - yStart;
    const length = Math.hypot(spanX, riseY);
    const angle = Math.atan2(riseY, spanX) * dir;

    const escGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(length, 0.65, 1.35), matEscSide);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(length * 0.94, 0.12, 1.42), matInteriorGlow);
    glow.position.y = -0.32;
    escGroup.add(body, glow);

    escGroup.position.set(-1.2, midY, 8.2 - (f % 2) * 1.1);
    escGroup.rotation.z = angle;
    buildingGroup.add(escGroup);
  }

  const atriumLightPositions = [
    [-1.2, 8.0, 9.5],
    [-1.2, 16.5, 9.5],
    [-15.5, 3.2, 9.5],
    [0.0, 3.2, 11.8]
  ];
  atriumLightPositions.forEach(([x, y, z], idx) => {
    const pLight = new THREE.PointLight(0xffb55a, 0.0, idx < 2 ? 28 : 20, 1.6);
    pLight.position.set(x, y, z);
    buildingGroup.add(pLight);
    interiorPointLights.push(pLight);
  });

  // 6.2 CREEKSIDE FRONT FACADE (+Z): ONLY MAIN FACADE WITH 6-STORY GLASS ATRIUM
  const atriumW = 16.8;
  const atriumX = -1.2;
  const atriumZ = B_DEPTH * 0.5 - 0.55; // 10.45

  const atriumGlass = new THREE.Mesh(new THREE.PlaneGeometry(atriumW, ROOF_Y - 0.6), matTealGlass);
  atriumGlass.position.set(atriumX, (ROOF_Y - 0.6) / 2 + 0.3, atriumZ);
  buildingGroup.add(atriumGlass);

  const numVertMullions = 10;
  for (let i = 0; i <= numVertMullions; i++) {
    const mx = atriumX - atriumW / 2 + (i / numVertMullions) * atriumW;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, ROOF_Y - 0.4, 0.28), matAluFrame);
    mullion.position.set(mx, ROOF_Y / 2, atriumZ + 0.06);
    buildingGroup.add(mullion);
  }
  for (let f = 0; f <= NUM_UPPER; f++) {
    const my = f === 0 ? GROUND_H : GROUND_H + f * FLOOR_H;
    const transom = new THREE.Mesh(new THREE.BoxGeometry(atriumW + 0.2, 0.22, 0.32), matAluFrame);
    transom.position.set(atriumX, my, atriumZ + 0.08);
    buildingGroup.add(transom);
  }

  function createTriangularCanopyTruss(xPos) {
    const truss = new THREE.Group();
    const baseW = 5.4;
    const peakH = 3.2;
    const depth = 3.4;

    const addBeam = (p1, p2, radius = 0.09) => {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const len = dir.length();
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 8), matWhiteSteel);
      mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      mesh.castShadow = true;
      truss.add(mesh);
    };

    const fl = new THREE.Vector3(-baseW / 2, 0, depth);
    const fr = new THREE.Vector3(baseW / 2, 0, depth);
    const fp = new THREE.Vector3(0, peakH, depth * 0.72);
    const bl = new THREE.Vector3(-baseW / 2, 0, 0);
    const br = new THREE.Vector3(baseW / 2, 0, 0);
    const bp = new THREE.Vector3(0, peakH, 0);

    addBeam(fl, fp, 0.11); addBeam(fr, fp, 0.11); addBeam(fl, fr, 0.09);
    addBeam(bl, bp, 0.09); addBeam(br, bp, 0.09);
    addBeam(fl, bl, 0.09); addBeam(fr, br, 0.09); addBeam(fp, bp, 0.11);
    addBeam(fl, bp, 0.05); addBeam(fr, bp, 0.05);

    truss.position.set(xPos, GROUND_H + 0.25, atriumZ + 0.2);
    return truss;
  }

  buildingGroup.add(createTriangularCanopyTruss(atriumX - 3.6));
  buildingGroup.add(createTriangularCanopyTruss(atriumX + 2.4));

  const creekMarquee = new THREE.Mesh(new THREE.BoxGeometry(B_WIDTH + 1.8, 0.36, 4.0), matAluFrame);
  creekMarquee.position.set(0.4, GROUND_H + 0.1, B_DEPTH * 0.5 + 1.6);
  creekMarquee.castShadow = true;
  creekMarquee.receiveShadow = true;
  buildingGroup.add(creekMarquee);

  // Creekside flanking curved sails
  const leftFrontSail = createCurvedSailWall({
    width: 11.4,
    baseY: GROUND_H + 0.1,
    leftTopY: 28.4,
    rightTopY: 24.4,
    archHeight: 0.9,
    horizontalBulge: 2.1,
    verticalBulge: 1.1,
    thickness: 0.65
  });
  leftFrontSail.position.set(-14.1, 0, B_DEPTH * 0.5 - 0.1);
  buildingGroup.add(leftFrontSail);

  const rightInnerSail = createCurvedSailWall({
    width: 11.6,
    baseY: GROUND_H + 0.1,
    leftTopY: 28.6,
    rightTopY: 24.2,
    archHeight: 1.0,
    horizontalBulge: 2.2,
    verticalBulge: 1.2,
    thickness: 0.68
  });
  rightInnerSail.position.set(11.4, 0, B_DEPTH * 0.5 + 0.2);
  buildingGroup.add(rightInnerSail);

  const rightOuterSail = createCurvedSailWall({
    width: 10.6,
    baseY: GROUND_H + 0.1,
    leftTopY: 25.0,
    rightTopY: 23.8,
    archHeight: 1.1,
    horizontalBulge: 2.2,
    verticalBulge: 1.15,
    thickness: 0.65
  });
  rightOuterSail.position.set(17.6, 0, B_DEPTH * 0.5 - 2.3);
  rightOuterSail.rotation.y = 0.58;
  buildingGroup.add(rightOuterSail);

  // 6.3 OPPOSITE STREET-SIDE FACADE (-Z): 5-TIER STEPPED SILVER SAIL WALL (MATCHING REFERENCE PHOTO)
  // Solid stepped Alucobond sail panels across the entire facade—no upper glass atrium on this side.
  const streetSails = [
    { x: 15.6,  width: 8.6,  leftTopY: 20.6, rightTopY: 21.8, zBase: -11.00 },
    { x: 9.8,   width: 9.2,  leftTopY: 22.8, rightTopY: 24.1, zBase: -11.38 },
    { x: 3.4,   width: 9.8,  leftTopY: 25.0, rightTopY: 26.4, zBase: -11.76 },
    { x: -3.8,  width: 10.8, leftTopY: 27.0, rightTopY: 28.4, zBase: -12.14 },
    { x: -12.4, width: 14.2, leftTopY: 27.8, rightTopY: 30.4, zBase: -12.52 }
  ];

  streetSails.forEach((s) => {
    const sail = createCurvedSailWall({
      width: s.width,
      baseY: GROUND_H - 0.1,
      leftTopY: s.leftTopY,
      rightTopY: s.rightTopY,
      archHeight: 0.22,
      horizontalBulge: 0.35,
      horizontalSweep: 0.65,
      verticalBulge: 0.78,
      thickness: 0.82,
      uvScale: 0.095
    });
    sail.position.set(s.x, 0, s.zBase);
    sail.rotation.y = Math.PI;
    buildingGroup.add(sail);
  });

  // Recessed dark ground-floor retail arcade, continuous canopy, and lower-end white truss on -Z
  const matDarkArcade = new THREE.MeshStandardMaterial({ color: 0x161e2b, roughness: 0.80, metalness: 0.15 });
  const rearArcade = new THREE.Mesh(new THREE.BoxGeometry(B_WIDTH - 1.0, GROUND_H - 0.2, 2.6), matDarkArcade);
  rearArcade.position.set(0, (GROUND_H - 0.2) / 2, -B_DEPTH * 0.5 + 0.6);
  rearArcade.receiveShadow = true;
  buildingGroup.add(rearArcade);

  // Subtle ground-floor retail pillars & shopfront bays along the -Z arcade
  for (let px = -16; px <= 16; px += 6.4) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, GROUND_H - 0.2, 0.55), matDarkAlu);
    pillar.position.set(px, (GROUND_H - 0.2) / 2, -B_DEPTH * 0.5 - 1.35);
    pillar.castShadow = true;
    buildingGroup.add(pillar);
  }

  const rearCanopy = new THREE.Mesh(new THREE.BoxGeometry(B_WIDTH + 2.4, 0.36, 3.8), matAluFrame);
  rearCanopy.position.set(0, GROUND_H - 0.05, -B_DEPTH * 0.5 - 1.8);
  rearCanopy.castShadow = true;
  rearCanopy.receiveShadow = true;
  buildingGroup.add(rearCanopy);

  // Lower-left entrance canopy truss on the +X end of the -Z facade (seen on far left of reference photo)
  const rearLowerTruss = createTriangularCanopyTruss(14.2);
  rearLowerTruss.position.set(14.2, GROUND_H + 0.12, -B_DEPTH * 0.5 - 0.4);
  rearLowerTruss.rotation.y = Math.PI;
  rearLowerTruss.scale.set(0.75, 0.70, 0.75);
  buildingGroup.add(rearLowerTruss);

  // 6.4 Mount Crisp 3D "TAPPOOCITY" Signage Proud of the Tallest Street Sail
  function createMountedSign(width, height) {
    const group = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(width, height), matSignage);
    group.add(plate);
    return group;
  }

  // Mounted cleanly ~0.22m in front of Tier 5's curved surface at y = 11.4m
  const signStreetSail = createMountedSign(7.6, 1.85);
  signStreetSail.position.set(-11.2, 11.4, -13.98);
  signStreetSail.rotation.y = Math.PI;
  buildingGroup.add(signStreetSail);

  // Small square blue corner logo badge just above the canopy on Tier 5 (bottom-right in photo)
  const cornerBadge = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.1, 0.16),
    new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.35, metalness: 0.2 })
  );
  cornerBadge.position.set(-16.6, 5.25, -13.42);
  buildingGroup.add(cornerBadge);

  // Creekside sign on the inner-right sail
  const signCreek = createMountedSign(5.8, 1.45);
  signCreek.position.set(13.2, 10.6, 14.25);
  buildingGroup.add(signCreek);

  // 6.5 Side Facades (-X and +X): Fins, Recessed Glass Bays, Louvers & Cobalt Strip
  function buildSideFacade(sideSign) {
    const sideGroup = new THREE.Group();
    const xFace = sideSign * (B_WIDTH * 0.5 - 0.35);

    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(B_DEPTH - 2.2, ROOF_Y - 0.8), matTealGlass);
    sideGlass.position.set(xFace, ROOF_Y / 2, -0.4);
    sideGlass.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    sideGroup.add(sideGlass);

    // Signature Bright Cobalt-Blue Vertical Accent Cladding Strip
    const cobaltZ = sideSign < 0 ? -1.4 : -2.2;
    const cobaltStrip = new THREE.Mesh(new THREE.BoxGeometry(0.45, ROOF_Y - 1.2, 2.5), matCobaltAccent);
    cobaltStrip.position.set(xFace + sideSign * 0.15, ROOF_Y / 2 + 0.3, cobaltZ);
    cobaltStrip.castShadow = true;
    sideGroup.add(cobaltStrip);

    // 5 Vertical Projecting Curved Architectural Fin Blades (stepped tallest near the -Z corner)
    const finZPositions = [-9.0, -4.8, -0.6, 3.6, 7.8];
    finZPositions.forEach((fz, idx) => {
      const finHeight = 28.2 - idx * 0.85;
      const fin = createCurvedFinBlade(finHeight, 2.55, 0.44);
      fin.position.set(xFace, 0.2, fz);
      if (sideSign < 0) {
        fin.rotation.y = Math.PI;
      }
      sideGroup.add(fin);
    });

    // Horizontal Slatted Aluminum Sun-Shading Louvers (Brise-Soleil)
    for (let b = 0; b < finZPositions.length - 1; b++) {
      const zMid = (finZPositions[b] + finZPositions[b + 1]) * 0.5;
      const bayW = Math.abs(finZPositions[b] - finZPositions[b + 1]) - 0.5;

      for (let f = 1; f <= NUM_UPPER; f++) {
        const ly = GROUND_H + (f - 0.12) * FLOOR_H;

        for (let s = 0; s < 4; s++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, bayW), matAluFrame);
          slat.position.set(xFace + sideSign * (0.45 + s * 0.38), ly, zMid);
          slat.castShadow = true;
          sideGroup.add(slat);
        }

        const uplightBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, bayW * 0.85), matLouverUplight);
        uplightBar.position.set(xFace + sideSign * 0.42, ly - 0.14, zMid);
        sideGroup.add(uplightBar);
      }
    }

    const sideCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.35, B_DEPTH + 1.0), matAluFrame);
    sideCanopy.position.set(xFace + sideSign * 1.6, GROUND_H + 0.05, 0);
    sideCanopy.castShadow = true;
    sideGroup.add(sideCanopy);

    return sideGroup;
  }

  buildingGroup.add(buildSideFacade(-1));
  buildingGroup.add(buildSideFacade(1));

  // 6.6 Ground Floor Promenade: Recessed Glowing Storefronts & Corner Cafe Awning
  const storefrontFront = new THREE.Mesh(new THREE.BoxGeometry(B_WIDTH - 2.5, GROUND_H - 0.5, B_DEPTH - 2.2), matCafeGlow);
  storefrontFront.position.set(0, (GROUND_H - 0.5) / 2 + 0.1, 0.5);
  buildingGroup.add(storefrontFront);

  const awningGeo = new THREE.CylinderGeometry(5.6, 6.4, 0.18, 24, 1, false, 0, Math.PI * 0.65);
  const cornerAwning = new THREE.Mesh(awningGeo, matAwning);
  cornerAwning.position.set(-14.2, 3.65, 11.4);
  cornerAwning.rotation.y = Math.PI * 0.9;
  cornerAwning.rotation.x = 0.08;
  cornerAwning.castShadow = true;
  cornerAwning.receiveShadow = true;
  buildingGroup.add(cornerAwning);

  const cafeOffsets = [
    [-15.8, 13.8], [-13.0, 14.5], [-10.4, 14.2], [-17.4, 12.2]
  ];
  const matTable = new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.6 });
  const matChair = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5 });

  cafeOffsets.forEach(([cx, cz]) => {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12), matTable);
    top.position.set(cx, 0.78, cz);
    top.castShadow = true;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.76, 8), matDarkAlu);
    leg.position.set(cx, 0.38, cz);
    buildingGroup.add(top, leg);

    [-0.75, 0.75].forEach((dx) => {
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.42), matChair);
      chair.position.set(cx + dx, 0.28, cz);
      chair.castShadow = true;
      buildingGroup.add(chair);
    });
  });

  // =========================================================================

  return { buildingGroup, matDarkAlu, matTealGlass, matInteriorGlow, matLouverUplight, matCafeGlow, matSignage, interiorPointLights };
}
