/*
  The west end block: cream upper rooms with louvred windows, carrying the "ALBERT PARK PAVILION"
  lettering and a plain round "SUVA CITY" badge above it (gold disc, plain text; not the council's
  crest artwork). The lettering is drawn on a canvas in the browser; in Node it is a plain board.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { box } from '../../../../../../../../../../city/shared/parts.js';
import { mat } from '../../../../../../../../../../city/graphics/materials.js';
import { P } from './palette.js';
import { DIMS } from './dims.js';
import { louvred } from './ground-floor.js';

function signMaterial() {
  if (typeof document === 'undefined') return mat('#e8e0c9');
  const W = 512, H = 640, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = W; c.height = H;
  x.fillStyle = '#e8e0c9'; x.fillRect(0, 0, W, H);
  // round badge
  x.beginPath(); x.arc(W / 2, 130, 104, 0, Math.PI * 2); x.fillStyle = '#d9a91f'; x.fill();
  x.lineWidth = 8; x.strokeStyle = '#8a6a10'; x.stroke();
  x.beginPath(); x.arc(W / 2, 130, 70, 0, Math.PI * 2); x.fillStyle = '#f6efd9'; x.fill();
  x.fillStyle = '#1f2a44'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 34px Poppins, system-ui, sans-serif'; x.fillText('SUVA', W / 2, 112); x.fillText('CITY', W / 2, 150);
  // three lines of lettering
  x.font = '800 92px Poppins, system-ui, sans-serif';
  ['ALBERT', 'PARK', 'PAVILION'].forEach((t, i) => {
    let size = 92; while (x.measureText(t).width > W - 30 && size > 40) { size -= 4; x.font = `800 ${size}px Poppins, system-ui, sans-serif`; }
    x.fillText(t, W / 2, 330 + i * 108);
    x.font = '800 92px Poppins, system-ui, sans-serif';
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
}

export function buildSignBlock(g, { L, D }) {
  const y = DIMS.deckY, w = DIMS.signBay, x = L / 2 - w / 2, h = DIMS.roofBackY - y - 0.3;
  box(g, w, h, D - 0.4, P.cream, x, y, -D / 2 - 0.2);
  // louvred windows on the field side, beside the sign
  louvred(g, 2.0, 3.2, x - 2.6, y + 1.2, -0.18, 10);
  louvred(g, 2.0, 3.2, x + 3.4, y + 1.2, -0.18, 10);
  // the sign itself, between the windows
  const face = signMaterial(), back = P.cream;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.0, 0.06), [back, back, back, back, face, back]);
  sign.position.set(x + 0.4, y + 3.3, -0.12); sign.userData.sign = true; sign.name = 'sign: ALBERT PARK PAVILION';
  g.add(sign);
  // a red fire hose cabinet and a small door onto the deck
  box(g, 0.8, 1.0, 0.2, P.red, x - 4.2, y + 0.9, -0.12);
  box(g, 1.1, 2.2, 0.1, P.door, x - 0.8, y, -0.15);
}
