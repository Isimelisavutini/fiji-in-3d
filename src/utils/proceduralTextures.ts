import * as THREE from 'three';

/**
 * Procedural PBR textures for the Suva VR scene, drawn into canvases at load time (no image downloads).
 * Each function returns colour (`map`) plus `bumpMap` or `roughnessMap` textures set to repeat.
 * From the Suva City realism upgrade package, adjusted where noted.
 */

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureRepeat(tex: THREE.CanvasTexture, repeatX: number, repeatY: number, isColor = true): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/* 1. Victoria Parade asphalt: tarmac grain, left-hand-traffic tyre wear, centre and edge lines.
   One tile spans the road's full width (u) and the same distance along it (v).
   `lanesPerSide` follows OpenStreetMap: Victoria Parade is tagged 2 lanes in total, so 1 per side
   (the package drew 2 per side). */
export function createVictoriaParadeRoadTextures(lanesPerSide = 1, repeatY = 28) {
  const [cCanvas, ctx] = makeCanvas(512, 512);
  const [bCanvas, bCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#363b42';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Aggregate speckle
  for (let i = 0; i < 18000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 42 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
    const bv = 105 + Math.floor(Math.random() * 50);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, y, 2, 2);
  }

  // Tyre-wear tracks, centred in each lane
  const laneW = 256 / lanesPerSide;
  for (let side = 0; side < 2; side++) {
    for (let lane = 0; lane < lanesPerSide; lane++) {
      const centre = side * 256 + (lane + 0.5) * laneW;
      const grad = ctx.createLinearGradient(centre - 50, 0, centre + 50, 0);
      grad.addColorStop(0, 'rgba(20,24,28,0)');
      grad.addColorStop(0.5, 'rgba(20,24,28,0.22)');
      grad.addColorStop(1, 'rgba(20,24,28,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(centre - 50, 0, 100, 512);
    }
  }

  // Double white centre lines
  ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
  ctx.fillRect(250, 0, 4, 512);
  ctx.fillRect(258, 0, 4, 512);

  // Dashed lane lines, only where a side has more than one lane
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  for (let lane = 1; lane < lanesPerSide; lane++) {
    for (let y = 16; y < 512; y += 64) {
      ctx.fillRect(lane * laneW - 2, y, 4, 34);
      ctx.fillRect(256 + lane * laneW - 2, y, 4, 34);
    }
  }

  // Yellow dashed no-parking edge lines
  ctx.fillStyle = '#eab308';
  for (let y = 8; y < 512; y += 32) {
    ctx.fillRect(18, y, 5, 18);
    ctx.fillRect(489, y, 5, 18);
  }

  const map = configureRepeat(new THREE.CanvasTexture(cCanvas), 1, repeatY, true);
  const bumpMap = configureRepeat(new THREE.CanvasTexture(bCanvas), 1, repeatY, false);
  return { map, bumpMap };
}

/* 2. Paved concrete slabs with expansion joints, for footpaths and the urban ground. */
export function createSidewalkAndGroundTextures(repeatX = 48, repeatY = 48) {
  const [cCanvas, ctx] = makeCanvas(512, 512);
  const [bCanvas, bCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#c8c3b8';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 185 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${shade},${shade - 3},${shade - 10})`;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.strokeStyle = 'rgba(100, 96, 88, 0.45)';
  ctx.lineWidth = 3;
  bCtx.strokeStyle = '#404040';
  bCtx.lineWidth = 4;
  for (let p = 0; p <= 512; p += 128) {
    for (const c of [ctx, bCtx]) {
      c.beginPath(); c.moveTo(p, 0); c.lineTo(p, 512); c.stroke();
      c.beginPath(); c.moveTo(0, p); c.lineTo(512, p); c.stroke();
    }
  }

  const map = configureRepeat(new THREE.CanvasTexture(cCanvas), repeatX, repeatY, true);
  const bumpMap = configureRepeat(new THREE.CanvasTexture(bCanvas), repeatX, repeatY, false);
  return { map, bumpMap };
}

/* 3. Tropical lawn grass. */
export function createTropicalGrassTexture(repeatX = 16, repeatY = 16) {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#367532';
  ctx.fillRect(0, 0, 256, 256);
  const greens = ['#2d6429', '#3f8439', '#4c9442', '#265623'];
  for (let i = 0; i < 9000; i++) {
    ctx.fillStyle = greens[i % greens.length];
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 4);
  }
  return configureRepeat(new THREE.CanvasTexture(canvas), repeatX, repeatY, true);
}

/* 4. Holiday Inn roof: overlapping courses (stripes run along u, so v is the downslope direction). */
export function createHolidayInnRoofTextures(repeatX = 6, repeatY = 4) {
  const [cCanvas, ctx] = makeCanvas(512, 512);
  const [bCanvas, bCtx] = makeCanvas(512, 512);

  ctx.fillStyle = '#5a4f46';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 24) {
    ctx.fillStyle = y % 48 === 0 ? '#4e443c' : '#63574d';
    ctx.fillRect(0, y, 512, 22);
    ctx.fillStyle = 'rgba(28, 22, 18, 0.55)';
    ctx.fillRect(0, y + 22, 512, 2);
    bCtx.fillStyle = '#a8a8a8';
    bCtx.fillRect(0, y, 512, 20);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, y + 20, 512, 4);
  }
  for (let x = 0; x < 512; x += 32) {
    ctx.fillStyle = 'rgba(35, 29, 24, 0.35)';
    ctx.fillRect(x, 0, 2, 512);
  }

  const map = configureRepeat(new THREE.CanvasTexture(cCanvas), repeatX, repeatY, true);
  const bumpMap = configureRepeat(new THREE.CanvasTexture(bCanvas), repeatX, repeatY, false);
  return { map, bumpMap };
}

