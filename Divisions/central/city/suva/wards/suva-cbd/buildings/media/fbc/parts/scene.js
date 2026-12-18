/*
  The FBC building itself, ported as it is from the user's pasted three.js scene "FBC Headquarters —
  Suva" (Dec 2026): section 2 (its canvas textures and materials), the lot pad from section 4, and
  sections 5 to 9: the multi-bay charcoal massing with coping and roof decks, the five Carnavon Street
  radio studios G1-G5 (timber acoustic walls, ON AIR signs, desks, mixers, screens, VU meters, boom mics
  and the two presenters in each) and ribbon windows U1-U4, the Thurston Street wing with its porch,
  AC units and square windows, the entrance canopy and ramp, the Duranta hedge and mondo grass, the
  corner planter island with its cordylines, plaques, monolith sign and FBC POP pylon, the cane palms,
  the lattice broadcast mast with dish and beacon, and the rooftop Fiji flag.

  Changes, and only these:
    - no emblem on the monolith sign (no logos in the game): its three words sit in the middle
    - no point lights (the game lights the studios, lobby and beacon with glow, night.js)
    - no window-number tags, studio buttons or animation loop (page UI); everything stands still
    - the scene's sky, sun, roads, kerbs, markings, street lamps, road signs, cars and the
      neighbouring buildings are not brought over: the game has its own
  Coordinates are the scene's own (1 unit = 1 m, -x west = Carnavon Street, +z south = Thurston
  Street). model.js scales the group to fill the real lot.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';

/* in Node (the tests) there is no canvas: drawing calls do nothing and textures stay blank */
const HAS_DOM = typeof document !== 'undefined';
const NOOP = new Proxy(function () {}, { get: () => NOOP, apply: () => NOOP, set: () => true });
const document_ = HAS_DOM ? document : { createElement: () => ({ width: 0, height: 0, getContext: () => NOOP }) };
class NoLight extends THREE.Object3D { constructor() { super(); this.intensity = 0; } }

