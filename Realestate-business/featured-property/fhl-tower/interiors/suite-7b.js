// Suite 7B, Level 7, FHL Tower: ILLUSTRATIVE Grade-A fitted-out office used by the showcase's 3D suite tour.
// This is not the real fit-out. It stays labelled "Illustrative layout" until FHL Properties supplies
// floor plans and photos. Everything is built in 1:1 metres in the same local frame as architecture.js
// (shape (x, y) -> world (x, -y)), so the suite sits exactly inside the curved prow of the Level 7 floor plate.

export const SUITE_7B = {
  id: '7B',
  level: 7,
  name: 'Suite 7B',
  layout: 'illustrative',
  // Partition wall between Suite 7B (the curved Gordon/Thurston prow) and the rest of Level 7.
  partitionX: -6.2,
  door: { z0: -1.2, z1: 0.6 },
};

// Camera stops inside the suite. pos = eye position, look = point the camera faces.
export const SUITE_7B_VIEWS = [
  { id: 'arrive', label: 'Harbour corner', pos: [-21.6, 1.62, 6.8], look: [-11.5, 1.05, -2.2] },
  { id: 'entrance', label: 'Entrance', pos: [-7.1, 1.62, -0.3], look: [-19.5, 1.12, 1.8] },
  { id: 'reception', label: 'Reception', pos: [-12.6, 1.62, 2.5], look: [-9.5, 1.05, -3.4] },
  { id: 'open-plan', label: 'Open-plan desks', pos: [-14.0, 1.62, 4.6], look: [-20.8, 0.85, -0.4] },
  { id: 'meeting', label: 'Meeting room', pos: [-8.6, 1.62, -7.3], look: [-13.4, 1.0, -10.8] },
  { id: 'kitchen', label: 'Kitchenette', pos: [-14.8, 1.62, -5.8], look: [-17.0, 1.0, -12.2] },
  { id: 'lounge', label: 'Lounge & views', pos: [-14.8, 1.62, 2.8], look: [-18.4, 1.15, 12.6] },
];

// Keep only the part of a polygon with x <= maxX (one-plane Sutherland-Hodgman clip).
function clipLeftOf(points, maxX) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const aIn = a.x <= maxX;
    const bIn = b.x <= maxX;
    if (aIn) out.push(a);
    if (aIn !== bIn) {
      const t = (maxX - a.x) / (b.x - a.x);
      out.push({ x: maxX, y: a.y + (b.y - a.y) * t });
    }
  }
  return out;
}

function polygonArea(points) {
  let a = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    a += p.x * q.y - q.x * p.y;
  }
  return Math.abs(a) / 2;
}

// =========================================================================
// PROCEDURAL HIGH-RES PBR TEXTURES (ZERO EXTERNAL ASSETS, NODE-SAFE)
// =========================================================================
function createCanvasTex(THREE, w, h, drawFn, { repeat = [1, 1], isColor = true, anisotropy = 4 } = {}) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function makeCarpetTexture(THREE, anisotropy) {
  return createCanvasTex(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#47525c';
    ctx.fillRect(0, 0, w, h);
    // 2x2 commercial 500mm carpet tiles with alternating subtle nap sheen
    const half = w / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.032)';
    ctx.fillRect(0, 0, half, half);
    ctx.fillRect(half, half, half, half);
    // Fine woven loop-pile grain
    for (let i = 0; i < 22000; i++) {
      const x = (i * 73) % w;
      const y = (i * 197 + Math.floor(i / 7)) % h;
      const bright = (i % 3 === 0) ? 14 : -10;
      const v = 74 + bright + (i % 13);
      ctx.fillStyle = `rgb(${v - 4},${v + 3},${v + 11})`;
      ctx.fillRect(x, y, (i % 2) + 1, 2);
    }
    // Subtle tile seam lines
    ctx.strokeStyle = 'rgba(24, 30, 36, 0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, half - 2, half - 2);
    ctx.strokeRect(half + 1, 1, half - 2, half - 2);
    ctx.strokeRect(1, half + 1, half - 2, half - 2);
    ctx.strokeRect(half + 1, half + 1, half - 2, half - 2);
  }, { repeat: [0.42, 0.42], anisotropy });
}

function makeTimberTexture(THREE, base = '#a67549', dark = '#7a512d', light = '#be8d5e', repeat = [1, 1], anisotropy = 4) {
  return createCanvasTex(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    // Subtle organic wood grain streaks
    for (let y = 0; y < h; y += 2) {
      const wave = Math.sin(y * 0.045) * 0.5 + Math.sin(y * 0.13) * 0.3;
      ctx.fillStyle = wave > 0.1 ? light : dark;
      ctx.globalAlpha = 0.09 + Math.abs(wave) * 0.08;
      ctx.fillRect(0, y, w, 2);
    }
    ctx.globalAlpha = 1;
    // Plank joint lines
    ctx.strokeStyle = 'rgba(42, 24, 12, 0.22)';
    ctx.lineWidth = 2;
    for (let y = 64; y < h; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }, { repeat, anisotropy });
}

function makeQuartzTexture(THREE, anisotropy) {
  return createCanvasTex(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#ece9e2';
    ctx.fillRect(0, 0, w, h);
    // Soft mineral speckles
    for (let i = 0; i < 4000; i++) {
      const x = (i * 131) % w;
      const y = (i * 257) % h;
      const shade = 212 + (i % 34);
      ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 6})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Delicate Calacatta veins
    ctx.strokeStyle = 'rgba(138, 134, 126, 0.18)';
    for (let v = 0; v < 7; v++) {
      ctx.lineWidth = 1.2 + (v % 3) * 0.8;
      ctx.beginPath();
      let x = (v * 83) % w;
      let y = 0;
      ctx.moveTo(x, y);
      for (let s = 1; s <= 12; s++) {
        x += Math.sin(s * 0.9 + v * 1.7) * 32 + 10;
        y = (s / 12) * h;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }, { repeat: [1.5, 1.5], anisotropy });
}

function makeFabricTexture(THREE, hexA, hexB, repeat = [3, 3], anisotropy = 4) {
  return createCanvasTex(THREE, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = hexA;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = hexB;
    ctx.globalAlpha = 0.22;
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
    for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);
    ctx.globalAlpha = 1;
  }, { repeat, anisotropy });
}

function makeRugTexture(THREE, anisotropy) {
  return createCanvasTex(THREE, 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#9c7d63';
    ctx.fillRect(0, 0, w, h);
    // Subtle woven horizontal threads
    for (let y = 0; y < h; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255,244,230,0.08)' : 'rgba(40,26,18,0.08)';
      ctx.fillRect(0, y, w, 2);
    }
    // Architectural framed border + soft geometric Pacific chevron lines
    ctx.strokeStyle = 'rgba(235, 224, 206, 0.34)';
    ctx.lineWidth = 6;
    ctx.strokeRect(18, 16, w - 36, h - 32);
    ctx.strokeStyle = 'rgba(42, 82, 84, 0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(30, 28, w - 60, h - 56);
    for (let x = 60; x < w - 60; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 42);
      ctx.lineTo(x + 24, h / 2);
      ctx.lineTo(x, h - 42);
      ctx.stroke();
    }
  }, { repeat: [1, 1], anisotropy });
}

function makeCeilingGridTexture(THREE, anisotropy) {
  return createCanvasTex(THREE, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#e8e6e0';
    ctx.fillRect(0, 0, w, h);
    // Fine acoustic mineral perforations
    ctx.fillStyle = 'rgba(90, 92, 95, 0.08)';
    for (let i = 0; i < 3600; i++) {
      ctx.fillRect((i * 89) % w, (i * 193) % h, 2, 2);
    }
    // 600mm acoustic T-bar grid
    ctx.strokeStyle = '#c4c2bc';
    ctx.lineWidth = 4;
    for (let p = 0; p <= w; p += 128) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(w, p); ctx.stroke();
    }
  }, { repeat: [0.42, 0.42], anisotropy });
}