/* 5. Office glass curtain wall: one tile is a whole facade of `floors` x `bays` windows.
   Dark roughness (glass) on panes, light roughness (concrete/aluminium) on slabs and mullions. */
export function createGlassCurtainWallTextures(floors = 11, bays = 8) {
  const [cCanvas, ctx] = makeCanvas(512, 512);
  const [rCanvas, rCtx] = makeCanvas(512, 512);

  const glassGrad = ctx.createLinearGradient(0, 0, 0, 512);
  glassGrad.addColorStop(0, '#3b6e8c');
  glassGrad.addColorStop(0.5, '#274c63');
  glassGrad.addColorStop(1, '#1d394b');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(0, 0, 512, 512);

  rCtx.fillStyle = 'rgb(20,20,20)';
  rCtx.fillRect(0, 0, 512, 512);

  const cellW = 512 / bays;
  const cellH = 512 / floors;
  for (let row = 0; row < floors; row++) {
    const y = row * cellH;
    ctx.fillStyle = '#5c5852';
    ctx.fillRect(0, y, 512, cellH * 0.24);
    rCtx.fillStyle = 'rgb(175,175,175)';
    rCtx.fillRect(0, y, 512, cellH * 0.24);
    for (let col = 0; col < bays; col++) {
      if ((row + col) % 3 === 0) {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.14)';
        ctx.fillRect(col * cellW + 3, y + cellH * 0.26, cellW - 6, cellH * 0.68);
      }
    }
  }

  ctx.fillStyle = '#475569';
  rCtx.fillStyle = 'rgb(160,160,160)';
  for (let col = 0; col <= bays; col++) {
    ctx.fillRect(col * cellW - 2, 0, 4, 512);
    rCtx.fillRect(col * cellW - 2, 0, 4, 512);
  }

  const map = configureRepeat(new THREE.CanvasTexture(cCanvas), 1, 1, true);
  const roughnessMap = configureRepeat(new THREE.CanvasTexture(rCanvas), 1, 1, false);
  return { map, roughnessMap };
}