export function buildFbcScene(fbcGroup) {
  const scene = fbcGroup;                     // the scene's loose parts (island, signs) join the building
  const hedgeBreezeGroups = [], islandRosettes = [], palmFronds = [], studioRefs = [], winLabelData = [];

  // Helper: deterministic PRNG so foliage & clutter are reproducible
  let seed = 4219;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  // Helper: convert world (x, z) vertices into a THREE.Shape suitable for rotation.x = -PI/2
  function shapeFromWorldXZ(points) {
    const s = new THREE.Shape();
    points.forEach(([wx, wz], idx) => {
      if (idx === 0) s.moveTo(wx, -wz);
      else s.lineTo(wx, -wz);
    });
    s.closePath();
    return s;
  }

  // ---------------------------------------------------------
  // 2. PROCEDURAL CANVAS TEXTURES (ARCHITECTURAL & SIGNAGE)
  // ---------------------------------------------------------
  function makeCanvas(w, h) {
    const c = document_.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function createStuccoTextures(baseHex = '#1f252c') {
    const size = 512;
    const cc = makeCanvas(size, size);
    const bc = makeCanvas(size, size);
    const cctx = cc.getContext('2d');
    const bctx = bc.getContext('2d');

    cctx.fillStyle = baseHex;
    cctx.fillRect(0, 0, size, size);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 6200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = Math.random() * 2.4 + 0.6;
      const d = Math.floor(Math.random() * 24 - 12);
      cctx.fillStyle = `rgba(${120 + d},${126 + d},${136 + d},0.05)`;
      cctx.beginPath(); cctx.arc(x, y, r, 0, Math.PI * 2); cctx.fill();
      const bv = 128 + Math.floor(Math.random() * 52 - 26);
      bctx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
      bctx.fillRect(x, y, r, r);
    }

    const map = new THREE.CanvasTexture(cc);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(3, 2);

    const bumpMap = new THREE.CanvasTexture(bc);
    bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(3, 2);
    return { map, bumpMap };
  }

  function createRoofDeckTexture() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#9B9890';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4800; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 135 + Math.floor(Math.random() * 44 - 22);
      ctx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.20)`;
      ctx.fillRect(x, y, 4, 6);
    }
    ctx.strokeStyle = 'rgba(72,70,66,0.22)';
    ctx.lineWidth = 2;
    for (let p = 0; p <= size; p += 128) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function createDrivewayConcreteTexture() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#aba8a0';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 85; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 14 + Math.random() * 42;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, 'rgba(222, 220, 214, 0.36)');
      g.addColorStop(1, 'rgba(171, 168, 160, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 3800; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 135 + Math.floor(Math.random() * 65);
      ctx.fillStyle = `rgba(${v},${v},${v - 2},0.16)`;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = 'rgba(65,64,62,0.34)';
    ctx.lineWidth = 2;
    for (let p = 0; p <= size; p += 128) {
      ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }

  function createAsphaltTexture() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#32353a';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 14000; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 38 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      ctx.fillRect(x, y, 1.8, 1.8);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    return tex;
  }

  function createLawnTexture() {
    const size = 256;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4e7d34';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3400; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const g = 98 + Math.floor(Math.random() * 58);
      ctx.fillStyle = `rgba(${Math.floor(g * 0.6)},${g},${Math.floor(g * 0.34)},0.52)`;
      ctx.fillRect(x, y, 2, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    return tex;
  }

  function createAcousticWallTexture() {
    const c = makeCanvas(512, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(0, 0, 512, 256);
    // Warm vertical timber acoustic slats
    for (let x = 0; x < 512; x += 18) {
      ctx.fillStyle = (x % 36 === 0) ? '#84522f' : '#633c20';
      ctx.fillRect(x, 0, 12, 256);
      ctx.fillStyle = '#1e242b';
      ctx.fillRect(x + 12, 0, 6, 256);
    }
    // Upper acoustic foam grid tiles
    ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.fillRect(0, 0, 512, 72);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= 512; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 72); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createVenetianBlindsTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(20, 32, 46, 0.86)';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 10) {
      ctx.fillStyle = 'rgba(205, 213, 224, 0.56)';
      ctx.fillRect(0, y, 256, 4);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.fillRect(0, y + 4, 256, 2);
    }
    ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.fillRect(48, 0, 2, 256);
    ctx.fillRect(206, 0, 2, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createOnAirSignTexture(subLabel = 'STUDIO 1 • LIVE') {
    const c = makeCanvas(512, 168);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#2b0505';
    ctx.fillRect(0, 0, 512, 168);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(14, 14, 484, 102, 14);
    ctx.fill();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 66px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ON AIR', 256, 66);

    ctx.fillStyle = '#fecaca';
    ctx.font = '700 24px Inter, sans-serif';
    ctx.fillText(subLabel, 256, 142);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createMonitorScreenTexture(title = 'LIVE AUDIO') {
    const c = makeCanvas(512, 280);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#09101d';
    ctx.fillRect(0, 0, 512, 280);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 42);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 22px Inter, sans-serif';
    ctx.fillText(title, 18, 28);
    ctx.fillStyle = '#ef4444';
    ctx.font = '700 22px Inter, sans-serif';
    ctx.fillText('● LIVE', 402, 28);

    for (let x = 20; x < 492; x += 8) {
      const h = 18 + Math.sin(x * 0.08) * 32 + Math.cos(x * 0.21) * 18;
      ctx.fillStyle = x > 320 ? '#22c55e' : '#38bdf8';
      ctx.fillRect(x, 128 - Math.abs(h) / 2, 5, Math.abs(h));
    }
    ctx.fillStyle = '#334155';
    ctx.fillRect(20, 198, 220, 16);
    ctx.fillRect(20, 226, 180, 14);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(268, 198, 210, 44);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createMixerDeckTexture() {
    const c = makeCanvas(512, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 12; i++) {
      const x = 20 + i * 39;
      ctx.fillStyle = '#374151';
      ctx.fillRect(x + 12, 70, 4, 150);
      const ky = 90 + ((i * 37) % 100);
      ctx.fillStyle = i % 3 === 0 ? '#ef4444' : '#e5e7eb';
      ctx.fillRect(x + 4, ky, 20, 12);
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath(); ctx.arc(x + 14, 34, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.arc(x + 14, 52, 6, 0, Math.PI * 2); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createMonolithSignTexture() {
    const c = makeCanvas(1024, 420);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1E2329';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
    /* no emblem in the game: the words alone, centred */
    if (false) {
    const cx = 215, cy = 210;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = '#eef2f6';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, 114, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillStyle = '#eef2f6';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(25, -56, 0, -100);
      ctx.quadraticCurveTo(-25, -56, 0, -18);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#1E2329';
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    }
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 70px Inter, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('Fijian', 512, 126);
    ctx.fillText('Broadcasting', 512, 210);
    ctx.fillText('Corporation', 512, 294);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createPylonSignTexture() {
    const c = makeCanvas(512, 790);
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 512, 470);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.55, '#1e3a8a');
    grad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 490);
    const bx = 372, by = 148, br = 94;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18181b';
    const drawPoly = (px, py, rad) => {
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
        const x = px + Math.cos(a) * rad;
        const y = py + Math.sin(a) * rad;
        k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    };
    drawPoly(bx, by, 30);
    for (let k = 0; k < 5; k++) {
      const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
      drawPoly(bx + Math.cos(a) * 76, by + Math.sin(a) * 76, 22);
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 32px Inter, sans-serif';
    ctx.fillText('LOCAL', 34, 150);
    ctx.fillText('FOOTBALL', 34, 190);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.roundRect(76, 404, 360, 62, 31); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px Inter, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('LIVE & EXCLUSIVE', 256, 435);
    const lGrad = ctx.createLinearGradient(0, 490, 0, 790);
    lGrad.addColorStop(0, '#d9f99d');
    lGrad.addColorStop(1, '#a3e635');
    ctx.fillStyle = lGrad;
    ctx.fillRect(0, 490, 512, 300);
    ctx.save();
    ctx.translate(256, 616);
    ctx.transform(1, 0, -0.18, 1, 0, 0);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 132px Inter, sans-serif';
    ctx.fillText('FBC', 0, 0);
    ctx.restore();
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 44px Inter, sans-serif';
    ctx.fillText('POP', 256, 720);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSmallPlaqueTexture(text) {
    const c = makeCanvas(256, 96);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7;
    ctx.strokeRect(5, 5, 246, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 48px Inter, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 50);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createACFrontTexture() {
    const c = makeCanvas(256, 192);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e5e7eb'; ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.arc(96, 96, 66, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = 3;
    [20, 38, 56, 66].forEach(r => { ctx.beginPath(); ctx.arc(96, 96, r, 0, Math.PI * 2); ctx.stroke(); });
    ctx.fillStyle = '#d1d5db'; ctx.fillRect(184, 24, 52, 144);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }

  function createPalmFrondTexture() {
    const c = makeCanvas(128, 512);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 512);
    ctx.strokeStyle = '#3f6212'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(64, 512); ctx.lineTo(64, 16); ctx.stroke();
    for (let y = 38; y < 490; y += 11) {
      const t = (y - 38) / 452;
      const span = Math.sin(t * Math.PI) * 56 + 10;
      ctx.fillStyle = t < 0.45 ? '#4d7c0f' : '#365314';
      ctx.beginPath(); ctx.moveTo(64, y);
      ctx.quadraticCurveTo(64 - span * 0.6, y - 6, 64 - span, y + 10);
      ctx.quadraticCurveTo(64 - span * 0.5, y + 5, 64, y + 6); ctx.fill();
      ctx.beginPath(); ctx.moveTo(64, y);
      ctx.quadraticCurveTo(64 + span * 0.6, y - 6, 64 + span, y + 10);
      ctx.quadraticCurveTo(64 + span * 0.5, y + 5, 64, y + 6); ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }

  function createCheckeredBandTexture() {
    const c = makeCanvas(512, 128);
    const ctx = c.getContext('2d');
    const cw = 512 / 8;
    for (let r = 0; r < 2; r++) {
      for (let col = 0; col < 8; col++) {
        ctx.fillStyle = (r + col) % 2 === 0 ? '#374151' : '#f1f5f9';
        ctx.fillRect(col * cw, r * 64, cw, 64);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(3, 1); return tex;
  }

  function createFlagTexture() {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#60a5fa'; ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, 112, 64);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(112, 64); ctx.moveTo(112, 0); ctx.lineTo(0, 64); ctx.stroke();
    ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(112, 64); ctx.moveTo(112, 0); ctx.lineTo(0, 64); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(46, 0, 20, 64); ctx.fillRect(0, 22, 112, 20);
    ctx.fillStyle = '#dc2626'; ctx.fillRect(51, 0, 10, 64); ctx.fillRect(0, 27, 112, 10);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(172, 40, 34, 42);
    ctx.fillStyle = '#dc2626'; ctx.fillRect(185, 40, 8, 42); ctx.fillRect(172, 57, 34, 8);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
  }

  // ---------------------------------------------------------
  // 2B. PROCEDURAL BOTANICAL TEXTURES (DURANTA, BLOSSOMS, SOIL, ROSETTES)
  // ---------------------------------------------------------
  function createMulchSoilTexture() {
    const size = 256;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#241a12';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const w = 2 + Math.random() * 6;
      const h = 1.5 + Math.random() * 3.5;
      const tones = ['#1a120c', '#2e2015', '#3b291a', '#463120', '#20160f'];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.random() * Math.PI);
      ctx.fillStyle = tones[Math.floor(Math.random() * tones.length)];
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 1);
    return tex;
  }

  function createDurantaSprigTexture() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    ctx.strokeStyle = '#5a4326';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(256, 488);
    ctx.quadraticCurveTo(246, 310, 260, 82);
    ctx.stroke();

    const branches = [
      [252, 390, 128, 305], [252, 375, 386, 295],
      [250, 280, 118, 198], [254, 268, 394, 185],
      [255, 175, 172, 102], [257, 168, 344, 96]
    ];
    ctx.lineWidth = 4.5;
    branches.forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });

    const drawLeaf = (cx, cy, len, wid, angle, hueTone) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(0, 0, 0, -len);
      if (hueTone === 0) {
        grad.addColorStop(0, '#8ba82a');
        grad.addColorStop(0.55, '#bdd33e');
        grad.addColorStop(1, '#d8e862');
      } else if (hueTone === 1) {
        grad.addColorStop(0, '#6a8e23');
        grad.addColorStop(0.6, '#9fc034');
        grad.addColorStop(1, '#c3da4a');
      } else {
        grad.addColorStop(0, '#4f731c');
        grad.addColorStop(0.6, '#7fa628');
        grad.addColorStop(1, '#a5c73a');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(wid * 0.95, -len * 0.28, wid * 0.62, -len * 0.72);
      ctx.quadraticCurveTo(wid * 0.2, -len * 0.95, 0, -len);
      ctx.quadraticCurveTo(-wid * 0.2, -len * 0.95, -wid * 0.62, -len * 0.72);
      ctx.quadraticCurveTo(-wid * 0.95, -len * 0.28, 0, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(244, 250, 180, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(0, -len * 0.88);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(220, 238, 130, 0.28)';
      ctx.lineWidth = 1.4;
      for (let v = 0.26; v <= 0.72; v += 0.22) {
        ctx.beginPath();
        ctx.moveTo(0, -len * v);
        ctx.lineTo(wid * 0.44, -len * (v + 0.14));
        ctx.moveTo(0, -len * v);
        ctx.lineTo(-wid * 0.44, -len * (v + 0.14));
        ctx.stroke();
      }
      ctx.restore();
    };

    const leaves = [
      [250, 420, 96, 46, -1.15, 2], [262, 412, 98, 48, 1.12, 2],
      [244, 356, 108, 52, -0.95, 1], [264, 348, 106, 50, 0.98, 1],
      [152, 315, 86, 42, -1.45, 1], [362, 305, 88, 42, 1.42, 1],
      [248, 286, 114, 54, -0.78, 1], [262, 282, 112, 54, 0.82, 0],
      [136, 212, 88, 44, -1.18, 0], [376, 200, 88, 44, 1.16, 0],
      [252, 214, 106, 50, -0.52, 0], [260, 208, 104, 50, 0.56, 0],
      [192, 130, 82, 38, -0.78, 0], [326, 122, 82, 38, 0.78, 0],
      [258, 126, 94, 44, -0.14, 0], [260, 108, 86, 40, 0.16, 0]
    ];
    leaves.forEach(args => drawLeaf(...args));

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  function createBlossomClusterTexture() {
    const size = 256;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    const florets = [
      [128, 128, 34, '#e9d5ff'], [92, 106, 28, '#f3e8ff'],
      [164, 108, 26, '#ffffff'], [104, 158, 24, '#ddd6fe'],
      [156, 156, 26, '#f5f3ff'], [128, 80, 22, '#fef9c3']
    ];
    florets.forEach(([fx, fy, r, col]) => {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.fillStyle = col;
      for (let p = 0; p < 5; p++) {
        ctx.save();
        ctx.rotate((p * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.52, r * 0.36, r * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createStripedBladeTexture() {
    const c = makeCanvas(128, 512);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 512);
    ctx.beginPath();
    ctx.moveTo(64, 6);
    ctx.quadraticCurveTo(106, 180, 92, 512);
    ctx.lineTo(36, 512);
    ctx.quadraticCurveTo(22, 180, 64, 6);
    ctx.closePath();
    ctx.clip();

    const grad = ctx.createLinearGradient(0, 512, 0, 0);
    grad.addColorStop(0, '#1e3a1c');
    grad.addColorStop(0.55, '#2f5e27');
    grad.addColorStop(1, '#588c38');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 512);

    ctx.fillStyle = 'rgba(182, 214, 118, 0.38)';
    ctx.fillRect(42, 0, 7, 512);
    ctx.fillRect(79, 0, 7, 512);
    ctx.fillStyle = 'rgba(220, 238, 165, 0.22)';
    ctx.fillRect(61, 0, 6, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Shared PBR Materials
  const stucco = createStuccoTextures('#1f252c');
  const wallMat = new THREE.MeshStandardMaterial({ map: stucco.map, bumpMap: stucco.bumpMap, bumpScale: 0.032, roughness: 0.85, metalness: 0.04 });
  const wallDarkMat = new THREE.MeshStandardMaterial({ color: '#181c21', bumpMap: stucco.bumpMap, bumpScale: 0.025, roughness: 0.88, metalness: 0.04 });
  const roofDeckMat = new THREE.MeshStandardMaterial({ map: createRoofDeckTexture(), roughness: 0.92, metalness: 0.02 });
  const copingMat = new THREE.MeshStandardMaterial({ color: '#cfd5dc', roughness: 0.65, metalness: 0.08 });
  const aluMat = new THREE.MeshStandardMaterial({ color: '#d4d9df', roughness: 0.32, metalness: 0.72 });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#c4cad2', roughness: 0.42, metalness: 0.7 });
  const glassTintedMat = new THREE.MeshPhysicalMaterial({ color: '#1b2c3d', roughness: 0.14, metalness: 0.25, reflectivity: 0.9, clearcoat: 0.85 });
  const glassBlindsMat = new THREE.MeshStandardMaterial({ map: createVenetianBlindsTexture(), roughness: 0.25, metalness: 0.2 });
  const clearStudioGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#dceeff',
    transparent: true,
    opacity: 0.14,
    roughness: 0.06,
    metalness: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const drivewayMat = new THREE.MeshStandardMaterial({ map: createDrivewayConcreteTexture(), roughness: 0.88 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#b9b6af', roughness: 0.9 });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: createAsphaltTexture(), roughness: 0.92 });
  const lawnMat = new THREE.MeshStandardMaterial({ map: createLawnTexture(), roughness: 0.96 });
  const acFrontMat = new THREE.MeshStandardMaterial({ map: createACFrontTexture(), roughness: 0.5 });
  const acBodyMat = new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.5 });
  const monolithFrontMat = new THREE.MeshStandardMaterial({ map: createMonolithSignTexture(), roughness: 0.76 });
  const acousticWallMat = new THREE.MeshStandardMaterial({ map: createAcousticWallTexture(), roughness: 0.82 });
  const mixerDeckMat = new THREE.MeshStandardMaterial({ map: createMixerDeckTexture(), roughness: 0.4, metalness: 0.3 });

  // Botanical Materials
  const soilMat = new THREE.MeshStandardMaterial({ map: createMulchSoilTexture(), roughness: 0.96, metalness: 0.0 });
  const barkWoodMat = new THREE.MeshStandardMaterial({ color: '#3b281a', roughness: 0.9, metalness: 0.0 });
  const coreOliveMat = new THREE.MeshStandardMaterial({ color: '#213814', roughness: 0.92, metalness: 0.0 });

  const durantaTex = createDurantaSprigTexture();
  const durantaLeafMat = new THREE.MeshStandardMaterial({
    map: durantaTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.62,
    metalness: 0.02
  });
  const durantaDepthMat = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: durantaTex,
    alphaTest: 0.42
  });

  const blossomTex = createBlossomClusterTexture();
  const blossomMat = new THREE.MeshStandardMaterial({
    map: blossomTex,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.55,
    metalness: 0.0
  });

  const mondoGrassMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.5,
    metalness: 0.03,
    side: THREE.DoubleSide
  });

  const rosetteBladeMat = new THREE.MeshStandardMaterial({
    map: createStripedBladeTexture(),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.5,
    metalness: 0.04
  });

  const palmFrondMat = new THREE.MeshStandardMaterial({
    map: createPalmFrondTexture(),
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.6
  });

  // FBC lot concrete pad (from section 4; the scene's roads, kerbs, markings and labels stay out)
  // FBC lot concrete pad / forecourt / sidewalks / SE parking courtyard
  const lotPadShape = shapeFromWorldXZ([
    [-15.9, -22.5],
    [19.2, -22.5],
    [19.2, 6.2],
    [15.8, 12.2],
    [11.2, 15.8],
    [-11.2, 15.8],
    [-14.6, 13.4],
    [-15.9, 9.6]
  ]);
  const lotPad = new THREE.Mesh(new THREE.ExtrudeGeometry(lotPadShape, { depth: 0.14, bevelEnabled: false }), drivewayMat);
  lotPad.rotation.x = -Math.PI / 2;
  lotPad.position.y = -0.02;
  lotPad.receiveShadow = true;
  scene.add(lotPad);
  // ---------------------------------------------------------
  // 5. FBC BUILDING — SATELLITE-CORRECTED MULTI-BAY MASSING
  // ---------------------------------------------------------
  // Helper to build a flat-roofed charcoal wing with recessed pale roof deck & coping band
  function addBuildingWing(x1, x2, z1, z2, height, hasRoofCoping = true) {
    const w = x2 - x1;
    const d = z2 - z1;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, height, d), wallMat);
    body.position.set(cx, height / 2, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    fbcGroup.add(body);

    const deck = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.55, d - 0.55), roofDeckMat);
    deck.rotation.x = -Math.PI / 2;
    deck.position.set(cx, height + 0.015, cz);
    deck.receiveShadow = true;
    fbcGroup.add(deck);

    if (hasRoofCoping) {
      const rimT = 0.28;
      const rimH = 0.26;
      const north = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, rimH, rimT), copingMat);
      north.position.set(cx, height + rimH / 2, z1 + rimT / 2 - 0.05);
      const south = north.clone(); south.position.z = z2 - rimT / 2 + 0.05;
      const west = new THREE.Mesh(new THREE.BoxGeometry(rimT, rimH, d + 0.14), copingMat);
      west.position.set(x1 + rimT / 2 - 0.05, height + rimH / 2, cz);
      const east = west.clone(); east.position.x = x2 - rimT / 2 + 0.05;
      [north, south, west, east].forEach(r => { r.castShadow = true; r.receiveShadow = true; fbcGroup.add(r); });
    }
  }

  // North-Center main connecting block & East Wing (leaving West Wing front open for true studio rooms)
  addBuildingWing(-7.8, 10.6, -20.5, -4.5, 7.1, true); // Main rear block behind studios
  addBuildingWing(-7.8, -3.5, -4.5, 1.5, 7.1, true);   // Inner-west core behind studio rooms
  addBuildingWing(3.5, 11.4, -19.5, 1.5, 7.1, true);   // East Wing
  addBuildingWing(-3.2, 4.2, 1.0, 9.8, 7.0, true);     // Projecting South-Central Wing (Thurston St stem)
  addBuildingWing(-6.2, 4.6, -16.5, -1.6, 8.05, true); // Raised Center Penthouse / Roof Core

  // West Wing Roof Slab & Ceiling (covers real hollowed studio bays from x:-12.5 to -7.8, z:-20.5 to 1.5)
  const westRoof = new THREE.Mesh(new THREE.BoxGeometry(4.78, 0.35, 22.06), wallMat);
  westRoof.position.set(-10.11, 6.95, -9.5);
  westRoof.castShadow = true; westRoof.receiveShadow = true;
  fbcGroup.add(westRoof);

  const westDeck = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 21.5), roofDeckMat);
  westDeck.rotation.x = -Math.PI / 2;
  westDeck.position.set(-10.1, 7.14, -9.5);
  westDeck.receiveShadow = true;
  fbcGroup.add(westDeck);

  // West Wing Roof Pale Coping Parapet Trim
  [
    { w: 4.86, d: 0.28, x: -10.12, z: -20.46 },
    { w: 4.86, d: 0.28, x: -10.12, z: 1.46 },
    { w: 0.28, d: 22.12, x: -12.42, z: -9.5 }
  ].forEach(r => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.26, r.d), copingMat);
    m.position.set(r.x, 7.25, r.z);
    m.castShadow = true;
    fbcGroup.add(m);
  });

  // North solid end wall of West Wing studios
  const westNorthWall = new THREE.Mesh(new THREE.BoxGeometry(4.8, 7.1, 0.42), wallMat);
  westNorthWall.position.set(-10.1, 3.55, -20.29);
  westNorthWall.castShadow = true; westNorthWall.receiveShadow = true;
  fbcGroup.add(westNorthWall);

  // Continuous mid-floor concrete overhang drip ledge & upper sun-hood on West Wing
  const midLedgeW = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 22.4), copingMat);
  midLedgeW.position.set(-12.71, 3.55, -9.5);
  midLedgeW.castShadow = true; midLedgeW.receiveShadow = true;
  fbcGroup.add(midLedgeW);

  const midLedgeS = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.22, 0.46), copingMat);
  midLedgeS.position.set(-10.35, 3.55, 1.71);
  midLedgeS.castShadow = true; midLedgeS.receiveShadow = true;
  fbcGroup.add(midLedgeS);

  const upperHoodW = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 22.4), copingMat);
  upperHoodW.position.set(-12.76, 6.08, -9.5);
  upperHoodW.castShadow = true; upperHoodW.receiveShadow = true;
  fbcGroup.add(upperHoodW);

  const upperHoodS = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.2, 0.56), copingMat);
  upperHoodS.position.set(-10.35, 6.08, 1.76);
  upperHoodS.castShadow = true; upperHoodS.receiveShadow = true;
  fbcGroup.add(upperHoodS);

  // ---------------------------------------------------------
  // 6. RECESSED CARNARVON ST WINDOW OPENINGS (G1–G5 & U1–U4)
  //    AND LIVE ANIMATED RADIO BROADCAST STUDIOS
  // ---------------------------------------------------------
  // Helper to build aluminum window frame with vertical mullions
  function buildWindowFrame(w, h, mullions, x, y, z, rotY = 0, glassMat = glassTintedMat) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;

    const thick = 0.08;
    const depth = 0.16;
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, thick, depth), aluMat);
    top.position.y = h / 2 - thick / 2;
    const bot = top.clone(); bot.position.y = -h / 2 + thick / 2;
    const left = new THREE.Mesh(new THREE.BoxGeometry(thick, h, depth), aluMat);
    left.position.x = -w / 2 + thick / 2;
    const right = left.clone(); right.position.x = w / 2 - thick / 2;
    grp.add(top, bot, left, right);

    for (let m = 1; m <= mullions; m++) {
      const mx = -w / 2 + (m / (mullions + 1)) * w;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, h - thick * 2, depth * 0.85), aluMat);
      bar.position.x = mx;
      grp.add(bar);
    }

    const glass = new THREE.Mesh(new THREE.PlaneGeometry(w - thick * 2, h - thick * 2), glassMat);
    glass.position.z = 0.02;
    grp.add(glass);

    fbcGroup.add(grp);
    return { grp, glass };
  }

  // West Wing solid horizontal wall spandrels (outer wall x = -12.5..-12.08 -> center -12.29)
  const wallX = -12.29;
  const wallT = 0.42;

  const lowerSpandrel = new THREE.Mesh(new THREE.BoxGeometry(wallT, 1.02, 22.0), wallMat);
  lowerSpandrel.position.set(wallX, 0.51, -9.5);
  lowerSpandrel.castShadow = true; lowerSpandrel.receiveShadow = true;
  fbcGroup.add(lowerSpandrel);

  const midSpandrel = new THREE.Mesh(new THREE.BoxGeometry(wallT, 1.54, 22.0), wallMat);
  midSpandrel.position.set(wallX, 3.75, -9.5);
  midSpandrel.castShadow = true; midSpandrel.receiveShadow = true;
  fbcGroup.add(midSpandrel);

  const upperSpandrel = new THREE.Mesh(new THREE.BoxGeometry(wallT, 1.18, 22.0), wallMat);
  upperSpandrel.position.set(wallX, 6.51, -9.5);
  upperSpandrel.castShadow = true; upperSpandrel.receiveShadow = true;
  fbcGroup.add(upperSpandrel);

  // Exact ground-floor Carnarvon St window bays (5 bays: G1 south corner -> G5 north)
  const groundBays = [
    { id: 'G1', zMin: -2.4, zMax: 1.0, title: 'BULA FM • STUDIO 1', mullions: 0, hostShirt: ['#0284c7', '#f97316'] },
    { id: 'G2', zMin: -7.1, zMax: -4.1, title: 'RADIO FIJI 1 • LIVE', mullions: 1, hostShirt: ['#16a34a', '#e11d48'] },
    { id: 'G3', zMin: -11.3, zMax: -8.3, title: 'MIRCHI FM • STUDIO 3', mullions: 1, hostShirt: ['#9333ea', '#f59e0b'] },
    { id: 'G4', zMin: -15.3, zMax: -12.5, title: '2DAY FM • STUDIO 4', mullions: 1, hostShirt: ['#0ea5e9', '#10b981'] },
    { id: 'G5', zMin: -19.5, zMax: -16.6, title: 'FBC NEWS • BOOTH 5', mullions: 1, hostShirt: ['#dc2626', '#334155'] }
  ];

  // Vertical ground-floor piers between G1..G5 openings
  const gPiers = [
    [1.0, 1.5], [-4.1, -2.4], [-8.3, -7.1], [-12.5, -11.3], [-16.6, -15.3], [-20.5, -19.5]
  ];
  gPiers.forEach(([z1, z2]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(wallT, 1.96, z2 - z1), wallMat);
    p.position.set(wallX, 2.0, (z1 + z2) / 2);
    p.castShadow = true; p.receiveShadow = true;
    fbcGroup.add(p);
  });

  // Exact upper-floor Carnarvon St window bays (4 ribbon windows: U1 south -> U4 north)
  const upperBays = [
    { id: 'U1', zMin: -3.2, zMax: 1.0, mullions: 2 },
    { id: 'U2', zMin: -9.0, zMax: -5.0, mullions: 2 },
    { id: 'U3', zMin: -14.2, zMax: -10.3, mullions: 2 },
    { id: 'U4', zMin: -19.2, zMax: -15.4, mullions: 2 }
  ];

  const uPiers = [
    [1.0, 1.5], [-5.0, -3.2], [-10.3, -9.0], [-15.4, -14.2], [-20.5, -19.2]
  ];
  uPiers.forEach(([z1, z2]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(wallT, 1.4, z2 - z1), wallMat);
    p.position.set(wallX, 5.22, (z1 + z2) / 2);
    p.castShadow = true; p.receiveShadow = true;
    fbcGroup.add(p);
  });

  // Create upper ribbon window glazing with venetian blinds
  function registerWinLabel() {}   // the scene's G1-G5 / U1-U4 tags are page UI

  upperBays.forEach(bay => {
    const w = bay.zMax - bay.zMin;
    const cz = (bay.zMin + bay.zMax) / 2;
    buildWindowFrame(w, 1.4, bay.mullions, -12.36, 5.22, cz, -Math.PI / 2, glassBlindsMat);
    registerWinLabel(bay.id, -12.78, 5.22, cz, false);
  });

  // Upper floor solid dark backing behind U1-U4 & South return window U1 wrap
  const upperBacking = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 22.0), wallDarkMat);
  upperBacking.position.set(-11.8, 5.2, -9.5);
  fbcGroup.add(upperBacking);

  // South Return wall of West Wing (z = 1.29, x: -12.5 to -7.8) with wrap-around openings matching G1 & U1!
  const sWallZ = 1.29;
  const sLow = new THREE.Mesh(new THREE.BoxGeometry(4.7, 1.02, 0.42), wallMat);
  sLow.position.set(-10.15, 0.51, sWallZ); fbcGroup.add(sLow);
  const sMid = new THREE.Mesh(new THREE.BoxGeometry(4.7, 1.54, 0.42), wallMat);
  sMid.position.set(-10.15, 3.75, sWallZ); fbcGroup.add(sMid);
  const sTop = new THREE.Mesh(new THREE.BoxGeometry(4.7, 1.18, 0.42), wallMat);
  sTop.position.set(-10.15, 6.51, sWallZ); fbcGroup.add(sTop);
  const sEastPierG = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.96, 0.42), wallMat);
  sEastPierG.position.set(-8.25, 2.0, sWallZ); fbcGroup.add(sEastPierG);
  const sEastPierU = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.4, 0.42), wallMat);
  sEastPierU.position.set(-8.25, 5.22, sWallZ); fbcGroup.add(sEastPierU);

  // Corner wrap glass on south return wall
  const southG1Frame = buildWindowFrame(3.3, 1.96, 0, -10.35, 2.0, 1.36, 0, clearStudioGlassMat);
  buildWindowFrame(3.3, 1.4, 1, -10.35, 5.22, 1.36, 0, glassBlindsMat);

  // Helper: construct an articulated talking radio broadcaster figure with headset
  function buildBroadcaster(shirtColor, skinColor, hairColor, facingYaw, phaseOffset) {
    const person = new THREE.Group();
    person.rotation.y = facingYaw;

    const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 });
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
    const headsetMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.35, metalness: 0.5 });

    // Swivel chair back visible behind torso
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.08), headsetMat);
    chair.position.set(0, 0.36, -0.22);
    person.add(chair);

    // Torso & shoulders
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.24), shirtMat);
    torso.position.set(0, 0.32, 0);
    torso.castShadow = true;
    person.add(torso);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 8), skinMat);
    neck.position.set(0, 0.62, 0);
    person.add(neck);

    // Head group (nods & turns while talking!)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.78, 0.01);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), skinMat);
    head.scale.set(0.92, 1.06, 0.98);
    headGroup.add(head);

    // Hair cap
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.152, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.y = 0.025;
    hair.rotation.x = -0.18;
    headGroup.add(hair);

    // Broadcast headphones + earcups + boom mic
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.016, 6, 16, Math.PI), headsetMat);
    band.position.y = 0.03;
    headGroup.add(band);
    const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.036, 10), headsetMat);
    cupL.rotation.z = Math.PI / 2; cupL.position.set(-0.148, 0.0, 0.0);
    const cupR = cupL.clone(); cupR.position.x = 0.148;
    headGroup.add(cupL, cupR);

    const micWire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6), headsetMat);
    micWire.rotation.z = Math.PI / 2.2; micWire.rotation.y = -0.5;
    micWire.position.set(-0.08, -0.055, 0.11);
    headGroup.add(micWire);

    // Subtle glowing talking mouth indicator
    const eyesMat = new THREE.MeshBasicMaterial({ color: '#111827' });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), eyesMat);
    eyeL.position.set(-0.045, 0.015, 0.13);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.045;
    headGroup.add(eyeL, eyeR);

    person.add(headGroup);

    // Articulated gesturing arm
    const armL = new THREE.Group();
    armL.position.set(-0.26, 0.5, 0);
    const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.28, 8), shirtMat);
    sleeveL.position.set(0, -0.1, 0.1);
    sleeveL.rotation.x = Math.PI * 0.36;
    const handL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
    handL.position.set(0.04, -0.14, 0.26);
    armL.add(sleeveL, handL);
    person.add(armL);

    const armR = new THREE.Group();
    armR.position.set(0.26, 0.5, 0);
    const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.28, 8), shirtMat);
    sleeveR.position.set(0, -0.1, 0.1);
    sleeveR.rotation.x = Math.PI * 0.36;
    const handR = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
    handR.position.set(-0.04, -0.14, 0.26);
    armR.add(sleeveR, handR);
    person.add(armR);

    person.userData = { headGroup, armL, armR, phase: phaseOffset, baseYaw: facingYaw };
    return person;
  }

  // Build all 5 recessed ground-floor radio broadcast studios (G1–G5)
  const skins = ['#8d5524', '#c68642', '#a56b38', '#6b4423', '#d4a373'];
  const hairs = ['#111827', '#1f1612', '#261a14'];

  groundBays.forEach((bay, idx) => {
    const w = bay.zMax - bay.zMin;
    const cz = (bay.zMin + bay.zMax) / 2;

    const winResult = buildWindowFrame(w, 1.96, bay.mullions, -12.36, 2.0, cz, -Math.PI / 2, clearStudioGlassMat);
    registerWinLabel(bay.id, -12.78, 2.0, cz, true);

    // Room shell inside building behind opening (x: -12.08 inward to -7.8)
    const room = new THREE.Group();
    fbcGroup.add(room);

    // Raised broadcast floor platform so presenters, mics & consoles read vividly over the hedge!
    const floor = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.44, w + 0.6), new THREE.MeshStandardMaterial({ color: '#1e242b', roughness: 0.85 }));
    floor.position.set(-9.95, 0.22, cz);
    floor.receiveShadow = true;
    room.add(floor);

    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(4.35, w + 0.6), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 }));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(-9.95, 3.24, cz);
    room.add(ceiling);

    // Acoustic timber-slat back wall
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.55, 2.9), acousticWallMat);
    backWall.rotation.y = -Math.PI / 2;
    backWall.position.set(-7.9, 1.85, cz);
    room.add(backWall);

    // Side partition walls separating booths
    const sideMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.88 });
    const pN = new THREE.Mesh(new THREE.PlaneGeometry(4.25, 2.9), sideMat);
    pN.position.set(-9.95, 1.85, bay.zMin - 0.15);
    const pS = pN.clone(); pS.rotation.y = Math.PI; pS.position.z = bay.zMax + 0.15;
    room.add(pN);
    if (idx !== 0) room.add(pS); // Keep south wrap window open for G1 corner booth!

    // Glowing red ON AIR sign mounted high on the acoustic back wall
    const onAirMat = new THREE.MeshStandardMaterial({
      map: createOnAirSignTexture(bay.title),
      emissive: new THREE.Color('#ef4444'),
      emissiveMap: createOnAirSignTexture(bay.title),
      emissiveIntensity: 0.95,
      roughness: 0.25
    });
    const onAirSign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 1.38), [
      onAirMat, onAirMat, new THREE.MeshStandardMaterial({ color: '#111827' }),
      new THREE.MeshStandardMaterial({ color: '#111827' }), new THREE.MeshStandardMaterial({ color: '#111827' }),
      new THREE.MeshStandardMaterial({ color: '#111827' })
    ]);
    onAirSign.position.set(-8.02, 2.48, cz);
    room.add(onAirSign);

    // Curved/straight studio broadcast desk & mixing console
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 2.2), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }));
    desk.position.set(-10.15, 1.24, cz);
    const deskBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.8, 1.9), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 }));
    deskBase.position.set(-10.15, 0.82, cz);
    room.add(desk, deskBase);

    // Angled mixing console board on top of desk
    const mixer = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.09, 0.85), mixerDeckMat);
    mixer.position.set(-10.22, 1.31, cz);
    mixer.rotation.z = -0.18;
    room.add(mixer);

    // Glowing waveform monitor screens
    const monMat = new THREE.MeshBasicMaterial({ map: createMonitorScreenTexture(bay.id === 'G1' ? 'BULA FM' : 'LIVE MIX') });
    const mon1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.62), monMat);
    mon1.position.set(-10.55, 1.56, cz - 0.55);
    mon1.rotation.y = 0.28;
    const mon2 = mon1.clone();
    mon2.position.set(-10.55, 1.56, cz + 0.55);
    mon2.rotation.y = -0.28;
    room.add(mon1, mon2);

    // Animated LED VU meter rack bars on desk back & acoustic wall
    const vuBars = [];
    for (let b = 0; b < 6; b++) {
      const col = b < 3 ? '#22c55e' : (b < 5 ? '#eab308' : '#ef4444');
      const barMat = new THREE.MeshBasicMaterial({ color: col });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.09), barMat);
      bar.position.set(-8.04, 1.88, cz - 0.45 + b * 0.18);
      room.add(bar);
      vuBars.push({ mesh: bar, phase: idx * 1.1 + b * 0.65 });
    }

    // Scissor boom microphone arms & black pop-filter condenser mics
    [-0.52, 0.52].forEach(zOff => {
      const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.46, 6), steelMat);
      armBase.position.set(-10.22, 1.48, cz + zOff * 1.35);
      armBase.rotation.x = zOff > 0 ? -0.55 : 0.55;
      const micHead = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.14, 10), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 }));
      micHead.rotation.z = Math.PI / 2;
      micHead.position.set(-9.98, 1.66, cz + zOff * 0.92);
      const popFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 12), new THREE.MeshStandardMaterial({ color: '#09090b', roughness: 0.95 }));
      popFilter.rotation.z = Math.PI / 2;
      popFilter.position.set(-9.9, 1.66, cz + zOff * 0.92);
      room.add(armBase, micHead, popFilter);
    });

    // Two animated talking broadcasters seated facing West/slightly toward each other so viewers see them right through the glass!
    const hostA = buildBroadcaster(bay.hostShirt[0], skins[idx % skins.length], hairs[idx % hairs.length], -Math.PI * 0.36, idx * 1.3);
    hostA.position.set(-9.25, 1.05, cz - 0.55);
    const hostB = buildBroadcaster(bay.hostShirt[1], skins[(idx + 2) % skins.length], hairs[(idx + 1) % hairs.length], -Math.PI * 0.64, idx * 1.7 + 1.5);
    hostB.position.set(-9.25, 1.05, cz + 0.55);
    room.add(hostA, hostB);

    // Warm studio interior fill light (visible right from the sidewalk in Midday, dramatic at Night!)
    const interiorLight = new NoLight('#ffe8c4', 8.5, 9.5, 1.5);
    interiorLight.position.set(-9.8, 2.75, cz);
    room.add(interiorLight);

    // Opaque dark blind panel toggled on when a studio bay is switched OFF
    const blindMesh = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.14, 1.84), glassBlindsMat);
    blindMesh.rotation.y = -Math.PI / 2;
    blindMesh.position.set(-12.32, 2.0, cz);
    fbcGroup.add(blindMesh);

    studioRefs.push({
      bayIndex: idx,
      room,
      interiorLight,
      glassMesh: winResult.glass,
      southExtraGlass: idx === 0 ? southG1Frame.glass : null,
      blindMesh,
      vuBars,
      onAirMat,
      hosts: [hostA, hostB]
    });
  });

  // ---------------------------------------------------------
  // 7. EAST WING, SOUTH-CENTRAL WING, PORCH, CANOPY & RAMP
  // ---------------------------------------------------------
  // Projecting South-Central Wing upper windows + sun-hood + split AC units (seen in image_88fe01.jpg!)
  const scHood = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.24, 0.72), copingMat);
  scHood.position.set(0.5, 6.08, 10.16);
  scHood.castShadow = true;
  fbcGroup.add(scHood);

  // Lower porch overhang canopy on South-Central wing
  const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.28, 3.2), copingMat);
  porchRoof.position.set(0.5, 3.55, 11.4);
  porchRoof.castShadow = true; porchRoof.receiveShadow = true;
  fbcGroup.add(porchRoof);

  // Porch support columns
  [-3.1, 0.5, 4.1].forEach(px => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.55, 0.32), wallDarkMat);
    col.position.set(px, 1.775, 12.75);
    col.castShadow = true;
    fbcGroup.add(col);
  });

  // Shaded dark infill panels inside porch
  const porchPanel = new THREE.Mesh(new THREE.BoxGeometry(7.0, 2.2, 0.14), wallDarkMat);
  porchPanel.position.set(0.5, 1.1, 10.02);
  fbcGroup.add(porchPanel);

  // 4 square upper silver-framed windows on South-Central wing facing Thurston St
  for (let i = 0; i < 4; i++) {
    buildWindowFrame(1.32, 1.38, 0, -2.0 + i * 1.65, 4.92, 9.86, 0, glassBlindsMat);
  }

  // Two white split-AC outdoor condenser units perched atop sun-hood slab
  function addACUnit(x, y, z, rotY = 0) {
    const grp = new THREE.Group();
    grp.position.set(x, y, z);
    grp.rotation.y = rotY;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.62, 0.38), [
      acBodyMat, acBodyMat, acBodyMat, acBodyMat, acFrontMat, acBodyMat
    ]);
    body.castShadow = true;
    grp.add(body);
    fbcGroup.add(grp);
  }
  addACUnit(-1.85, 6.51, 10.22, 0);
  addACUnit(1.95, 6.51, 10.22, 0);
  addACUnit(5.6, 4.02, 1.85, 0);

  // East Wing upper ribbon windows & lower shaded colonnade
  for (let i = 0; i < 3; i++) {
    buildWindowFrame(1.9, 1.35, 1, 5.2 + i * 2.25, 4.95, 1.56, 0, glassTintedMat);
  }
  const eastCanopy = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.25, 2.2), copingMat);
  eastCanopy.position.set(7.5, 3.45, 2.55);
  eastCanopy.castShadow = true;
  fbcGroup.add(eastCanopy);

  // Inner-corner main entrance lobby canopy (silver trim) & glass double doors
  const entryCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.28, 3.4), copingMat);
  entryCanopy.position.set(-5.6, 3.45, 3.05);
  entryCanopy.castShadow = true; entryCanopy.receiveShadow = true;
  fbcGroup.add(entryCanopy);

  const entrySoffit = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 3.1), new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.8 }));
  entrySoffit.rotation.x = Math.PI / 2;
  entrySoffit.position.set(-5.6, 3.3, 3.05);
  fbcGroup.add(entrySoffit);

  const entryCol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 3.4, 12), wallDarkMat);
  entryCol.position.set(-7.6, 1.7, 4.4);
  fbcGroup.add(entryCol);
  const entryCol2 = entryCol.clone(); entryCol2.position.set(-3.55, 1.7, 4.4); fbcGroup.add(entryCol2);

  // Glazed double entrance doors with bright warm lobby glow
  buildWindowFrame(2.6, 2.6, 1, -5.6, 1.35, 1.56, 0, new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', opacity: 0.52, transparent: true, roughness: 0.12 }));
  const lobbyGlow = new NoLight('#fff1d6', 2.6, 7.0);
  lobbyGlow.position.set(-5.6, 2.8, 2.7);
  fbcGroup.add(lobbyGlow);

  // Wheelchair accessible concrete ramp & silver tubular handrails along West Wing south wall
  const rampGeo = new THREE.BoxGeometry(4.4, 0.42, 1.35);
  const rampMesh = new THREE.Mesh(rampGeo, new THREE.MeshStandardMaterial({ color: '#272c33', roughness: 0.9 }));
  rampMesh.position.set(-8.6, 0.21, 2.45);
  rampMesh.rotation.z = 0.08;
  rampMesh.receiveShadow = true; rampMesh.castShadow = true;
  fbcGroup.add(rampMesh);

  const rampLowWall = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.62, 0.24), wallDarkMat);
  rampLowWall.position.set(-8.6, 0.31, 3.16);
  rampLowWall.castShadow = true;
  fbcGroup.add(rampLowWall);

  // Tubular handrail along ramp
  const railTop = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 4.5, 8), steelMat);
  railTop.rotation.z = Math.PI / 2 + 0.08;
  railTop.position.set(-8.6, 1.05, 3.16);
  fbcGroup.add(railTop);
  for (let r = 0; r < 5; r++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.58, 8), steelMat);
    post.position.set(-10.6 + r * 1.0, 0.72 + r * 0.08, 3.16);
    fbcGroup.add(post);
  }

  // ---------------------------------------------------------
  // 8. LUSH ORGANIC CARNARVON ST DURANTA HEDGE & MONDO GRASS
  //    (Soil mulch, woody branching stems, bumpy interior cores,
  //     ~3,280 instanced alpha-cutout Duranta leaf-sprig cards,
  //     delicate blossom florets & arching mondo grass tufts)
  // ---------------------------------------------------------
  const westPlanter = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.52, 22.0), wallDarkMat);
  westPlanter.position.set(-13.1, 0.26, -9.5);
  westPlanter.castShadow = true; westPlanter.receiveShadow = true;
  fbcGroup.add(westPlanter);

  // Dark potting soil / bark mulch top surface
  const planterSoil = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 21.82), soilMat);
  planterSoil.rotation.x = -Math.PI / 2;
  planterSoil.position.set(-13.1, 0.53, -9.5);
  planterSoil.receiveShadow = true;
  fbcGroup.add(planterSoil);

  // Helper: softly curved leaf-sprig card geometry
  function createCurvedSprigGeo(w = 0.34, h = 0.34) {
    const g = new THREE.PlaneGeometry(w, h, 2, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i);
      p.setZ(i, -0.055 * (px * px * 6 + py * py * 4));
    }
    g.computeVertexNormals();
    return g;
  }

  // Helper: organic bumpy shadowed interior core (zero boxy edges)
  function createOrganicCoreGeo(r = 0.34, freq = 2.4) {
    const g = new THREE.IcosahedronGeometry(r, 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const n = 1.0 + 0.16 * Math.sin(x * freq + 1.2) * Math.cos(y * freq * 1.3) + 0.12 * Math.sin(z * freq * 1.6);
      p.setXYZ(i, x * n * 1.05, y * n * 0.62, z * n * 1.28);
    }
    g.computeVertexNormals();
    return g;
  }

  // Helper: gracefully arched tapered blade geometry
  function createGrassBladeGeo(len = 0.42, wid = 0.036, arch = 0.24) {
    const g = new THREE.PlaneGeometry(wid, len, 1, 5);
    g.translate(0, len / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const py = p.getY(i);
      const t = py / len;
      p.setX(i, p.getX(i) * (1.0 - t * 0.88));
      p.setZ(i, arch * t * t);
      p.setY(i, py * (1.0 - 0.22 * t * t));
    }
    g.computeVertexNormals();
    return g;
  }

  const hedgeSprigTransforms = [];
  const hedgeSprigColors = [];
  const blossomTransforms = [];
  const grassTransforms = [];
  const grassColors = [];

  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  const bushCoreGeo = createOrganicCoreGeo(0.32, 3.2);
  const stemGeo = new THREE.CylinderGeometry(0.012, 0.022, 0.28, 5);
  const numBushes = 16;

  for (let i = 0; i < numBushes; i++) {
    const bz = -19.8 + (i / (numBushes - 1)) * 20.6;
    const bx = -13.08 + (rand() - 0.5) * 0.08;
    // Undulating crown strictly calibrated to sit cleanly at/below window sill (~0.92–1.02m)
    const waveH = 0.86 + 0.08 * Math.sin(i * 0.85) + (rand() - 0.5) * 0.05;

    for (let s = 0; s < 3; s++) {
      const stem = new THREE.Mesh(stemGeo, barkWoodMat);
      stem.position.set(bx + (rand() - 0.5) * 0.24, 0.64, bz + (rand() - 0.5) * 0.42);
      stem.rotation.set((rand() - 0.5) * 0.45, rand() * Math.PI, (rand() - 0.5) * 0.45);
      fbcGroup.add(stem);
    }

    const core = new THREE.Mesh(bushCoreGeo, coreOliveMat);
    core.position.set(bx, 0.72 + (waveH - 0.86) * 0.35, bz);
    core.scale.set(0.95 + rand() * 0.16, 0.8 + rand() * 0.16, 1.38 + rand() * 0.28);
    core.castShadow = true;
    core.receiveShadow = true;
    fbcGroup.add(core);

    const cardsPerBush = 205;
    for (let c = 0; c < cardsPerBush; c++) {
      const theta = rand() * Math.PI * 2;
      const phi = rand() * Math.PI * 0.62;
      const rad = 0.22 + Math.pow(rand(), 0.75) * 0.28;

      const lx = bx + Math.cos(theta) * Math.sin(phi) * rad * 1.1;
      const ly = 0.58 + Math.cos(phi) * (waveH - 0.48) * (0.72 + rand() * 0.35);
      const lz = bz + Math.sin(theta) * Math.sin(phi) * rad * 1.95;

      const hNorm = Math.max(0, Math.min(1, (ly - 0.58) / 0.44));
      if (hNorm < 0.32) {
        tmpColor.set('#2e4f1a').lerp(new THREE.Color('#3c661e'), rand());
      } else if (hNorm < 0.7) {
        tmpColor.set('#6b9624').lerp(new THREE.Color('#8db32c'), rand());
      } else {
        tmpColor.set('#b2ce38').lerp(new THREE.Color('#cbe04e'), rand());
      }

      dummy.position.set(lx, ly, lz);
      dummy.rotation.set((rand() - 0.5) * 1.5, rand() * Math.PI * 2, (rand() - 0.5) * 1.4);
      const sc = 0.66 + rand() * 0.52;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      hedgeSprigTransforms.push(dummy.matrix.clone());
      hedgeSprigColors.push(tmpColor.clone());

      if (hNorm > 0.68 && rand() < 0.085) {
        dummy.scale.set(0.32 + rand() * 0.16, 0.32 + rand() * 0.16, 0.32);
        dummy.position.set(lx - 0.02, ly + 0.03, lz);
        dummy.updateMatrix();
        blossomTransforms.push(dummy.matrix.clone());
      }
    }
  }

  const sprigGeo = createCurvedSprigGeo(0.34, 0.34);
  const durantaInst = new THREE.InstancedMesh(sprigGeo, durantaLeafMat, hedgeSprigTransforms.length);
  durantaInst.castShadow = true;
  durantaInst.receiveShadow = true;
  durantaInst.customDepthMaterial = durantaDepthMat;
  hedgeSprigTransforms.forEach((m, idx) => {
    durantaInst.setMatrixAt(idx, m);
    durantaInst.setColorAt(idx, hedgeSprigColors[idx]);
  });
  durantaInst.instanceMatrix.needsUpdate = true;
  if (durantaInst.instanceColor) durantaInst.instanceColor.needsUpdate = true;
  fbcGroup.add(durantaInst);
  hedgeBreezeGroups.push(durantaInst);

  const blossomGeo = new THREE.PlaneGeometry(0.24, 0.24);
  const blossomInst = new THREE.InstancedMesh(blossomGeo, blossomMat, blossomTransforms.length);
  blossomTransforms.forEach((m, idx) => blossomInst.setMatrixAt(idx, m));
  blossomInst.instanceMatrix.needsUpdate = true;
  fbcGroup.add(blossomInst);

  const bladeGeo = createGrassBladeGeo(0.42, 0.038, 0.26);
  for (let t = 0; t < 24; t++) {
    const tz = -19.6 + t * 0.88 + (rand() - 0.5) * 0.18;
    const tx = -13.56;
    const bladesPerTuft = 18;
    for (let b = 0; b < bladesPerTuft; b++) {
      const ang = -Math.PI * 0.5 + (b / (bladesPerTuft - 1) - 0.5) * Math.PI * 1.15;
      dummy.position.set(tx, 0.53, tz);
      dummy.rotation.set(0.18 + rand() * 0.45, ang, (rand() - 0.5) * 0.25);
      const sc = 0.72 + rand() * 0.58;
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      grassTransforms.push(dummy.matrix.clone());
      tmpColor.set('#19331a').lerp(new THREE.Color('#2d5424'), rand());
      grassColors.push(tmpColor.clone());
    }
  }
  const mondoInst = new THREE.InstancedMesh(bladeGeo, mondoGrassMat, grassTransforms.length);
  mondoInst.castShadow = true;
  mondoInst.receiveShadow = true;
  grassTransforms.forEach((m, idx) => {
    mondoInst.setMatrixAt(idx, m);
    mondoInst.setColorAt(idx, grassColors[idx]);
  });
  mondoInst.instanceMatrix.needsUpdate = true;
  if (mondoInst.instanceColor) mondoInst.instanceColor.needsUpdate = true;
  fbcGroup.add(mondoInst);

  // ---------------------------------------------------------
  // 9. SW CORNER PLANTER ISLAND, SIGNAGE, MAST, FLAG & PALMS
  // ---------------------------------------------------------
  const islandOuterPts = [
    [-14.2, 6.2], [-10.4, 5.8], [-4.8, 11.4], [-4.8, 14.5],
    [-9.6, 14.5], [-12.0, 13.8], [-13.6, 12.1], [-14.2, 9.8]
  ];
  const islandInnerPts = [
    [-13.88, 6.52], [-10.55, 6.18], [-5.14, 11.58], [-5.14, 14.16],
    [-9.5, 14.16], [-11.8, 13.48], [-13.28, 11.88], [-13.88, 9.7]
  ];
  const islandOuter = shapeFromWorldXZ(islandOuterPts);
  const islandInner = shapeFromWorldXZ(islandInnerPts);

  const islandWall = new THREE.Mesh(new THREE.ExtrudeGeometry(islandOuter, { depth: 0.56, bevelEnabled: false }), wallDarkMat);
  islandWall.rotation.x = -Math.PI / 2;
  islandWall.position.y = 0.02;
  islandWall.castShadow = true; islandWall.receiveShadow = true;
  scene.add(islandWall);

  const islandLawn = new THREE.Mesh(new THREE.ExtrudeGeometry(islandInner, { depth: 0.14, bevelEnabled: false }), lawnMat);
  islandLawn.rotation.x = -Math.PI / 2;
  islandLawn.position.y = 0.42;
  islandLawn.receiveShadow = true;
  scene.add(islandLawn);

  // Tropical cordyline / flax rosettes on SW corner island over dark mulch rings
  const rosetteBladeGeo = createGrassBladeGeo(0.72, 0.11, 0.34);
  [[-12.8, 7.6], [-12.2, 11.4], [-9.4, 13.6], [-7.2, 12.8], [-10.8, 9.2]].forEach(([sx, sz], rIdx) => {
    const rg = new THREE.Group();
    rg.position.set(sx, 0.56, sz);
    const soilRing = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), soilMat);
    soilRing.rotation.x = -Math.PI / 2;
    soilRing.position.y = 0.01;
    rg.add(soilRing);

    const bladeCount = rIdx % 2 === 0 ? 18 : 14;
    for (let b = 0; b < bladeCount; b++) {
      const tier = b < bladeCount * 0.5 ? 0 : 1;
      const bl = new THREE.Mesh(rosetteBladeGeo, rosetteBladeMat);
      bl.rotation.y = (b / (bladeCount * 0.5)) * Math.PI * 2 + tier * 0.42 + rand() * 0.18;
      bl.rotation.x = tier === 0 ? 0.62 + rand() * 0.2 : 0.24 + rand() * 0.16;
      const sc = tier === 0 ? 0.88 + rand() * 0.2 : 0.68 + rand() * 0.16;
      bl.scale.set(sc, sc, sc);
      bl.castShadow = true; bl.receiveShadow = true;
      rg.add(bl);
    }
    rg.userData.phase = rand() * Math.PI * 2;
    islandRosettes.push(rg);
    scene.add(rg);
  });

  // Green EXIT / ENTRY plaques
  const exitPlaque = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.34), new THREE.MeshStandardMaterial({ map: createSmallPlaqueTexture('EXIT') }));
  exitPlaque.position.set(-10.5, 0.35, 5.79);
  exitPlaque.rotation.y = Math.PI * 0.24;
  scene.add(exitPlaque);

  const westExit = exitPlaque.clone();
  westExit.position.set(-12.2, 0.34, 3.29);
  westExit.rotation.y = -Math.PI * 0.5;
  scene.add(westExit);

  const entryPlaque = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.34), new THREE.MeshStandardMaterial({ map: createSmallPlaqueTexture('ENTRY') }));
  entryPlaque.position.set(-4.78, 0.34, 13.0);
  entryPlaque.rotation.y = Math.PI * 0.5;
  scene.add(entryPlaque);

  // Main angled FBC Monolith Sign inside the SW corner lawn
  const monolith = new THREE.Mesh(new THREE.BoxGeometry(3.85, 1.58, 0.36), [
    wallDarkMat, wallDarkMat, wallDarkMat, wallDarkMat, monolithFrontMat, wallDarkMat
  ]);
  monolith.position.set(-9.9, 1.35, 10.45);
  monolith.rotation.y = -Math.PI * 0.25;
  monolith.castShadow = true; monolith.receiveShadow = true;
  scene.add(monolith);

  // Vertical FBC POP Pylon Billboard Sign behind monolith
  const pylonGroup = new THREE.Group();
  pylonGroup.position.set(-8.55, 0.56, 9.05);
  pylonGroup.rotation.y = -Math.PI * 0.25;
  const pylonPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.4, 10), steelMat);
  pylonPole.position.y = 2.7;
  pylonPole.castShadow = true;
  const pylonFaceMat = new THREE.MeshStandardMaterial({ map: createPylonSignTexture(), roughness: 0.45 });
  const pylonPanel = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.7, 0.14), [
    wallDarkMat, wallDarkMat, wallDarkMat, wallDarkMat, pylonFaceMat, pylonFaceMat
  ]);
  pylonPanel.position.y = 4.15;
  pylonPanel.castShadow = true;
  pylonGroup.add(pylonPole, pylonPanel);
  scene.add(pylonGroup);

  // Clustering Cane / Areca Palms in planter beside inner South-Central Wing
  function buildPalmCluster(px, pz, heightScale = 1.0) {
    const cluster = new THREE.Group();
    cluster.position.set(px, 0.12, pz);
    const stems = 4;
    for (let s = 0; s < stems; s++) {
      const ang = (s / stems) * Math.PI * 2 + rand() * 0.5;
      const lean = 0.22 + rand() * 0.26;
      const h = (5.8 + rand() * 2.4) * heightScale;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.13, h, 8),
        new THREE.MeshStandardMaterial({ color: '#4d6b38', roughness: 0.85 })
      );
      trunk.position.set(Math.cos(ang) * 0.35, h / 2, Math.sin(ang) * 0.35);
      trunk.rotation.set(Math.sin(ang) * lean * 0.25, 0, -Math.cos(ang) * lean * 0.25);
      trunk.castShadow = true;
      cluster.add(trunk);

      const crown = new THREE.Group();
      crown.position.set(Math.cos(ang) * (0.35 + lean * h * 0.22), h - 0.15, Math.sin(ang) * (0.35 + lean * h * 0.22));
      for (let f = 0; f < 9; f++) {
        const fAng = (f / 9) * Math.PI * 2;
        const frondGeo = new THREE.PlaneGeometry(0.95, 2.8, 2, 6);
        frondGeo.translate(0, 1.4, 0);
        const fp = frondGeo.attributes.position;
        for (let v = 0; v < fp.count; v++) {
          const fy = fp.getY(v) / 2.8;
          fp.setZ(v, Math.pow(fy, 2) * 0.95);
        }
        frondGeo.computeVertexNormals();
        const frond = new THREE.Mesh(frondGeo, palmFrondMat);
        const baseX = 0.52 + rand() * 0.42;
        frond.rotation.y = fAng;
        frond.rotation.x = baseX;
        frond.castShadow = true;
        frond.userData = { baseX, phase: rand() * Math.PI * 2 };
        crown.add(frond);
        palmFronds.push(frond);
      }
      cluster.add(crown);
    }
    fbcGroup.add(cluster);
  }

  buildPalmCluster(-3.8, 5.2, 1.05);
  buildPalmCluster(-3.9, 7.6, 0.92);
  buildPalmCluster(-3.9, 9.6, 1.12);

  // Tall Open Triangular Lattice Steel Broadcast Mast with guy wires & red aviation beacon
  const mastGroup = new THREE.Group();
  mastGroup.position.set(0.2, 8.05, -6.5);
  const mastH = 19.5;
  const baseR = 0.72;
  const topR = 0.22;
  const legAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];

  const getMastPt = (t, legIdx) => {
    const r = baseR * (1 - t) + topR * t;
    const a = legAngles[legIdx];
    return new THREE.Vector3(Math.cos(a) * r, t * mastH, Math.sin(a) * r);
  };

  const addBeam = (p1, p2, rad = 0.036, mat = steelMat) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 6), mat);
    beam.position.addVectors(p1, p2).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mastGroup.add(beam);
  };

  legAngles.forEach((_, l) => addBeam(getMastPt(0, l), getMastPt(1, l), 0.055));
  const tiers = 14;
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers;
    const t1 = (i + 1) / tiers;
    for (let l = 0; l < 3; l++) {
      const nl = (l + 1) % 3;
      addBeam(getMastPt(t1, l), getMastPt(t1, nl), 0.025);
      addBeam(getMastPt(t0, l), getMastPt(t1, nl), 0.02);
    }
  }

  // Mast microwave dish + top whip
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.55, 0.22, 16), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }));
  dish.rotation.x = Math.PI / 2;
  dish.position.set(0.32, 12.6, 0.55);
  mastGroup.add(dish);
  addBeam(new THREE.Vector3(0, mastH, 0), new THREE.Vector3(0, mastH + 3.2, 0), 0.024);

  // Pulsing red aviation obstruction beacon
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), beaconMat);
  beacon.position.set(0, mastH + 3.25, 0);
  mastGroup.add(beacon);
  const beaconLight = new NoLight('#ef4444', 2.2, 14);
  beaconLight.position.copy(beacon.position);
  mastGroup.add(beaconLight);

  // Guy wires anchoring mast down to roof corners
  const wireMat = new THREE.LineBasicMaterial({ color: '#94a3b8', transparent: true, opacity: 0.48 });
  [[-6.0, 0, -15.2], [4.4, 0, -15.2], [4.4, 0, -2.0], [-6.0, 0, -2.0]].forEach(([ax, ay, az]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, mastH * 0.72, 0),
      new THREE.Vector3(ax - mastGroup.position.x, ay, az - mastGroup.position.z)
    ]);
    mastGroup.add(new THREE.Line(geo, wireMat));
  });
  fbcGroup.add(mastGroup);

  // Rooftop Animated Fiji Flag
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 6.2, 8), steelMat);
  flagPole.position.set(-5.8, 10.2, 0.2);
  fbcGroup.add(flagPole);

  const flagGeo = new THREE.PlaneGeometry(1.9, 0.95, 16, 6);
  flagGeo.translate(0.95, 0, 0);
  const flagBaseZ = new Float32Array(flagGeo.attributes.position.count);
  for (let i = 0; i < flagBaseZ.length; i++) flagBaseZ[i] = flagGeo.attributes.position.getZ(i);
  const flagMesh = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: createFlagTexture(), side: THREE.DoubleSide, roughness: 0.65 }));
  flagMesh.position.set(-5.78, 12.75, 0.2);
  fbcGroup.add(flagMesh);

  return { studioRefs, palmFronds, flagMesh, mastGroup, lotPad, glow: { studios: studioRefs.map(s => s.onAirMat) } };
}
