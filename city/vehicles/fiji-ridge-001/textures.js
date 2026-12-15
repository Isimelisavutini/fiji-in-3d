/*
  Fiji Ridge 001: the painted textures (masi livery, FIJI 001 plate, side decals, charge flap, solar
  panel, walnut grain, quilted leather, centre screen, tyre sidewall and tread, soft ground shadow).
  Copied from the user's FIJI RIDGE 001 page as written; only the canvas comes from makeCanvas() so
  the model also builds in Node for the tests.
*/
import * as THREE from '../../shared/three.js';
import { makeCanvas } from './canvas.js';


export function createMasiPatternCanvas(width = 1024, height = 1024, mode = 'side') {
  const canvas = makeCanvas();
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Base metallic deep ocean teal / petrol blue
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#175468');
  grad.addColorStop(0.5, '#1d677e');
  grad.addColorStop(1, '#124354');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle metallic flake noise
  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const a = Math.random() * 0.06;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(180,245,255,${a})` : `rgba(5,20,28,${a})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  // Authentic Fijian Masi / Tapa geometric motifs
  const drawMasiTile = (x, y, size, style, alpha = 0.34) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = `rgba(138, 224, 240, ${alpha})`;
    ctx.fillStyle = `rgba(10, 38, 49, ${alpha * 0.85})`;
    ctx.lineWidth = Math.max(1.5, size * 0.032);
    ctx.strokeRect(0, 0, size, size);

    if (style === 0) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size * 0.5, size * 0.5);
      ctx.lineTo(0, size);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(size, 0);
      ctx.lineTo(size * 0.5, size * 0.5);
      ctx.lineTo(size, size);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = `rgba(145, 232, 248, ${alpha * 0.7})`;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.22);
      ctx.lineTo(size * 0.78, size * 0.5);
      ctx.lineTo(size * 0.5, size * 0.78);
      ctx.lineTo(size * 0.22, size * 0.5);
      ctx.closePath();
      ctx.fill();
    } else if (style === 1) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size, size);
      ctx.moveTo(size, 0);
      ctx.lineTo(0, size);
      ctx.moveTo(size * 0.5, 0);
      ctx.lineTo(size * 0.5, size);
      ctx.moveTo(0, size * 0.5);
      ctx.lineTo(size, size * 0.5);
      ctx.stroke();

      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const s = size / steps;
        ctx.beginPath();
        ctx.moveTo(i * s, 0);
        ctx.lineTo((i + 0.5) * s, s * 0.45);
        ctx.lineTo((i + 1) * s, 0);
        ctx.fill();
      }
    } else if (style === 2) {
      for (let r = 0.45; r >= 0.15; r -= 0.15) {
        ctx.beginPath();
        ctx.moveTo(size * 0.5, size * (0.5 - r));
        ctx.lineTo(size * (0.5 + r), size * 0.5);
        ctx.lineTo(size * 0.5, size * (0.5 + r));
        ctx.lineTo(size * (0.5 - r), size * 0.5);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(165, 242, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(size * 0.5, size * 0.5, size * 0.06, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, size);
      ctx.lineTo(size * 0.5, 0);
      ctx.lineTo(size, size);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = `rgba(175, 245, 255, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(size * 0.25, size);
      ctx.lineTo(size * 0.5, size * 0.45);
      ctx.lineTo(size * 0.75, size);
      ctx.stroke();
    }
    ctx.restore();
  };

  if (mode === 'grille') {
    const tile = 42;
    for (let gx = 0; gx < 6; gx++) {
      for (let gy = 0; gy < 5; gy++) {
        drawMasiTile(80 + gx * tile, 390 + gy * tile, tile, (gx + gy) % 4, 0.26);
        drawMasiTile(width - 80 - (gx + 1) * tile, 390 + gy * tile, tile, (gx + gy + 1) % 4, 0.26);
      }
    }
  } else if (mode === 'side') {
    // Rich Masi band concentrated on the rear door and rear quarter panel
    const tile = 64;
    for (let col = 0; col < 6; col++) {
      for (let row = 0; row < 12; row++) {
        const x = width * 0.56 + col * tile;
        const y = 110 + row * tile;
        const fade = Math.min(1, (col + 1) / 3.5);
        drawMasiTile(x, y, tile, (col * 3 + row) % 4, 0.36 * fade);
      }
    }
    // Lower rocker geometric triangle trim band
    const trimTile = 44;
    for (let i = 0; i < 16; i++) {
      drawMasiTile(210 + i * trimTile, height - 185, trimTile, 3, 0.28);
    }
    // Sculpted polygonal facet shading on front door
    ctx.fillStyle = 'rgba(8, 32, 42, 0.14)';
    ctx.beginPath();
    ctx.moveTo(240, 480);
    ctx.lineTo(440, 620);
    ctx.lineTo(310, 790);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(130, 228, 245, 0.08)';
    ctx.beginPath();
    ctx.moveTo(440, 620);
    ctx.lineTo(590, 520);
    ctx.lineTo(560, 790);
    ctx.closePath();
    ctx.fill();

    // Crisp stamped automotive panel shut-lines
    ctx.strokeStyle = 'rgba(4, 15, 20, 0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(315, 130);
    ctx.lineTo(315, 860);
    ctx.moveTo(575, 130);
    ctx.lineTo(575, 860);
    ctx.moveTo(795, 130);
    ctx.lineTo(795, 720);
    ctx.lineTo(755, 860);
    ctx.stroke();

    // Upper shoulder character crease highlight
    ctx.strokeStyle = 'rgba(165, 238, 252, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, 225);
    ctx.lineTo(980, 225);
    ctx.stroke();
  }

  return canvas;
}


export function createPlateTexture() {
  const c = makeCanvas();
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0e1216';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, c.width - 16, c.height - 16);

  ctx.fillStyle = '#e5e7eb';
  ctx.font = 'bold 74px "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FIJI 001', c.width * 0.44, c.height * 0.54);

  // Green hibiscus / 4-leaf tropical emblem on the right
  const cx = c.width * 0.84;
  const cy = c.height * 0.52;
  ctx.fillStyle = '#22c55e';
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 14, 11, 7, ang, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#dcfce7';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createSideDecalTexture(text, withIcon = false) {
  const c = makeCanvas();
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  ctx.fillStyle = 'rgba(235, 250, 255, 0.94)';
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.9)';

  if (withIcon) {
    const cx = 64;
    const cy = 64;
    const r = 28;
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '700 44px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 112, 66);
  } else {
    ctx.font = '800 48px "Orbitron", "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.width / 2, c.height / 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createEvFlapTexture() {
  const c = makeCanvas();
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#195a70';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#071a22';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.strokeStyle = 'rgba(130, 224, 240, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 220, 220);

  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.moveTo(140, 56);
  ctx.lineTo(86, 136);
  ctx.lineTo(126, 136);
  ctx.lineTo(116, 200);
  ctx.lineTo(170, 120);
  ctx.lineTo(130, 120);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createSolarTexture() {
  const c = makeCanvas();
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#091624';
  ctx.fillRect(0, 0, 512, 512);

  const cols = 6;
  const rows = 8;
  const cw = 512 / cols;
  const ch = 512 / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      ctx.fillStyle = (i + j) % 2 === 0 ? '#0d2238' : '#0a1c30';
      ctx.fillRect(i * cw + 3, j * ch + 3, cw - 6, ch - 6);
      ctx.strokeStyle = 'rgba(120, 195, 235, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(i * cw + 3, j * ch + 3, cw - 6, ch - 6);
    }
  }
  ctx.strokeStyle = 'rgba(200, 235, 255, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 1; i < cols; i++) {
    ctx.beginPath();
    ctx.moveTo(i * cw, 0);
    ctx.lineTo(i * cw, 512);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createWoodGrainTexture() {
  const c = makeCanvas();
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Rich luxury burled walnut wooden-brown base
  const baseGrad = ctx.createLinearGradient(0, 0, 512, 0);
  baseGrad.addColorStop(0, '#4e2910');
  baseGrad.addColorStop(0.5, '#6e3c19');
  baseGrad.addColorStop(1, '#41210c');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Organic flowing dark & warm walnut grain streaks
  for (let i = 0; i < 180; i++) {
    const y = Math.random() * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(24, 10, 3, 0.36)' : 'rgba(155, 92, 42, 0.24)';
    ctx.lineWidth = 1.2 + Math.random() * 4.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const amp = 4 + Math.random() * 14;
    const freq = 0.008 + Math.random() * 0.015;
    for (let x = 0; x <= 512; x += 24) {
      ctx.lineTo(x, y + Math.sin(x * freq + i) * amp);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createQuiltedLeatherTexture() {
  const size = 512;
  const colorC = makeCanvas();
  colorC.width = size;
  colorC.height = size;
  const ctx = colorC.getContext('2d');

  const bumpC = makeCanvas();
  bumpC.width = size;
  bumpC.height = size;
  const bctx = bumpC.getContext('2d');

  ctx.fillStyle = '#111214';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#c8c8c8';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  const step = 64;
  for (let offset = -size; offset <= size * 2; offset += step) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset + size, size);
    ctx.moveTo(offset, size);
    ctx.lineTo(offset + size, 0);
    ctx.stroke();

    bctx.strokeStyle = '#252525';
    bctx.lineWidth = 7;
    bctx.beginPath();
    bctx.moveTo(offset, 0);
    bctx.lineTo(offset + size, size);
    bctx.moveTo(offset, size);
    bctx.lineTo(offset + size, 0);
    bctx.stroke();

    ctx.save();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset + size, size);
    ctx.moveTo(offset, size);
    ctx.lineTo(offset + size, 0);
    ctx.stroke();
    ctx.restore();
  }

  const map = new THREE.CanvasTexture(colorC);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, bumpMap };
}


export function createInfotainmentTexture() {
  const c = makeCanvas();
  c.width = 768;
  c.height = 384;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#090806';
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.fillStyle = '#14110b';
  ctx.fillRect(0, 0, c.width, 46);
  ctx.fillStyle = '#e5c158';
  ctx.font = 'bold 18px "Orbitron", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FIJI RIDGE OS', 22, 30);
  ctx.textAlign = 'right';
  ctx.fillText('11:46 PM   •   94% EV', c.width - 22, 30);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 62, 430, 240);
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = `rgba(212, 175, 55, ${0.16 + i * 0.06})`;
    ctx.beginPath();
    ctx.ellipse(230, 185, 170 - i * 24, 88 - i * 12, -0.18, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(85, 255);
  ctx.quadraticCurveTo(210, 190, 365, 118);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(235, 182, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#e5c158';
  ctx.font = '600 15px "Inter", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VITI LEVU COASTAL TRAIL', 36, 90);

  const drawCard = (y, title, value) => {
    ctx.fillStyle = '#15120c';
    ctx.fillRect(472, y, 276, 70);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(472, y, 276, 70);
    ctx.fillStyle = '#b89b4b';
    ctx.font = '600 13px "Inter", sans-serif';
    ctx.fillText(title, 490, y + 24);
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 22px "Orbitron", sans-serif';
    ctx.fillText(value, 490, y + 54);
  };
  drawCard(62, 'DUAL-ZONE CLIMATE', '21.0°C  •  AUTO');
  drawCard(147, 'CABIN AMBIENT LED', 'WARM GOLD • 100%');
  drawCard(232, 'AIR SUSPENSION', 'TRAIL +14CM');

  ctx.fillStyle = '#120f0a';
  ctx.fillRect(0, 322, c.width, 62);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
  ctx.beginPath();
  ctx.moveTo(0, 322);
  ctx.lineTo(c.width, 322);
  ctx.stroke();
  const icons = ['NAV', '4x4', 'AUDIO', 'SOLAR', 'SEATS', 'LED'];
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px "Orbitron", sans-serif';
  icons.forEach((lbl, idx) => {
    ctx.fillStyle = idx === 0 ? '#fde047' : '#c8a23e';
    ctx.fillText(lbl, 68 + idx * 126, 360);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}


export function createContactShadowTexture() {
  const c = makeCanvas();
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(256, 128, 35, 256, 128, 240);
  g.addColorStop(0, 'rgba(5, 10, 14, 0.82)');
  g.addColorStop(0.55, 'rgba(8, 12, 16, 0.55)');
  g.addColorStop(0.85, 'rgba(10, 14, 18, 0.14)');
  g.addColorStop(1, 'rgba(10, 14, 18, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  return new THREE.CanvasTexture(c);
}


export function createTireSidewallTextures() {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;

  const colorCanvas = makeCanvas();
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = makeCanvas();
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  const baseGrad = ctx.createRadialGradient(cx, cy, size * 0.25, cx, cy, size * 0.5);
  baseGrad.addColorStop(0, '#131619');
  baseGrad.addColorStop(0.75, '#191d21');
  baseGrad.addColorStop(0.92, '#222423');
  baseGrad.addColorStop(1, '#2b2824');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 16000; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = size * (0.28 + Math.random() * 0.22);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  [0.315, 0.345, 0.425].forEach(rf => {
    ctx.strokeStyle = 'rgba(10, 12, 14, 0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, size * rf, 0, Math.PI * 2);
    ctx.stroke();

    bctx.strokeStyle = '#b8b8b8';
    bctx.lineWidth = 6;
    bctx.beginPath();
    bctx.arc(cx, cy, size * rf, 0, Math.PI * 2);
    bctx.stroke();
  });

  const numBlocks = 24;
  for (let i = 0; i < numBlocks; i++) {
    const ang = (i / numBlocks) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? '#1e2226' : '#181b1f';
    ctx.fillRect(size * 0.432, -16, size * 0.066, 32);
    ctx.strokeStyle = 'rgba(190, 170, 140, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(size * 0.432, -16, size * 0.066, 32);
    ctx.restore();

    bctx.save();
    bctx.translate(cx, cy);
    bctx.rotate(ang);
    bctx.fillStyle = i % 2 === 0 ? '#efefef' : '#d2d2d2';
    bctx.fillRect(size * 0.432, -16, size * 0.066, 32);
    bctx.restore();
  }

  const drawArcText = (targetCtx, text, radius, startAngle, stepAngle, fillStyle, font) => {
    targetCtx.save();
    targetCtx.font = font;
    targetCtx.fillStyle = fillStyle;
    targetCtx.textAlign = 'center';
    targetCtx.textBaseline = 'middle';
    for (let i = 0; i < text.length; i++) {
      const a = startAngle + i * stepAngle;
      targetCtx.save();
      targetCtx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      targetCtx.rotate(a + Math.PI / 2);
      targetCtx.fillText(text[i], 0, 0);
      targetCtx.restore();
    }
    targetCtx.restore();
  };

  const topText = 'FIJI RIDGE • ALL-TERRAIN T/A';
  const botText = 'LT285/70R17 • 121/118S • M+S';
  drawArcText(ctx, topText, size * 0.386, -Math.PI * 0.82, 0.072, 'rgba(165, 175, 182, 0.42)', '800 26px "Inter", sans-serif');
  drawArcText(bctx, topText, size * 0.386, -Math.PI * 0.82, 0.072, '#ffffff', '800 26px "Inter", sans-serif');

  drawArcText(ctx, botText, size * 0.386, Math.PI * 0.18, 0.072, 'rgba(150, 160, 168, 0.36)', '700 22px "Inter", sans-serif');
  drawArcText(bctx, botText, size * 0.386, Math.PI * 0.18, 0.072, '#e5e5e5', '700 22px "Inter", sans-serif');

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}


export function createTireTreadTextures() {
  const w = 512;
  const h = 1024;
  const c = makeCanvas();
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bc = makeCanvas();
  bc.width = w;
  bc.height = h;
  const bctx = bc.getContext('2d');

  ctx.fillStyle = '#332c24';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, w, h);

  const rows = 16;
  const rowH = h / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const shift = (r % 2) * (rowH * 0.45);

    [
      { x: 18, bw: 112, bh: rowH * 0.68, dy: 0 },
      { x: w - 130, bw: 112, bh: rowH * 0.68, dy: rowH * 0.35 }
    ].forEach(blk => {
      ctx.fillStyle = '#181b1e';
      ctx.fillRect(blk.x, (y + blk.dy) % h, blk.bw, blk.bh);
      bctx.fillStyle = '#f2f2f2';
      bctx.fillRect(blk.x, (y + blk.dy) % h, blk.bw, blk.bh);
    });

    [
      { x: 152, bw: 92, bh: rowH * 0.64, dy: shift * 0.4 },
      { x: 268, bw: 92, bh: rowH * 0.64, dy: (rowH * 0.5 - shift * 0.4) }
    ].forEach(blk => {
      ctx.fillStyle = '#16191c';
      ctx.fillRect(blk.x, (y + blk.dy) % h, blk.bw, blk.bh);
      ctx.strokeStyle = '#3a332b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(blk.x + 12, ((y + blk.dy) % h) + blk.bh * 0.5);
      ctx.lineTo(blk.x + blk.bw - 12, ((y + blk.dy) % h) + blk.bh * 0.5);
      ctx.stroke();

      bctx.fillStyle = '#e8e8e8';
      bctx.fillRect(blk.x, (y + blk.dy) % h, blk.bw, blk.bh);
    });
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 2);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 2);
  bumpMap.anisotropy = 8;

  return { map, bumpMap };
}