function makeSignTexture(THREE, anisotropy) {
  return createCanvasTex(THREE, 1024, 512, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#182a31');
    grad.addColorStop(1, '#223841');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Recessed brushed-brass frame
    ctx.strokeStyle = '#d9b46a';
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, w - 48, h - 48);
    ctx.strokeStyle = 'rgba(217, 180, 106, 0.32)';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, 42, w - 84, h - 84);

    ctx.fillStyle = '#f2d38a';
    ctx.font = '600 162px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SUITE 7B', w / 2, 212);

    ctx.fillStyle = '#b9f3d9';
    ctx.font = '600 44px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('LEVEL 7  ·  FHL TOWER  ·  SUVA', w / 2, 354);
  }, { repeat: [1, 1], anisotropy });
}

function makeMonitorTexture(THREE, variant, anisotropy) {
  return createCanvasTex(THREE, 512, 288, (ctx, w, h) => {
    const dark = variant % 2 === 0;
    ctx.fillStyle = dark ? '#0f1821' : '#f4f7fa';
    ctx.fillRect(0, 0, w, h);
    // Top window bar
    ctx.fillStyle = dark ? '#182532' : '#dde6ee';
    ctx.fillRect(0, 0, w, 26);
    // Sidebar
    ctx.fillStyle = dark ? '#14202b' : '#e6eef4';
    ctx.fillRect(0, 26, 94, h - 26);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i === variant % 4 ? '#39a39b' : (dark ? '#2b3e4f' : '#bccad6');
      ctx.fillRect(14, 42 + i * 26, 66, 12);
    }
    if (variant === 0) {
      // Financial analytics dashboard
      const cols = ['#3fb6a8', '#e5b95c', '#4f9fd6', '#7ac77e'];
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#192a38';
        ctx.fillRect(110 + i * 96, 40, 86, 56);
        ctx.fillStyle = cols[i];
        ctx.fillRect(118 + i * 96, 52, 48, 8);
        ctx.fillStyle = '#dce8f2';
        ctx.fillRect(118 + i * 96, 70, 62, 14);
      }
      ctx.fillStyle = '#162532';
      ctx.fillRect(110, 110, 380, 158);
      for (let b = 0; b < 11; b++) {
        const bh = 36 + ((b * 37 + 19) % 102);
        ctx.fillStyle = b % 2 === 0 ? '#38a39b' : '#4a8ec2';
        ctx.fillRect(128 + b * 31, 252 - bh, 20, bh);
      }
    } else if (variant === 1) {
      // Architectural floorplan / spreadsheet view
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(108, 38, 386, 232);
      ctx.strokeStyle = '#cfdbe6';
      ctx.lineWidth = 1;
      for (let r = 0; r < 11; r++) {
        ctx.fillStyle = r === 0 ? '#234a5c' : (r % 2 === 0 ? '#f7fafc' : '#ffffff');
        ctx.fillRect(108, 38 + r * 21, 386, 21);
        ctx.strokeRect(108, 38 + r * 21, 386, 21);
      }
      ctx.fillStyle = '#38968f';
      ctx.fillRect(118, 44, 140, 9);
    } else if (variant === 2) {
      // CAD / Suva Harbour spatial map view
      ctx.fillStyle = '#152c3b';
      ctx.fillRect(110, 40, 380, 230);
      ctx.strokeStyle = '#53b8c9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(270, 155, 78, 0.3, Math.PI * 1.45);
      ctx.lineTo(410, 110);
      ctx.lineTo(410, 215);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = 'rgba(83, 184, 201, 0.18)';
      ctx.fill();
      ctx.fillStyle = '#f2c96d';
      ctx.fillRect(126, 56, 112, 12);
    } else {
      // Presentation / email client
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(108, 38, 140, 232);
      ctx.fillRect(258, 38, 236, 232);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i === 1 ? '#d7eef0' : '#eef3f7';
        ctx.fillRect(116, 48 + i * 35, 124, 27);
      }
      ctx.fillStyle = '#254a5c';
      ctx.fillRect(274, 54, 180, 14);
      ctx.fillStyle = '#9aaab8';
      for (let l = 0; l < 8; l++) ctx.fillRect(274, 86 + l * 18, 198 - (l % 3) * 32, 7);
    }
  }, { repeat: [1, 1], anisotropy });
}

function makeBoardroomTvTexture(THREE, anisotropy) {
  return createCanvasTex(THREE, 1024, 576, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0a1c26');
    bg.addColorStop(0.55, '#123342');
    bg.addColorStop(1, '#0c2330');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle harbour horizon graphic
    const sun = ctx.createRadialGradient(w * 0.74, h * 0.36, 12, w * 0.74, h * 0.36, 240);
    sun.addColorStop(0, 'rgba(245, 208, 122, 0.45)');
    sun.addColorStop(1, 'rgba(245, 208, 122, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, w, h);

    // Top bar
    ctx.fillStyle = '#d9b46a';
    ctx.fillRect(58, 54, 86, 5);
    ctx.fillStyle = '#b9f3d9';
    ctx.font = '600 24px system-ui, sans-serif';
    ctx.fillText('FHL PROPERTIES  ·  SUVA CBD', 58, 92);

    ctx.fillStyle = '#ffffff';
    ctx.font = '600 62px Georgia, serif';
    ctx.fillText('FHL Tower · Level 7', 58, 178);

    ctx.fillStyle = '#c5dde6';
    ctx.font = '400 26px system-ui, sans-serif';
    ctx.fillText('Corner of Gordon & Thurston Streets · Suva Harbour Views', 58, 228);

    // KPI metric cards
    const cards = [
      ['18 LEVELS', '62.04 m Grade-A Tower'],
      ['18,100 m²', 'Total Gross Floor Area'],
      ['11 GREEN', 'Sustainable Systems'],
    ];
    cards.forEach(([big, sub], i) => {
      const cx = 58 + i * 308;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(cx, 294, 286, 146);
      ctx.strokeStyle = 'rgba(217,180,106,0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx, 294, 286, 146);
      ctx.fillStyle = '#f3cf7c';
      ctx.font = '700 38px system-ui, sans-serif';
      ctx.fillText(big, cx + 24, 358);
      ctx.fillStyle = '#d4e6ed';
      ctx.font = '400 21px system-ui, sans-serif';
      ctx.fillText(sub, cx + 24, 404);
    });

    // Bottom ticker
    ctx.fillStyle = 'rgba(185, 243, 217, 0.16)';
    ctx.fillRect(58, 484, w - 116, 40);
    ctx.fillStyle = '#b9f3d9';
    ctx.font = '500 20px system-ui, sans-serif';
    ctx.fillText('SUITE 7B ILLUSTRATIVE FIT-OUT  ·  HARBOUR CORNER PRESENTATION SUITE', 80, 511);
  }, { repeat: [1, 1], anisotropy });
}

function makeArtworkTexture(THREE, anisotropy) {
  return createCanvasTex(THREE, 512, 340, (ctx, w, h) => {
    // Stylized warm Fiji coastal sunset & Suva lagoon painting
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#2a5678');
    sky.addColorStop(0.55, '#c98866');
    sky.addColorStop(1, '#f2ca88');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.62);

    const sea = ctx.createLinearGradient(0, h * 0.62, 0, h);
    sea.addColorStop(0, '#1e5b72');
    sea.addColorStop(1, '#103445');
    ctx.fillStyle = sea;
    ctx.fillRect(0, h * 0.62, w, h * 0.38);

    // Distant Joske's Thumb / Viti Levu silhouette
    ctx.fillStyle = '#244554';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.62);
    ctx.lineTo(110, h * 0.44);
    ctx.lineTo(175, h * 0.50);
    ctx.lineTo(230, h * 0.32);
    ctx.lineTo(275, h * 0.48);
    ctx.lineTo(395, h * 0.42);
    ctx.lineTo(w, h * 0.62);
    ctx.closePath();
    ctx.fill();

    // Sun shimmer on Suva Harbour
    ctx.fillStyle = 'rgba(255, 224, 152, 0.52)';
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(190 + (i % 3) * 14, h * 0.65 + i * 9, 120 - i * 7, 3);
    }
  }, { repeat: [1, 1], anisotropy });
}

