/*
  Fiji Ridge 001: the 12.3" driver's cluster and the gold windscreen head-up display, drawn on
  canvases from the user's page. Each car gets its own pair, redrawn as the speed changes.
*/
import * as THREE from '../../shared/three.js';
import { makeCanvas } from './canvas.js';

export function createScreens() {
  const clusterCanvas = makeCanvas();
  clusterCanvas.width = 768;
  clusterCanvas.height = 256;
  const clusterCtx = clusterCanvas.getContext('2d');
  const clusterTex = new THREE.CanvasTexture(clusterCanvas);
  clusterTex.colorSpace = THREE.SRGBColorSpace;

  function updateDigitalClusterCanvas(speedKmh = 0, isDriving = false, solarStr = '+340W') {
    const ctx = clusterCtx;
    const w = clusterCanvas.width;
    const h = clusterCanvas.height;

    ctx.fillStyle = '#080705';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.72)';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    const drawGauge = (cx, cy, r, valText, label, pct) => {
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.24)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
      ctx.stroke();

      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * (0.78 + Math.min(1, Math.max(0.04, pct)) * 1.44));
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 223, 128, 0.75)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI * (0.78 + (i / 12) * 1.44);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
        ctx.lineTo(cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22));
        ctx.stroke();
      }

      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 46px "Orbitron", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(valText, cx, cy - 4);

      ctx.fillStyle = '#d4af37';
      ctx.font = '600 15px "Inter", sans-serif';
      ctx.fillText(label, cx, cy + 32);
    };

    const spdInt = Math.round(speedKmh);
    const spdStr = String(spdInt).padStart(2, '0');
    drawGauge(155, 134, 82, spdStr, 'KM/H', spdInt / 120);
    drawGauge(613, 134, 82, '94%', 'EV POWER', isDriving ? 0.65 + (spdInt / 120) * 0.3 : 0.92);

    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 20px "Orbitron", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FIJI RIDGE 001', 384, 52);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(295, 72);
    ctx.lineTo(473, 72);
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 34px "Orbitron", sans-serif';
    ctx.fillText(isDriving ? 'P  R  N  [D]' : '[P]  R  N  D', 384, 126);

    ctx.fillStyle = '#eab308';
    ctx.font = '600 16px "Inter", sans-serif';
    ctx.fillText(`4x4 TRAIL • SOLAR ${solarStr}`, 384, 178);
    ctx.fillText('SUVA COASTAL • 27°C', 384, 206);

    clusterTex.needsUpdate = true;
  }
  updateDigitalClusterCanvas(0, false, '+340W');

  // Translucent Gold Windshield Head-Up Display (HUD) Texture
  const hudCanvas = makeCanvas();
  hudCanvas.width = 512;
  hudCanvas.height = 192;
  const hudCtx = hudCanvas.getContext('2d');
  const hudTex = new THREE.CanvasTexture(hudCanvas);
  hudTex.colorSpace = THREE.SRGBColorSpace;

  function updateWindshieldHudCanvas(speedKmh = 0, isDriving = false) {
    const ctx = hudCtx;
    ctx.clearRect(0, 0, hudCanvas.width, hudCanvas.height);

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, 152);
    ctx.lineTo(472, 152);
    ctx.stroke();

    ctx.fillStyle = 'rgba(254, 243, 199, 0.92)';
    ctx.font = 'bold 74px "Orbitron", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.round(speedKmh)).padStart(2, '0'), 54, 86);

    ctx.fillStyle = 'rgba(234, 179, 8, 0.9)';
    ctx.font = '700 22px "Inter", sans-serif';
    ctx.fillText('KM/H', 180, 102);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(253, 224, 71, 0.88)';
    ctx.font = 'bold 24px "Orbitron", sans-serif';
    ctx.fillText(isDriving ? '4x4 DRIVE' : 'READY', 460, 68);
    ctx.font = '600 18px "Inter", sans-serif';
    ctx.fillStyle = 'rgba(254, 240, 138, 0.78)';
    ctx.fillText('↑ VITI LEVU TRAIL • 94% EV', 460, 108);

    hudTex.needsUpdate = true;
  }
  updateWindshieldHudCanvas(0, false);

  return { clusterTex, hudTex, updateDigitalClusterCanvas, updateWindshieldHudCanvas };
}
