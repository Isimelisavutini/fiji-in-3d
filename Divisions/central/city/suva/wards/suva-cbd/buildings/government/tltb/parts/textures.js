/*
  Textures and materials of the TLTB building, ported as they are from the user's pasted three.js
  scene (Dec 2026): stucco, curtain wall, checkerboard, ribbon windows, roof, canopy sign, bronze plaque.
  The canvas textures are drawn only in a browser; in Node (tests) the materials keep their colours.
  Left out on purpose: the gold "iTaukei" emblem on the canopy sign (no logos in the game), so the TLTB
  letters sit in the middle of the sign.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';

const HAS_DOM = typeof document !== 'undefined';
let seed = 20261217;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

function setupTex(c, rx = 1, ry = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeStuccoPBR() {
  const c = canvas(512, 512), b = canvas(512, 512);
  const ctx = c.getContext('2d'), bctx = b.getContext('2d');
  ctx.fillStyle = '#E0D5B5'; ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8000; i++) {
    const x = rand() * 512, y = rand() * 512, v = (rand() - 0.5) * 18;
    ctx.fillStyle = `rgba(${210 + v},${198 + v},${168 + v},0.28)`; ctx.fillRect(x, y, 3, 3);
    const bv = Math.floor(128 + (rand() - 0.5) * 65);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`; bctx.fillRect(x, y, 2.5, 2.5);
  }
  for (let i = 0; i < 42; i++) {
    const sx = rand() * 512, sw = 4 + rand() * 14, sh = 80 + rand() * 220;
    const g = ctx.createLinearGradient(0, 0, 0, sh);
    g.addColorStop(0, 'rgba(105,98,80,0.14)'); g.addColorStop(1, 'rgba(105,98,80,0)');
    ctx.fillStyle = g; ctx.fillRect(sx, rand() * 120, sw, sh);
  }
  return { map: setupTex(c, 3, 2, true), bumpMap: setupTex(b, 3, 2, false) };
}

function makeCurtainWallPBR(cols = 8, rows = 10) {
  const c = canvas(1024, 1280), b = canvas(1024, 1280), e = canvas(1024, 1280);
  const ctx = c.getContext('2d'), bctx = b.getContext('2d'), ectx = e.getContext('2d');
  ctx.fillStyle = '#D5D9DC'; ctx.fillRect(0, 0, 1024, 1280);
  bctx.fillStyle = '#E0E0E0'; bctx.fillRect(0, 0, 1024, 1280);
  ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, 1024, 1280);
  const cw = 1024 / cols, ch = 1280 / rows;
  const tones = ['#2C4E63', '#497A8F', '#1F2F38', '#6B6A74', '#385D73', '#526875'];
  for (let r = 0; r < rows; r++) {
    const spandrel = (r === 3 || r === 6);
    for (let col = 0; col < cols; col++) {
      const x = col * cw + 5, y = r * ch + 5, w = cw - 10, h = ch - 10;
      bctx.fillStyle = '#505050'; bctx.fillRect(x, y, w, h);
      const base = spandrel ? '#1B2830' : tones[(r * 7 + col * 11) % tones.length];
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, base); g.addColorStop(0.55, '#4A7387'); g.addColorStop(1, '#1C2E39');
      ctx.fillStyle = spandrel ? base : g; ctx.fillRect(x, y, w, h);
      if (!spandrel) {
        ctx.fillStyle = 'rgba(220,235,242,0.09)';
        for (let by = y + 8; by < y + h * 0.45; by += 6) ctx.fillRect(x + 2, by, w - 4, 2);
        if ((r * 5 + col * 3) % 4 === 0) {
          ectx.fillStyle = (r + col) % 2 === 0 ? '#ffd791' : '#ffe6bc';
          ectx.fillRect(x + 4, y + 4, w - 8, h - 8);
        }
      }
    }
  }
  return { map: setupTex(c, 1, 1, true), bumpMap: setupTex(b, 1, 1, false), emissiveMap: setupTex(e, 1, 1, true) };
}

function makeCheckerboardPBR(bays = 10, orangeIdx = [2, 6]) {
  const w = bays * 128, h = 256, c = canvas(w, h), e = canvas(w, h);
  const ctx = c.getContext('2d'), ectx = e.getContext('2d');
  ctx.fillStyle = '#3A3D42'; ctx.fillRect(0, 0, w, h);
  ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, w, h);
  for (let i = 0; i < bays; i++) {
    const bx = i * 128;
    ctx.strokeStyle = 'rgba(10,12,14,0.55)'; ctx.lineWidth = 3; ctx.strokeRect(bx + 1.5, 1.5, 125, h - 3);
    const top = (i % 2 === 0);
    ctx.fillStyle = '#EAECEF'; ctx.fillRect(bx + 6, top ? 14 : h - 62, 34, 48);
    if (orangeIdx.includes(i)) { ctx.fillStyle = '#C45A32'; ctx.fillRect(bx + 44, 34, 24, h - 68); }
    const gx = bx + (orangeIdx.includes(i) ? 72 : 46), gw = orangeIdx.includes(i) ? 48 : 74;
    const grad = ctx.createLinearGradient(gx, 36, gx + gw, h - 36);
    grad.addColorStop(0, '#5A8C91'); grad.addColorStop(0.6, '#3D646B'); grad.addColorStop(1, '#263F44');
    ctx.fillStyle = grad; ctx.fillRect(gx, 36, gw, h - 72);
    ctx.strokeStyle = '#CFD4D8'; ctx.lineWidth = 3; ctx.strokeRect(gx, 36, gw, h - 72);
    if (i % 3 === 1) { ectx.fillStyle = '#ffdf9e'; ectx.fillRect(gx + 4, 40, gw - 8, h - 80); }
  }
  return { map: setupTex(c, 1, 1, true), emissiveMap: setupTex(e, 1, 1, true) };
}

function makeRibbonPBR(bays = 9) {
  const c = canvas(bays * 96, 128), e = canvas(bays * 96, 128);
  const ctx = c.getContext('2d'), ectx = e.getContext('2d');
  ctx.fillStyle = '#CFD4D8'; ctx.fillRect(0, 0, c.width, 128);
  ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, c.width, 128);
  for (let i = 0; i < bays; i++) {
    const x = i * 96 + 4;
    const g = ctx.createLinearGradient(x, 6, x + 88, 122);
    g.addColorStop(0, '#3C6273'); g.addColorStop(1, '#203540');
    ctx.fillStyle = g; ctx.fillRect(x, 6, 88, 116);
    ctx.fillStyle = 'rgba(230,240,244,0.12)';
    for (let by = 12; by < 48; by += 6) ctx.fillRect(x + 2, by, 84, 2);
    ctx.fillStyle = '#B8C0C6'; ctx.fillRect(x + 42, 6, 4, 116);
    if (i % 3 === 0) { ectx.fillStyle = '#ffd996'; ectx.fillRect(x + 3, 10, 82, 108); }
  }
  return { map: setupTex(c, 1, 1, true), emissiveMap: setupTex(e, 1, 1, true) };
}

function makeRoofPBR() {
  const c = canvas(512, 512), ctx = c.getContext('2d');
  ctx.fillStyle = '#8E5F4E'; ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(55,34,26,0.22)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
  }
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(120,74,58,0.24)' : 'rgba(166,112,92,0.16)';
    ctx.fillRect(rand() * 512, rand() * 512, 4 + rand() * 10, 3 + rand() * 8);
  }
  return setupTex(c, 3, 3, true);
}

function makeCanopySignTex() {
  const c = canvas(1024, 384), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 384);
  g.addColorStop(0, '#BEB9B1'); g.addColorStop(0.85, '#B5B1A9'); g.addColorStop(1, '#9E9A92');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 384);
  for (let x = 0; x < 1024; x += 2) { ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)'; ctx.fillRect(x, 0, 1, 384); }
  ctx.strokeStyle = 'rgba(70,68,64,0.22)'; ctx.lineWidth = 2;
  [340, 680].forEach(sx => { ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, 384); ctx.stroke(); });
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(30,10,12,0.28)'; ctx.font = '800 232px Inter, Poppins, system-ui, sans-serif';
  ctx.fillText('TLTB', 520, 224);
  ctx.fillStyle = '#4E1F24'; ctx.fillText('TLTB', 512, 216);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function makeBronzePlaqueTex() {
  const c = canvas(512, 128), ctx = c.getContext('2d');
  ctx.fillStyle = '#9E7B42'; ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#6B5125'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = '#2B1F0C'; ctx.font = 'bold 32px Inter, Poppins, system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('iTaukei Land Trust Board', 256, 66);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSignTex(bg, text, fg) {
  const c = canvas(512, 160), ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = fg; ctx.font = 'bold 94px Inter, Poppins, system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 84);
  return setupTex(c, 1, 1, true);
}

function makeNoEntryTex() {
  const c = canvas(128, 128), ctx = c.getContext('2d'); ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#C92A2A'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#C92A2A'; ctx.fillRect(32, 55, 64, 18);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

const T = (fn, ...a) => (HAS_DOM ? fn(...a) : null);
const pbr = (fn, ...a) => (HAS_DOM ? fn(...a) : {});

let cache = null;
/* the scene's materials, made once and shared */
export function materials() {
  if (cache) return cache;
  const stucco = pbr(makeStuccoPBR), cwF = pbr(makeCurtainWallPBR, 8, 10), cwS = pbr(makeCurtainWallPBR, 3, 10);
  const chL = pbr(makeCheckerboardPBR, 10, [2, 6]), chS = pbr(makeCheckerboardPBR, 4, [1]);
  const rbL = pbr(makeRibbonPBR, 9), rbS = pbr(makeRibbonPBR, 4), roofTex = T(makeRoofPBR);
  const S = o => new THREE.MeshStandardMaterial(o), P = o => new THREE.MeshPhysicalMaterial(o);
  const curtain = t => P({ color: t.map ? '#ffffff' : '#3a5a6a', map: t.map || null, bumpMap: t.bumpMap || null, bumpScale: 0.04, emissive: '#ffd994', emissiveMap: t.emissiveMap || null, emissiveIntensity: 0, roughness: 0.09, metalness: 0.55, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.45 });
  const checker = t => S({ color: t.map ? '#ffffff' : '#4a4e54', map: t.map || null, emissive: '#ffdf9e', emissiveMap: t.emissiveMap || null, emissiveIntensity: 0, roughness: 0.38, metalness: 0.26 });
  const ribbon = t => S({ color: t.map ? '#ffffff' : '#34566a', map: t.map || null, emissive: '#ffd996', emissiveMap: t.emissiveMap || null, emissiveIntensity: 0, roughness: 0.16, metalness: 0.62 });
  cache = {
    cream: S({ color: '#E0D5B5', map: stucco.map || null, bumpMap: stucco.bumpMap || null, bumpScale: 0.035, roughness: 0.88 }),
    charcoal: S({ color: '#3A3D42', roughness: 0.56, metalness: 0.18 }),
    maroon: S({ color: '#621E24', roughness: 0.64, metalness: 0.12 }),
    yellow: S({ color: '#E6B41E', map: stucco.map || null, bumpMap: stucco.bumpMap || null, bumpScale: 0.025, roughness: 0.72 }),
    canopyFascia: S({ color: '#AEAEA8', roughness: 0.84 }),
    canopySoffit: S({ color: '#7E8280', roughness: 0.88 }),
    teal: S({ color: '#1F3B34', roughness: 0.48, metalness: 0.26 }),
    mullion: S({ color: '#CFD4D8', roughness: 0.3, metalness: 0.72 }),
    darkGlass: P({ color: '#1E3038', roughness: 0.1, metalness: 0.65, clearcoat: 0.88, clearcoatRoughness: 0.08 }),
    curtainFront: curtain(cwF), curtainSide: curtain(cwS),
    checkerLong: checker(chL), checkerShort: checker(chS),
    ribbonLong: ribbon(rbL), ribbonShort: ribbon(rbS),
    roof: S({ color: roofTex ? '#ffffff' : '#8E5F4E', map: roofTex, roughness: 0.88 }),
    finSlab: S({ color: '#C6BCB0', roughness: 0.84 }),
    kneeWall: S({ color: '#D6CEB2', roughness: 0.88 }),
    pierGrey: S({ color: '#8C9196', roughness: 0.84 }),
    whiteMetal: S({ color: '#ECEEF0', roughness: 0.34, metalness: 0.44 }),
    acUnit: S({ color: '#D4D7DB', roughness: 0.62, metalness: 0.25 }),
    ledDisc: S({ color: '#fff3cf', emissive: '#ffd88a', emissiveIntensity: 0.15, roughness: 0.25 }),
    yardGrass: S({ color: '#4A6E39', roughness: 0.95 }),
    hedge: S({ color: '#3A6B30', roughness: 0.9 }),
    cordyline: S({ color: '#6E2430', side: THREE.DoubleSide, roughness: 0.78 }),
    courtyard: S({ color: '#9E9A90', roughness: 0.9 }),
    canopySign: S({ color: HAS_DOM ? '#ffffff' : '#B5B1A9', map: T(makeCanopySignTex), roughness: 0.38, metalness: 0.48 }),
    canopySignEdge: S({ color: '#A5A199', roughness: 0.42, metalness: 0.5 }),
    plaque: S({ color: HAS_DOM ? '#ffffff' : '#9E7B42', map: T(makeBronzePlaqueTex), roughness: 0.38, metalness: 0.55 }),
    noEntry: S({ color: '#ffffff', map: T(makeNoEntryTex), transparent: HAS_DOM, side: THREE.DoubleSide, roughness: 0.4 }),
    crown: S({ color: HAS_DOM ? '#ffffff' : '#E0D5B5', map: T(makeSignTex, '#E0D5B5', 'TLTB', '#302C28'), roughness: 0.45 }),
  };
  for (const [k, m] of Object.entries(cache)) m.name = 'tltb-' + k;
  return cache;
}

/* the window and curtain-wall glass that lights up after dark (the scene's "winEmissive") */
export const glowing = m => [m.curtainFront, m.curtainSide, m.checkerLong, m.checkerShort, m.ribbonLong, m.ribbonShort];