/**
 * Builds the furnished Suite 7B interior with architectural materials, lighting, and custom furniture.
 * @param THREE three.js namespace
 * @param opts.createTowerFootprintShape from createFhlTowerArchitecture()
 * @param opts.floorY world Y of the Level 7 slab top
 * @param opts.ceilingY world Y of the Level 7 ceiling underside
 * @param opts.anisotropy optional renderer max anisotropy
 */
export function createSuite7B(THREE, { createTowerFootprintShape, floorY, ceilingY, anisotropy = 4 }) {
  const group = new THREE.Group();
  group.name = 'fhl-suite-7b';
  group.position.y = floorY;
  const H = ceilingY - floorY; // ~2.54 m clear ceiling height

  const carpetTex = makeCarpetTexture(THREE, anisotropy);
  const timberTex = makeTimberTexture(THREE, '#a8774b', '#7b512d', '#c19062', [1, 1], anisotropy);
  const timberFloorTex = makeTimberTexture(THREE, '#bc9468', '#987048', '#d2ac80', [3.5, 3.5], anisotropy);
  const quartzTex = makeQuartzTexture(THREE, anisotropy);
  const sofaTex = makeFabricTexture(THREE, '#cab89d', '#9e8b70', [4, 4], anisotropy);
  const tealTex = makeFabricTexture(THREE, '#2e6f6d', '#1c4d4c', [4, 4], anisotropy);
  const rugTex = makeRugTexture(THREE, anisotropy);
  const ceilingGridTex = makeCeilingGridTexture(THREE, anisotropy);
  const monitorTextures = [0, 1, 2, 3].map(i => makeMonitorTexture(THREE, i, anisotropy));

  const mat = (color, roughness = 0.7, metalness = 0.02, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

  const M = {
    carpet: mat(carpetTex ? 0xffffff : 0x4b5661, 0.94, 0.02, { map: carpetTex }),
    woodFloor: mat(timberFloorTex ? 0xffffff : 0xb89066, 0.52, 0.04, { map: timberFloorTex }),
    ceiling: mat(ceilingGridTex ? 0xffffff : 0xe8e6e0, 0.88, 0.02, {
      map: ceilingGridTex,
      emissive: new THREE.Color(0xf4efe6),
      emissiveIntensity: 0.16,
      side: THREE.DoubleSide,
    }),
    rug: mat(rugTex ? 0xffffff : 0x8e6f55, 0.95, 0.01, { map: rugTex }),
    wall: mat(0xedeae2, 0.86, 0.02, { emissive: new THREE.Color(0xedeae2), emissiveIntensity: 0.22 }),
    skirting: mat(0x282e34, 0.55, 0.25),
    timber: mat(timberTex ? 0xffffff : 0xa8774c, 0.52, 0.05, { map: timberTex }),
    timberDark: mat(0x5b3e28, 0.58, 0.04),
    feltDark: mat(0x22282d, 0.96, 0.0),
    deskTop: mat(0xf4f2ec, 0.36, 0.04),
    metal: mat(0x262b30, 0.36, 0.74),
    chrome: mat(0xd4dce0, 0.18, 0.88),
    brass: mat(0xd8b163, 0.28, 0.82),
    chair: mat(tealTex ? 0xffffff : 0x2f6d6b, 0.78, 0.03, { map: tealTex }),
    chairMesh: mat(0x2a3238, 0.72, 0.1),
    chairDark: mat(0x1f2428, 0.62, 0.18),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xd4edf4,
      roughness: 0.05,
      metalness: 0.06,
      reflectivity: 0.9,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
    frostedBand: new THREE.MeshStandardMaterial({
      color: 0xeaf4f6,
      roughness: 0.45,
      metalness: 0.02,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
    blind: new THREE.MeshStandardMaterial({
      color: 0xd8d5cd,
      roughness: 0.88,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
    }),
    frame: mat(0x23282e, 0.42, 0.62),
    quartz: mat(quartzTex ? 0xffffff : 0xe8e4dc, 0.24, 0.06, { map: quartzTex }),
    cabinet: mat(0x36434c, 0.54, 0.08),
    fridge: mat(0xd3d8dc, 0.24, 0.76),
    sofa: mat(sofaTex ? 0xffffff : 0xc6b497, 0.86, 0.02, { map: sofaTex }),
    pillowTeal: mat(0x2b6e6d, 0.85, 0.02),
    pillowOchre: mat(0xc78f42, 0.85, 0.02),
    ceramic: mat(0xf0ece3, 0.32, 0.06),
    pot: mat(0x6d5849, 0.76, 0.04),
    potCream: mat(0xd9d2c5, 0.64, 0.04),
    soil: mat(0x2e241b, 0.98, 0.0),
    leaf: mat(0x366f3e, 0.62, 0.04, { side: THREE.DoubleSide }),
    leafLight: mat(0x528f4e, 0.58, 0.04, { side: THREE.DoubleSide }),
    ledBar: new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      emissive: new THREE.Color(0xfff1d4),
      emissiveIntensity: 1.65,
      roughness: 0.2,
    }),
    warmGlow: new THREE.MeshStandardMaterial({
      color: 0xffefc9,
      emissive: new THREE.Color(0xffd280),
      emissiveIntensity: 1.35,
      roughness: 0.25,
    }),
    hvacDark: mat(0x181c20, 0.8, 0.2),
  };

  const add = (geo, material, x, y, z, rotY = 0, { receive = true } = {}) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.castShadow = false;
    m.receiveShadow = receive;
    group.add(m);
    return m;
  };
  const box = (w, h, d, material, x, y, z, rotY = 0, opts) =>
    add(new THREE.BoxGeometry(w, h, d), material, x, y, z, rotY, opts);
  const cyl = (r0, r1, h, material, x, y, z, seg = 16, opts) =>
    add(new THREE.CylinderGeometry(r0, r1, h, seg), material, x, y, z, 0, opts);

  // =========================================================================
  // 1. ARCHITECTURAL SHELL: FLOORING, SUSPENDED CEILING, PERIMETER SILLS & BLINDS
  // =========================================================================
  const plate = createTowerFootprintShape(0.62).getSpacedPoints(220).map(p => ({ x: p.x, y: p.y }));
  const suitePoly = clipLeftOf(plate, SUITE_7B.partitionX);
  const areaSqm = polygonArea(suitePoly);

  const suiteShape = new THREE.Shape(suitePoly.map(p => new THREE.Vector2(p.x, p.y)));
  const carpetGeo = new THREE.ShapeGeometry(suiteShape);
  carpetGeo.rotateX(-Math.PI / 2);
  const carpet = add(carpetGeo, M.carpet, 0, 0.012, 0);
  carpet.name = 'suite-carpet';
  carpet.material.side = THREE.DoubleSide;

  // Engineered oak flooring zones for reception foyer & kitchenette breakout (with brushed-brass transition trim)
  box(5.6, 0.012, 7.6, M.woodFloor, -9.2, 0.018, -1.6);
  box(0.04, 0.014, 7.64, M.brass, -12.0, 0.019, -1.6);
  box(5.64, 0.014, 0.04, M.brass, -9.2, 0.019, 2.2);
  box(5.64, 0.014, 0.04, M.brass, -9.2, 0.019, -5.4);

  box(5.4, 0.012, 4.9, M.woodFloor, -17.0, 0.018, -10.2);
  box(5.44, 0.014, 0.04, M.brass, -17.0, 0.019, -7.75);
  box(0.04, 0.014, 4.94, M.brass, -14.3, 0.019, -10.2);
  box(0.04, 0.014, 4.94, M.brass, -19.7, 0.019, -10.2);

  // Suspended acoustic ceiling grid + recessed linear LED troffers + dark linear HVAC slot diffusers
  const ceilingGeo = new THREE.ShapeGeometry(suiteShape);
  ceilingGeo.rotateX(-Math.PI / 2);
  const ceilingPlane = add(ceilingGeo, M.ceiling, 0, H - 0.012, 0, 0, { receive: false });
  ceilingPlane.name = 'suite-ceiling-grid';

  for (const [lx, lz, len, rot] of [
    [-20.8, 0.0, 5.4, 0],
    [-17.4, 0.0, 5.4, 0],
    [-19.5, 4.4, 4.6, 0],
    [-11.0, -9.6, 3.6, 0],
    [-17.0, -9.8, 3.6, 0],
    [-10.2, 0.2, 4.2, Math.PI / 2],
    [-17.5, 8.2, 5.2, 0],
  ]) {
    box(len, 0.03, 0.16, M.frame, lx, H - 0.025, lz, rot);
    box(len - 0.08, 0.022, 0.1, M.ledBar, lx, H - 0.032, lz, rot);
  }
  for (const [hx, hz, len, rot] of [
    [-19.2, -2.4, 4.8, 0],
    [-19.2, 2.5, 4.8, 0],
    [-11.0, -7.8, 3.4, 0],
    [-17.5, 6.0, 4.2, 0],
  ]) {
    box(len, 0.02, 0.08, M.hvacDark, hx, H - 0.022, hz, rot);
  }

  // Perimeter curved aluminum window sill ledge, upper roller-blind pelmet, interior mullions & sheer blinds
  const perimPts = suitePoly.filter(p => p.x < SUITE_7B.partitionX - 0.05);
  const perimStep = 4;
  for (let i = 0; i < perimPts.length - 1; i += perimStep) {
    const a = perimPts[i];
    const b = perimPts[Math.min(i + perimStep, perimPts.length - 1)];
    const ax = a.x, az = -a.y;
    const bx = b.x, bz = -b.y;
    const segLen = Math.hypot(bx - ax, bz - az);
    if (segLen < 0.05 || segLen > 4.5) continue;
    const mx = (ax + bx) / 2;
    const mz = (az + bz) / 2;
    const yaw = Math.atan2(bx - ax, bz - az);
    // Low perimeter sill ledge + upper pelmet
    box(0.18, 0.14, segLen + 0.06, M.frame, mx, 0.08, mz, yaw);
    box(0.16, 0.16, segLen + 0.06, M.frame, mx, H - 0.09, mz, yaw);
    // Interior vertical mullions spaced cleanly along the glass
    if (i % 8 === 0) {
      box(0.08, H - 0.14, 0.06, M.frame, mx, H / 2, mz, yaw);
    }
    // Sheer solar roller blinds partially drawn (top 42 cm) along the bright harbour curve
    if (mx < -14 && mz > -4) {
      box(0.02, 0.44, segLen + 0.04, M.blind, mx, H - 0.36, mz, yaw);
      box(0.03, 0.025, segLen + 0.04, M.chrome, mx, H - 0.58, mz, yaw);
    }
  }

  // =========================================================================
  // 2. ENTRANCE PARTITION, FLUTED TIMBER SLAT WALL, GLASS DOOR & ACCESS READER
  // =========================================================================
  const zs = suitePoly.filter(p => Math.abs(p.x - SUITE_7B.partitionX) < 1e-6).map(p => -p.y);
  const zMin = Math.min(...zs);
  const zMax = Math.max(...zs);
  const px = SUITE_7B.partitionX;
  const { z0: d0, z1: d1 } = SUITE_7B.door;

  // Plasterboard partition walls with shadowline skirting & top shadow reveal
  const addPartitionSpan = (zA, zB) => {
    const len = zB - zA;
    const mid = (zA + zB) / 2;
    box(0.15, H, len, M.wall, px, H / 2, mid, 0, { cast: true });
    box(0.17, 0.10, len, M.skirting, px, 0.05, mid);
    box(0.17, 0.03, len, M.skirting, px, H - 0.015, mid);
  };
  addPartitionSpan(zMin, d0);
  addPartitionSpan(d1, zMax);
  box(0.15, H - 2.30, d1 - d0, M.wall, px, 2.30 + (H - 2.30) / 2, (d0 + d1) / 2);

  // Anodized aluminum doorway jambs, header, frameless glass entry door & frosted safety band
  box(0.18, 2.32, 0.05, M.frame, px, 1.16, d0 + 0.025);
  box(0.18, 2.32, 0.05, M.frame, px, 1.16, d1 - 0.025);
  box(0.18, 0.06, d1 - d0, M.frame, px, 2.29, (d0 + d1) / 2);
  box(0.025, 2.24, d1 - d0 - 0.10, M.glass, px, 1.13, (d0 + d1) / 2);
  box(0.032, 0.34, d1 - d0 - 0.12, M.frostedBand, px, 1.24, (d0 + d1) / 2);
  // Brushed stainless tubular door pull handles (inside & outside)
  for (const ox of [-0.07, 0.07]) {
    cyl(0.016, 0.016, 0.92, M.chrome, px + ox, 1.08, d1 - 0.18, 12);
    box(0.07, 0.02, 0.02, M.chrome, px + ox * 0.5, 1.44, d1 - 0.18);
    box(0.07, 0.02, 0.02, M.chrome, px + ox * 0.5, 0.72, d1 - 0.18);
  }
  // Electronic card-access reader beside the door
  box(0.03, 0.14, 0.08, M.frame, px - 0.09, 1.18, d1 + 0.22);
  box(0.034, 0.02, 0.04, new THREE.MeshStandardMaterial({ color: 0x52f29b, emissive: 0x3be088, emissiveIntensity: 1.4 }), px - 0.095, 1.21, d1 + 0.22);

  // Fluted acoustic timber slat feature wall + backlit brass-trimmed SUITE 7B plaque
  box(0.03, H - 0.14, 4.0, M.feltDark, px - 0.09, H / 2, 2.7);
  {
    const slatCount = 33;
    const slatInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, H - 0.16, 0.055), M.timber, slatCount);
    const dm = new THREE.Object3D();
    for (let i = 0; i < slatCount; i++) {
      dm.position.set(px - 0.12, H / 2, 0.78 + i * 0.12);
      dm.updateMatrix();
      slatInst.setMatrixAt(i, dm.matrix);
    }
    group.add(slatInst);
  }
  const signTex = makeSignTexture(THREE, anisotropy);
  const signBack = box(0.04, 0.86, 1.66, M.brass, px - 0.155, 1.62, 2.7);
  signBack.name = 'suite-7b-sign-frame';
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.60, 0.80),
    new THREE.MeshStandardMaterial({
      map: signTex,
      color: signTex ? 0xffffff : 0x21343b,
      roughness: 0.35,
      metalness: 0.15,
      emissive: 0xffffff,
      emissiveMap: signTex,
      emissiveIntensity: 0.22,
    }),
  );
  sign.name = 'suite-7b-sign';
  sign.position.set(px - 0.18, 1.62, 2.7);
  sign.rotation.y = -Math.PI / 2;
  group.add(sign);

  // Framed Fiji coastal artwork on the wall south of the door
  const artTex = makeArtworkTexture(THREE, anisotropy);
  box(0.04, 1.06, 1.56, M.timberDark, px - 0.095, 1.54, -2.9);
  const artPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.44, 0.94),
    new THREE.MeshStandardMaterial({ map: artTex, color: artTex ? 0xffffff : 0x457088, roughness: 0.45 }),
  );
  artPlane.position.set(px - 0.12, 1.54, -2.9);
  artPlane.rotation.y = -Math.PI / 2;
  group.add(artPlane);

  // =========================================================================
  // 3. RECEPTION DESK (FLUTED TIMBER, WATERFALL QUARTZ, PENDANT & DETAILS)
  // =========================================================================
  {
    const rx = -9.5, rz = -3.35;
    // Recessed dark toe-kick with warm LED underglow strip
    box(2.74, 0.10, 0.68, M.frame, rx, 0.05, rz);
    box(2.76, 0.025, 0.03, M.warmGlow, rx, 0.09, rz + 0.36);
    // Main fluted timber reception counter body
    box(2.86, 0.94, 0.76, M.timber, rx, 0.57, rz);
    const fluteCount = 25;
    const fluteInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, 0.92, 0.03), M.timberDark, fluteCount);
    const dm = new THREE.Object3D();
    for (let i = 0; i < fluteCount; i++) {
      dm.position.set(rx - 1.32 + i * 0.11, 0.57, rz + 0.39);
      dm.updateMatrix();
      fluteInst.setMatrixAt(i, dm.matrix);
    }
    group.add(fluteInst);
    // Waterfall veined quartz transaction top & side cheeks
    box(3.04, 0.055, 0.96, M.quartz, rx, 1.07, rz + 0.05, 0, { cast: true });
    box(0.055, 1.07, 0.96, M.quartz, rx - 1.49, 0.54, rz + 0.05);
    box(0.055, 1.07, 0.96, M.quartz, rx + 1.49, 0.54, rz + 0.05);
    // Lower work desk behind counter
    box(2.50, 0.04, 0.62, M.deskTop, rx, 0.74, rz - 0.42);
    // Reception monitor, stand, keyboard, desk phone & ceramic floral vase
    addMonitor(rx + 0.45, 0.76, rz - 0.30, Math.PI, 3);
    box(0.38, 0.016, 0.13, M.chairDark, rx + 0.45, 0.77, rz - 0.54);
    box(0.18, 0.07, 0.16, M.chairDark, rx - 0.55, 0.79, rz - 0.44, 0.25);
    // Small white ceramic vase with greenery on reception transaction counter
    cyl(0.06, 0.08, 0.22, M.ceramic, rx - 1.05, 1.20, rz + 0.14, 14);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.24), k % 2 ? M.leaf : M.leafLight);
      leaf.position.set(rx - 1.05 + Math.cos(a) * 0.07, 1.36, rz + 0.14 + Math.sin(a) * 0.07);
      leaf.rotation.set(0.45, a, 0.25);
      group.add(leaf);
    }
    ergoChair(rx + 0.15, rz - 1.02, 0);
    // Linear brass architectural pendant above reception
    addLinearPendant(rx, rz + 0.04, 2.2, 2.15, 0);
  }

  // =========================================================================
  // 4. GLASS EXECUTIVE MEETING ROOM (BOARDROOM)
  // =========================================================================
  {
    const mx0 = -14.2, mx1 = -8.0, mz0 = -12.4, mz1 = -6.8;
    const glassWall = (len, x, z, rotY) => {
      box(len, H - 0.04, 0.028, M.glass, x, H / 2, z, rotY);
      box(len, 0.055, 0.065, M.frame, x, H - 0.028, z, rotY);
      box(len, 0.055, 0.065, M.frame, x, 0.028, z, rotY);
      // Horizontal frosted privacy manifestation band across mid-glass
      box(len - 0.04, 0.52, 0.032, M.frostedBand, x, 1.24, z, rotY);
      // Vertical slim mullions every ~1.6 m
      const segs = Math.max(1, Math.round(len / 1.6));
      for (let i = 0; i <= segs; i++) {
        const off = -len / 2 + (len * i) / segs;
        const ox = rotY === 0 ? x + off : x;
        const oz = rotY === 0 ? z : z - off;
        box(0.035, H - 0.04, 0.055, M.frame, ox, H / 2, oz, rotY);
      }
    };
    // Front wall with 1.05 m door opening, west and east glass partitions
    glassWall(mx1 - mx0 - 1.65, (mx0 + (mx1 - 1.65)) / 2, mz1, 0);
    glassWall(0.60, mx1 - 0.30, mz1, 0);
    glassWall(mz1 - mz0, mx0, (mz0 + mz1) / 2, Math.PI / 2);
    glassWall(mz1 - mz0, mx1, (mz0 + mz1) / 2, Math.PI / 2);
    // Slightly ajar frameless glass boardroom door with brushed-brass pull handle
    const doorPivot = new THREE.Group();
    doorPivot.position.set(mx1 - 1.62, 0, mz1);
    doorPivot.rotation.y = 0.22;
    const addDoorPart = (w, h, d, mat2, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat2);
      m.position.set(x, y, z);
      doorPivot.add(m);
    };
    addDoorPart(0.98, H - 0.08, 0.026, M.glass, 0.49, (H - 0.08) / 2 + 0.02, 0);
    addDoorPart(0.96, 0.52, 0.03, M.frostedBand, 0.49, 1.24, 0);
    addDoorPart(0.03, 0.92, 0.03, M.brass, 0.86, 1.08, 0.04);
    addDoorPart(0.03, 0.92, 0.03, M.brass, 0.86, 1.08, -0.04);
    group.add(doorPivot);

    const mcx = (mx0 + mx1) / 2;
    const mcz = (mz0 + mz1) / 2;
    // Chamfered solid-oak boardroom table with center brushed-aluminum power/data box & sculpted twin legs
    box(3.40, 0.055, 1.32, M.timber, mcx, 0.74, mcz, 0, { cast: true });
    box(3.34, 0.03, 1.26, M.timberDark, mcx, 0.70, mcz);
    box(0.68, 0.016, 0.18, M.chrome, mcx, 0.772, mcz);
    for (const lx of [-1.12, 1.12]) {
      box(0.08, 0.70, 0.84, M.metal, mcx + lx, 0.35, mcz, 0, { cast: true });
      box(0.42, 0.03, 0.92, M.metal, mcx + lx, 0.018, mcz);
    }
    box(2.24, 0.06, 0.06, M.metal, mcx, 0.32, mcz);

    // Conference speakerphone, water carafe, glasses & notebooks on the table
    cyl(0.11, 0.13, 0.035, M.chairDark, mcx + 0.52, 0.785, mcz, 12);
    cyl(0.05, 0.06, 0.24, M.glass, mcx - 0.65, 0.89, mcz + 0.14, 14);
    cyl(0.032, 0.028, 0.09, M.glass, mcx - 0.50, 0.815, mcz + 0.20, 12);
    cyl(0.032, 0.028, 0.09, M.glass, mcx - 0.78, 0.815, mcz + 0.06, 12);
    box(0.22, 0.014, 0.30, M.ceramic, mcx + 1.05, 0.775, mcz + 0.34, 0.12);
    box(0.22, 0.014, 0.30, M.chairDark, mcx - 1.05, 0.775, mcz - 0.32, -0.18);

    // 6 Executive swivel chairs
    for (const dx of [-1.08, 0, 1.08]) {
      ergoChair(mcx + dx, mcz - 1.04, Math.PI, true);
      ergoChair(mcx + dx, mcz + 1.04, 0, true);
    }

    // 75" 4K Wall Display with crisp FHL Tower presentation deck + slim soundbar
    const tvTex = makeBoardroomTvTexture(THREE, anisotropy);
    box(0.05, 1.06, 1.82, M.metal, mx0 + 0.09, 1.46, mcz, 0, { cast: true });
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.74, 0.98),
      new THREE.MeshStandardMaterial({
        map: tvTex,
        color: tvTex ? 0xffffff : 0x163442,
        roughness: 0.16,
        metalness: 0.12,
        emissive: 0xffffff,
        emissiveMap: tvTex,
        emissiveIntensity: 0.42,
      }),
    );
    tvScreen.name = 'boardroom-tv';
    tvScreen.position.set(mx0 + 0.122, 1.46, mcz);
    tvScreen.rotation.y = Math.PI / 2;
    group.add(tvScreen);
    box(0.07, 0.08, 1.12, M.chairDark, mx0 + 0.11, 0.86, mcz);

    // Architectural linear pendant above the boardroom table
    addLinearPendant(mcx, mcz, 2.8, 2.12, 0);
    // Tall indoor fiddle-leaf fig in corner
    fiddleLeafPlant(mx1 - 0.55, mz0 + 0.55, 1.65);
  }

  // =========================================================================
  // 5. KITCHENETTE & BREAKOUT BAR (UPPER CABINETS, GOOSENECK TAP, ESPRESSO)
  // =========================================================================
  {
    const kz = -12.0;
    // Lower slate cabinets with recessed toe-kick & individual door reveal grooves + brass pulls
    box(2.96, 0.10, 0.58, M.frame, -17.0, 0.05, kz);
    box(2.98, 0.78, 0.64, M.cabinet, -17.0, 0.49, kz, 0, { cast: true });
    for (let i = 0; i < 5; i++) {
      const dx = -18.18 + i * 0.59;
      box(0.55, 0.72, 0.02, M.cabinet, dx, 0.49, kz + 0.33);
      box(0.012, 0.74, 0.025, M.frame, dx + 0.29, 0.49, kz + 0.33);
      box(0.14, 0.018, 0.028, M.brass, dx, 0.77, kz + 0.35);
    }
    // Veined quartz benchtop & full-height quartz splashback
    box(3.04, 0.045, 0.68, M.quartz, -17.0, 0.90, kz + 0.01, 0, { cast: true });
    box(3.04, 0.58, 0.03, M.quartz, -17.0, 1.20, kz - 0.31);

    // Upper wall cabinets + warm under-cabinet LED task strip
    box(2.98, 0.72, 0.38, M.cabinet, -17.0, 1.86, kz - 0.13, 0, { cast: true });
    box(2.86, 0.018, 0.04, M.warmGlow, -17.0, 1.49, kz - 0.18);
    for (let i = 0; i < 5; i++) {
      const dx = -18.18 + i * 0.59;
      box(0.012, 0.70, 0.02, M.frame, dx + 0.29, 1.86, kz + 0.07);
      box(0.12, 0.018, 0.024, M.brass, dx, 1.56, kz + 0.08);
    }

    // Stainless sink basin + arched gooseneck mixer tap
    box(0.56, 0.025, 0.40, M.chrome, -16.45, 0.925, kz + 0.02);
    box(0.48, 0.02, 0.32, M.metal, -16.45, 0.935, kz + 0.02);
    cyl(0.018, 0.022, 0.26, M.chrome, -16.45, 1.05, kz - 0.20, 10);
    box(0.03, 0.03, 0.18, M.chrome, -16.45, 1.18, kz - 0.12);
    cyl(0.014, 0.014, 0.06, M.chrome, -16.45, 1.14, kz - 0.04, 8);

    // Espresso coffee machine + mug pair
    box(0.30, 0.34, 0.28, M.chairDark, -17.25, 1.09, kz - 0.04);
    box(0.28, 0.05, 0.18, M.chrome, -17.25, 0.95, kz + 0.06);
    cyl(0.038, 0.034, 0.085, M.ceramic, -17.16, 0.99, kz + 0.12, 10);
    cyl(0.038, 0.034, 0.085, M.pillowTeal, -17.34, 0.99, kz + 0.12, 10);

    // Stainless microwave
    box(0.48, 0.30, 0.36, M.metal, -17.95, 1.07, kz - 0.02, 0, { cast: true });
    box(0.32, 0.22, 0.02, M.chairDark, -18.01, 1.07, kz + 0.165);
    box(0.08, 0.20, 0.02, M.chrome, -17.77, 1.07, kz + 0.165);

    // Brushed stainless French-door refrigerator with vertical bar handles & water dispenser
    box(0.86, 1.94, 0.72, M.fridge, -15.0, 0.97, kz + 0.02, 0, { cast: true });
    box(0.014, 1.24, 0.02, M.frame, -15.0, 1.30, kz + 0.385);
    box(0.84, 0.018, 0.02, M.frame, -15.0, 0.66, kz + 0.385);
    box(0.022, 0.56, 0.035, M.chrome, -15.06, 1.30, kz + 0.40);
    box(0.022, 0.56, 0.035, M.chrome, -14.94, 1.30, kz + 0.40);
    box(0.18, 0.26, 0.02, M.chairDark, -15.22, 1.36, kz + 0.385);

    // Round marble/oak high breakout table with brass pedestal, ceramic bowl & 3 contoured bar stools
    const tx = -17.0, tz = -9.6;
    cyl(0.58, 0.56, 0.04, M.quartz, tx, 1.03, tz, 32, { cast: true });
    cyl(0.045, 0.055, 1.0, M.brass, tx, 0.51, tz, 14);
    cyl(0.32, 0.34, 0.025, M.brass, tx, 0.018, tz, 24);
    // Ceramic bowl & 2 coffee cups on high table
    cyl(0.14, 0.09, 0.07, M.ceramic, tx, 1.085, tz, 16);
    cyl(0.04, 0.035, 0.08, M.ceramic, tx + 0.26, 1.09, tz + 0.18, 12);
    cyl(0.04, 0.035, 0.08, M.ceramic, tx - 0.24, 1.09, tz - 0.16, 12);
    addLinearPendant(tx, tz, 0.95, 2.15, 0);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.45;
      const sx = tx + Math.cos(a) * 0.86;
      const sz = tz + Math.sin(a) * 0.86;
      barStool(sx, sz, -a + Math.PI / 2);
    }
  }

  // =========================================================================
  // 6. OPEN-PLAN WORKSTATIONS: 8 DESKS, ERGONOMIC CHAIRS, SCREENS & PROPS
  // =========================================================================
  for (let i = 0; i < 4; i++) {
    const dx = -22.0 + i * 1.62;
    for (const side of [-1, 1]) {
      const dz = side * 0.43;
      // Beveled white laminate desktop & dark steel A-frame legs + cable tray
      box(1.56, 0.036, 0.78, M.deskTop, dx, 0.74, dz, 0, { cast: true });
      box(0.045, 0.72, 0.72, M.metal, dx - 0.74, 0.36, dz);
      box(1.42, 0.06, 0.08, M.metal, dx, 0.66, dz - side * 0.26);

      // Slim-bezel monitor on articulated V-base stand with varied realistic UI screens
      const monVar = (i + (side > 0 ? 0 : 2)) % 4;
      addMonitor(dx, 0.76, dz - side * 0.24, side > 0 ? 0 : Math.PI, monVar);

      // Desk mat, keyboard & wireless mouse
      box(0.72, 0.006, 0.32, M.feltDark, dx, 0.762, dz + side * 0.12);
      box(0.40, 0.014, 0.13, M.chairDark, dx - 0.05, 0.772, dz + side * 0.12);
      box(0.065, 0.022, 0.105, M.chairDark, dx + 0.24, 0.775, dz + side * 0.12);

      // Subtle human desk props (ceramic mug or open notebook)
      if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
        cyl(0.038, 0.034, 0.085, i % 2 === 0 ? M.ceramic : M.pillowTeal, dx - 0.50, 0.80, dz + side * 0.06, 12);
      } else {
        box(0.20, 0.012, 0.26, M.ceramic, dx + 0.50, 0.768, dz + side * 0.08, side * 0.18);
      }

      ergoChair(dx + (i % 2 === 0 ? 0.04 : -0.04), dz + side * 0.84, side > 0 ? 0 : Math.PI);
    }
    // Fabric-wrapped acoustic divider screen with brushed aluminum trim clamps
    box(1.54, 0.40, 0.032, M.chair, dx, 0.96, 0, 0, { cast: true });
    box(1.56, 0.022, 0.038, M.chrome, dx, 1.16, 0);
    box(0.04, 0.06, 0.06, M.chrome, dx - 0.55, 0.77, 0);
    box(0.04, 0.06, 0.06, M.chrome, dx + 0.55, 0.77, 0);
  }
  // End leg panel on the east end of the desk bench
  box(0.045, 0.72, 1.56, M.metal, -22.0 + 3 * 1.62 + 0.78, 0.36, 0);

  // =========================================================================
  // 7. PRINT & STORAGE CREDENZA
  // =========================================================================
  {
    const sx = -13.4, sz = -1.3;
    box(1.88, 0.08, 0.48, M.frame, sx, 0.04, sz);
    box(1.90, 0.94, 0.52, M.cabinet, sx, 0.55, sz, 0, { cast: true });
    box(1.94, 0.035, 0.56, M.quartz, sx, 1.04, sz);
    for (let i = 0; i < 3; i++) {
      const cx = sx - 0.61 + i * 0.61;
      box(0.012, 0.88, 0.02, M.frame, cx + 0.30, 0.55, sz + 0.27);
      box(0.14, 0.018, 0.025, M.brass, cx, 0.88, sz + 0.28);
    }
    // Detailed multifunction office laser printer/copier
    box(0.64, 0.34, 0.50, M.ceramic, sx - 0.12, 1.23, sz, 0, { cast: true });
    box(0.60, 0.14, 0.48, M.chairDark, sx - 0.12, 1.44, sz);
    box(0.56, 0.04, 0.46, M.ceramic, sx - 0.12, 1.52, sz);
    box(0.18, 0.09, 0.03, M.metal, sx + 0.08, 1.46, sz + 0.26, 0);
    box(0.28, 0.02, 0.24, M.deskTop, sx - 0.16, 1.38, sz + 0.10);
    // Neatly stacked office binders beside printer
    for (let b = 0; b < 4; b++) {
      box(0.06, 0.30, 0.26, b % 2 === 0 ? M.cabinet : M.pillowTeal, sx + 0.52 + b * 0.08, 1.21, sz - 0.04);
    }
  }

  // =========================================================================
  // 8. HARBOUR-VIEW EXECUTIVE LOUNGE (MULTI-CUSHION SOFA, ARMCHAIRS, FLOOR LAMP)
  // =========================================================================
  {
    box(8.0, 0.014, 3.6, M.rug, -17.5, 0.022, 8.2);
    plushSofa(-17.5, 6.95, 0);

    // Oval oak & brushed-brass coffee table with books & ceramic tray
    const ctx = -17.5, ctz = 8.48;
    const topGeo = new THREE.CylinderGeometry(0.66, 0.64, 0.04, 28);
    topGeo.scale(1.25, 1, 0.68);
    add(topGeo, M.timber, ctx, 0.39, ctz, 0, { cast: true });
    for (const [lx, lz] of [[-0.52, -0.22], [0.52, -0.22], [-0.52, 0.22], [0.52, 0.22]]) {
      cyl(0.018, 0.014, 0.37, M.brass, ctx + lx, 0.19, ctz + lz, 8);
    }
    // Coffee-table art books & ceramic tray
    box(0.32, 0.035, 0.24, M.cabinet, ctx - 0.26, 0.425, ctz + 0.04, 0.12);
    box(0.28, 0.026, 0.20, M.ceramic, ctx - 0.25, 0.455, ctz + 0.03, 0.24);
    cyl(0.16, 0.15, 0.025, M.ceramic, ctx + 0.30, 0.422, ctz - 0.04, 18);
    cyl(0.045, 0.055, 0.11, M.pillowTeal, ctx + 0.30, 0.485, ctz - 0.04, 12);

    loungeArmchair(-20.25, 8.65, Math.PI / 2 - 0.36);
    loungeArmchair(-14.75, 8.65, -Math.PI / 2 + 0.36);

    // Brushed-brass arc floor lamp beside the sofa
    const fx = -15.65, fz = 6.65;
    cyl(0.20, 0.22, 0.035, M.quartz, fx, 0.02, fz, 18);
    cyl(0.018, 0.022, 1.92, M.brass, fx, 0.98, fz, 10);
    box(0.56, 0.02, 0.02, M.brass, fx - 0.26, 1.92, fz + 0.10, -0.35);
    cyl(0.14, 0.22, 0.24, M.warmGlow, fx - 0.48, 1.78, fz + 0.20, 18);
  }

  // =========================================================================
  // 9. REALISTIC BOTANICAL INDOOR PLANTS ALONG THE HARBOUR WINDOWS (6 + 1)
  // =========================================================================
  indoorPalm(-23.6, -2.5, 1.95);
  fiddleLeafPlant(-21.6, 10.4, 1.75);
  indoorPalm(-12.4, 10.9, 1.70);
  fiddleLeafPlant(-8.4, 4.6, 1.85);
  indoorPalm(-19.5, -11.0, 1.55);
  fiddleLeafPlant(-23.9, 4.1, 1.65);

  // =========================================================================
  // FURNITURE & BOTANICAL COMPONENT BUILDERS
  // =========================================================================
  function addMonitor(x, baseY, z, rotY, variant) {
    const g = new THREE.Group();
    g.position.set(x, baseY, z);
    g.rotation.y = rotY;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.16), M.metal);
    base.position.set(0, 0.006, 0);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.19, 0.025), M.metal);
    neck.position.set(0, 0.10, -0.04);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 0.022), M.chairDark);
    housing.position.set(0, 0.29, 0);
    housing.castShadow = true;
    const tex = monitorTextures[variant % monitorTextures.length];
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.585, 0.325),
      new THREE.MeshStandardMaterial({
        map: tex,
        color: tex ? 0xffffff : 0x2a5d7a,
        roughness: 0.22,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.42,
      }),
    );
    screen.position.set(0, 0.29, 0.013);
    g.add(base, neck, housing, screen);
    group.add(g);
  }

  function addLinearPendant(x, z, len, y, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const drop = Math.max(0.15, H - y);
    for (const sx of [-len * 0.36, len * 0.36]) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, drop, 6), M.metal);
      wire.position.set(sx, y + drop / 2, 0);
      g.add(wire);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.055, 0.085), M.brass);
    bar.position.set(0, y, 0);
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(len - 0.04, 0.018, 0.06), M.ledBar);
    diffuser.position.set(0, y - 0.03, 0);
    g.add(bar, diffuser);
    group.add(g);
  }

  function ergoChair(x, z, rotY, executive = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    // 5-star caster base
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.28), M.metal);
      spoke.position.set(Math.sin(a) * 0.13, 0.065, Math.cos(a) * 0.13);
      spoke.rotation.y = a;
      g.add(spoke);
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 8), M.chairDark);
      caster.rotation.z = Math.PI / 2;
      caster.position.set(Math.sin(a) * 0.25, 0.026, Math.cos(a) * 0.25);
      g.add(caster);
    }
    // Pneumatic lift column
    const lift = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.38, 10), M.chrome);
    lift.position.y = 0.25;
    g.add(lift);
    // Contoured upholstered seat cushion + under-mechanism
    const seatMat = executive ? M.chairDark : M.chair;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.075, 0.47), seatMat);
    seat.position.set(0, 0.465, 0.01);
    seat.castShadow = true;
    seat.receiveShadow = true;
    g.add(seat);
    // Spine & curved ergonomic mesh backrest
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.04), M.metal);
    spine.position.set(0, 0.62, 0.24);
    spine.rotation.x = 0.08;
    g.add(spine);
    const backH = executive ? 0.60 : 0.50;
    const backFrame = new THREE.Mesh(new THREE.BoxGeometry(0.47, backH, 0.045), M.metal);
    backFrame.position.set(0, 0.49 + backH / 2 + 0.06, 0.23);
    backFrame.rotation.x = 0.09;
    backFrame.castShadow = true;
    g.add(backFrame);
    const backMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, backH - 0.06, 0.052), executive ? M.chairDark : M.chairMesh);
    backMesh.position.copy(backFrame.position);
    backMesh.rotation.copy(backFrame.rotation);
    g.add(backMesh);
    // L-shaped armrests
    for (const sx of [-0.26, 0.26]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.20, 0.032), M.metal);
      post.position.set(sx, 0.56, 0.03);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.026, 0.24), M.chairDark);
      pad.position.set(sx, 0.66, 0.02);
      g.add(post, pad);
    }
    group.add(g);
  }

  function barStool(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    // 4 tapered dark-steel legs + footrest ring
    for (const [lx, lz] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.010, 0.72, 8), M.metal);
      leg.position.set(lx * 1.1, 0.35, lz * 1.1);
      leg.rotation.z = -lx * 0.28;
      leg.rotation.x = lz * 0.28;
      g.add(leg);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.010, 8, 20), M.brass);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.24;
    g.add(ring);
    // Contoured teal seat + low curved backrest
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.19, 0.065, 20), M.chair);
    seat.position.y = 0.72;
    seat.castShadow = true;
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.045), M.chair);
    back.position.set(0, 0.84, -0.17);
    back.rotation.x = -0.12;
    g.add(back);
    group.add(g);
  }

  function plushSofa(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    // Tapered solid-oak legs
    for (const [lx, lz] of [[-1.22, -0.34], [1.22, -0.34], [-1.22, 0.34], [1.22, 0.34]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.016, 0.16, 8), M.timberDark);
      leg.position.set(lx, 0.08, lz);
      g.add(leg);
    }
    // Upholstered plinth frame & rounded arms
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.16, 0.90), M.sofa);
    base.position.set(0, 0.22, 0);
    base.castShadow = true;
    g.add(base);
    // 3 individual plush seat cushions
    for (const cx of [-0.78, 0, 0.78]) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.17, 0.76), M.sofa);
      c.position.set(cx, 0.38, 0.06);
      c.castShadow = true;
      c.receiveShadow = true;
      g.add(c);
      // Angled plush back cushion
      const bc = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.42, 0.20), M.sofa);
      bc.position.set(cx, 0.66, -0.28);
      bc.rotation.x = -0.14;
      bc.castShadow = true;
      g.add(bc);
    }
    const backShell = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.56, 0.14), M.sofa);
    backShell.position.set(0, 0.56, -0.40);
    g.add(backShell);
    for (const sx of [-1.24, 1.24]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.44, 0.90), M.sofa);
      arm.position.set(sx, 0.48, 0);
      arm.castShadow = true;
      g.add(arm);
    }
    // Contrasting teal & warm ochre throw pillows
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.11), M.pillowTeal);
    p1.position.set(-0.96, 0.58, -0.08);
    p1.rotation.set(-0.18, 0.38, 0.12);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.32, 0.11), M.pillowOchre);
    p2.position.set(0.95, 0.57, -0.09);
    p2.rotation.set(-0.16, -0.42, -0.10);
    g.add(p1, p2);
    group.add(g);
  }

  function loungeArmchair(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    // Mid-century angled oak legs & timber armrests
    for (const [lx, lz] of [[-0.36, -0.32], [0.36, -0.32], [-0.36, 0.32], [0.36, 0.32]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.26, 8), M.timberDark);
      leg.position.set(lx, 0.13, lz);
      leg.rotation.z = -lx * 0.18;
      g.add(leg);
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.72), M.chair);
    seat.position.set(0, 0.34, 0.02);
    seat.castShadow = true;
    seat.receiveShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.46, 0.16), M.chair);
    back.position.set(0, 0.62, -0.28);
    back.rotation.x = -0.18;
    back.castShadow = true;
    g.add(seat, back);
    for (const sx of [-0.39, 0.39]) {
      const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.045), M.timber);
      armPost.position.set(sx, 0.40, 0.24);
      const armRail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.64), M.timber);
      armRail.position.set(sx, 0.56, -0.02);
      g.add(armPost, armRail);
    }
    group.add(g);
  }

  function indoorPalm(x, z, totalH) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    // Tapered stone planter + soil disc
    const potH = 0.44;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, potH, 16), M.potCream);
    pot.position.y = potH / 2;
    pot.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 20), M.potCream);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = potH;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 14), M.soil);
    soil.position.y = potH - 0.02;
    g.add(pot, rim, soil);

    // 7 arching multi-segment tropical palm fronds
    const frondCount = 7;
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b6335, roughness: 0.75 });
    for (let f = 0; f < frondCount; f++) {
      const a = (f / frondCount) * Math.PI * 2 + 0.3;
      const fh = (totalH - potH) * (0.72 + (f % 3) * 0.14);
      const fg = new THREE.Group();
      fg.position.set(Math.cos(a) * 0.04, potH - 0.02, Math.sin(a) * 0.04);
      fg.rotation.y = a;

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.016, fh * 0.72, 6), stemMat);
      stem.position.set(0, fh * 0.34, fh * 0.10);
      stem.rotation.x = 0.28;
      fg.add(stem);

      // Arching leafy blade pairs along upper stem
      for (let k = 0; k < 4; k++) {
        const t = (k + 1) / 4;
        const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.16 - k * 0.02, 0.42), k % 2 ? M.leafLight : M.leaf);
        blade.position.set(0, fh * (0.42 + t * 0.48), fh * (0.12 + t * 0.32));
        blade.rotation.x = 0.45 + t * 0.55;
        fg.add(blade);
      }
      g.add(fg);
    }
    group.add(g);
  }

  function fiddleLeafPlant(x, z, totalH) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const potH = 0.46;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.19, potH, 16), M.pot);
    pot.position.y = potH / 2;
    pot.castShadow = true;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 14), M.soil);
    soil.position.y = potH - 0.02;
    g.add(pot, soil);

    const trunkH = totalH - potH - 0.22;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, trunkH, 8), M.timberDark);
    trunk.position.y = potH + trunkH / 2;
    g.add(trunk);

    // Layered broad oval leaves radiating up the stem (no jagged blobs!)
    const leafGeo = new THREE.CircleGeometry(0.17, 10);
    leafGeo.scale(0.75, 1.35, 1);
    const leaves = 18;
    for (let i = 0; i < leaves; i++) {
      const t = i / (leaves - 1);
      const a = i * 2.39996; // golden angle phyllotaxis!
      const r = 0.16 + (1 - Math.abs(t - 0.55) * 1.4) * 0.20;
      const ly = potH + trunkH * (0.35 + t * 0.72);
      const leaf = new THREE.Mesh(leafGeo, i % 3 === 0 ? M.leafLight : M.leaf);
      leaf.position.set(Math.cos(a) * r, ly, Math.sin(a) * r);
      leaf.rotation.set(0.65 - t * 0.35, -a + Math.PI / 2, 0.15);
      g.add(leaf);
    }
    group.add(g);
  }

  // =========================================================================
  // 10. INTERIOR TOUR LIGHTING RIG (SWITCHED ON DURING SUITE 7B TOUR)
  // =========================================================================
  const lights = [];
  const lightSpecs = [
    [-19.5, 0.4, 0xfff3de, 11, 14],   // open-plan desks
    [-11.0, -9.6, 0xfff0d4, 11, 12],  // glass boardroom
    [-10.4, -1.2, 0xffebd0, 10, 12],  // entrance & reception
    [-17.2, -10.0, 0xfff2dc, 9, 10],  // kitchenette breakout
    [-17.5, 8.2, 0xffebd0, 11, 14],   // harbour lounge
  ];
  for (const [lx, lz, col, intensity, dist] of lightSpecs) {
    const l = new THREE.PointLight(col, intensity, dist, 1.5);
    l.position.set(lx, H - 0.22, lz);
    l.visible = false;
    group.add(l);
    lights.push(l);
  }
  // Soft warm ambient fill so shadow faces inside the suite never go pitch black
  const tourAmbient = new THREE.HemisphereLight(0xf6f1e8, 0x5c646b, 0.55);
  tourAmbient.visible = false;
  group.add(tourAmbient);
  lights.push(tourAmbient);

  return { group, lights, areaSqm, views: SUITE_7B_VIEWS, outline: suitePoly };
}
