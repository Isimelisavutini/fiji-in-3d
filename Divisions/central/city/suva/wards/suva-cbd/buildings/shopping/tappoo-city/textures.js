/*
  TappooCity's surfaces, painted from the December 2026 street photos: pale silver stone tiles on
  the sail walls, grey aluminium louvres on the lower floors, the blue lit name sign, the corner
  LED screens and the red phone-shop fascia at the Thomson Street corner. Null in Node.
*/
import { canvasTexture } from '../../../../../shared/canvas-texture.js';

let cache = null;
export function tappooTextures() {
  if (cache !== null) return cache;
  // stone tiles, laid in running bond: one texture tile = 2 x 2 cladding panels of 1.2 x 0.6 m
  const tiles = canvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#9fa3a6'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) {
      const ox = c * 128 + (r % 2 ? 64 : 0), oy = r * 64;
      const s = 218 + ((r * 7 + c * 13) % 5) * 4;
      x.fillStyle = `rgb(${s},${s + 1},${s + 3})`; x.fillRect(ox + 2, oy + 2, 124, 60);
    }
  }, { repeat: [1, 1] });
  // horizontal louvres with dark gaps
  const louvres = canvasTexture(64, 64, (x, w, h) => {
    x.fillStyle = '#5c6166'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const g = x.createLinearGradient(0, i * 16, 0, i * 16 + 13);
      g.addColorStop(0, '#e3e6e8'); g.addColorStop(1, '#a9aeb2');
      x.fillStyle = g; x.fillRect(0, i * 16, w, 12);
    }
  }, { repeat: [1, 1] });
  const name = canvasTexture(1024, 160, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.font = '800 128px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.shadowColor = '#3d7bff'; x.shadowBlur = 16;
    x.fillStyle = '#1d4dff'; x.fillText('TAPPOOCITY', w / 2, h / 2 + 6);
    x.shadowBlur = 0; x.lineWidth = 3; x.strokeStyle = '#a9c4ff'; x.strokeText('TAPPOOCITY', w / 2, h / 2 + 6);
  });
  const screen = canvasTexture(256, 160, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#1d4ed8'); g.addColorStop(0.5, '#38bdf8'); g.addColorStop(1, '#a855f7');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.85)'; x.fillRect(24, 96, 140, 16); x.fillRect(24, 120, 96, 10);
    x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(196, 60, 38, 0, Math.PI * 2); x.fill();
  });
  const phoneShop = canvasTexture(512, 96, (x, w, h) => {
    x.fillStyle = '#d0141e'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffffff'; x.font = '700 60px Arial, Helvetica, sans-serif'; x.textBaseline = 'middle';
    x.beginPath(); x.arc(52, h / 2, 26, 0, Math.PI * 2); x.lineWidth = 7; x.strokeStyle = '#fff'; x.stroke();
    x.fillText('Digicel', 96, h / 2 + 3);
  });
  // a lit shopfront: warm interior with racks and mannequins as blocks of colour
  const shops = canvasTexture(256, 64, (x, w, h) => {
    x.fillStyle = '#efe3cc'; x.fillRect(0, 0, w, h);
    const cols = ['#b4533a', '#3c7d74', '#a8456c', '#c9a227'];
    for (let i = 0; i < 4; i++) { x.fillStyle = cols[i]; x.globalAlpha = 0.55; x.fillRect(i * 64 + 10, 30, 44, 26); }
    x.globalAlpha = 1; x.fillStyle = '#4b5057'; for (let i = 0; i <= 4; i++) x.fillRect(i * 64 - 2, 0, 4, h);
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, 5);
  }, { repeat: [1, 1] });
  cache = tiles ? { tiles, louvres, name, screen, phoneShop, shops } : false;
  return cache;
}
