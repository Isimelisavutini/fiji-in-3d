/*
  MHCC's surfaces, painted from the December 2026 photos (Thomson Street and the Nubukalou Creek
  bridge): charcoal panel cladding, the lit "MHCC" letters, the framed posters on the upper walls,
  the long red banner by the glass corner and the dark blue glass of the tower. Null in Node.
*/
import { canvasTexture } from '../../../../../shared/canvas-texture.js';

let cache = null;
export function mhccTextures() {
  if (cache !== null) return cache;
  // charcoal cladding panels, 3 x 1.5 m, with fine light joints
  const cladding = canvasTexture(128, 128, (x, w, h) => {
    x.fillStyle = '#2b3034'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 1; c++) {
      const s = 70 + r * 5; x.fillStyle = `rgb(${s},${s + 4},${s + 7})`; x.fillRect(1, r * 64 + 1, 126, 62);
    }
  }, { repeat: [1, 1] });
  const letters = canvasTexture(512, 160, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.font = '700 140px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = '#ffd1c7'; x.shadowBlur = 14; x.fillStyle = '#f4e4df'; x.fillText('MHCC', w / 2, h / 2 + 8);
    x.shadowBlur = 0; x.fillStyle = 'rgba(200,40,40,0.45)'; x.fillText('MHCC', w / 2, h / 2 + 8);
  });
  // posters: bright food and fashion photos, drawn as simple shapes (no real adverts)
  const posters = [0, 1, 2, 3].map(k => canvasTexture(256, 192, (x, w, h) => {
    const bg = ['#f6efe6', '#fde68a', '#fbe3e8', '#e0f2fe'][k];
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    const cols = [['#b45309', '#dc2626', '#65a30d', '#f59e0b'], ['#be123c', '#fb7185', '#7c2d12', '#facc15'], ['#0f766e', '#f97316', '#e11d48', '#a3e635'], ['#1e3a8a', '#f472b6', '#22c55e', '#eab308']][k];
    for (let i = 0; i < 9; i++) {
      x.fillStyle = cols[i % 4];
      x.beginPath(); x.ellipse(30 + (i * 53) % 220, 40 + ((i * 37) % 120), 22 + (i % 3) * 8, 16 + (i % 2) * 10, i, 0, Math.PI * 2); x.fill();
    }
    x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(16, h - 40, 120, 14);
    x.fillStyle = '#1f2937'; x.fillRect(16, h - 22, 80, 8);
  }));
  const banner = canvasTexture(64, 320, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#7f1d1d'); g.addColorStop(1, '#b91c1c');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fef3c7'; x.fillRect(8, 40, 48, 6); x.fillRect(8, 210, 48, 18); x.fillRect(12, 236, 40, 10);
    x.fillStyle = '#ef4444'; x.beginPath(); x.ellipse(32, 120, 20, 34, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#fcd34d'; x.beginPath(); x.arc(32, 82, 12, 0, Math.PI * 2); x.fill();
  });
  // tower glass: dark blue curtain wall, 1.5 m panels, a floor every 3.6 m
  const towerGlass = canvasTexture(64, 128, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5d7fa6'); g.addColorStop(1, '#2f4b6e');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1a2533'; x.fillRect(0, 0, w, 8); x.fillRect(0, 0, 2, h);
    x.fillStyle = 'rgba(160,190,220,0.18)'; x.fillRect(4, 14, 26, h - 18);
  }, { repeat: [1, 1] });
  const shops = canvasTexture(256, 64, (x, w, h) => {
    x.fillStyle = '#f2e6cf'; x.fillRect(0, 0, w, h);
    const cols = ['#c2410c', '#0f766e', '#be185d', '#ca8a04'];
    for (let i = 0; i < 4; i++) { x.globalAlpha = 0.5; x.fillStyle = cols[i]; x.fillRect(i * 64 + 8, 22, 48, 34); }
    x.globalAlpha = 1; x.fillStyle = '#2f3438'; for (let i = 0; i <= 4; i++) x.fillRect(i * 64 - 3, 0, 6, h);
    x.fillStyle = '#1f2326'; x.fillRect(0, 0, w, 8);
  }, { repeat: [1, 1] });
  cache = cladding ? { cladding, letters, posters, banner, towerGlass, shops } : false;
  return cache;
}
