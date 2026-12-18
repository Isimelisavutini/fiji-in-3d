/*
  Painted signboards with real text on them (terminal names, route boards, stop names).
  signBoard(g, text, w, h, x, y, z, rotY, colours) adds a thin board whose front face carries the
  text. In a browser the text is drawn on a canvas; in Node (tests) the board is plain.
  Boards are marked userData.sign so batch.js keeps their texture coordinates.
*/
import * as THREE from './three.js';
import { mat } from '../graphics/materials.js';

const cache = new Map();
function textMaterial(text, bg, fg, aspect) {
  const key = text + '|' + bg + '|' + fg + '|' + aspect.toFixed(1);
  if (cache.has(key)) return cache.get(key);
  let m;
  if (typeof document === 'undefined') m = mat(bg);
  else {
    const H = 96, W = Math.round(H * aspect), c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = W; c.height = H;
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.strokeStyle = fg; x.lineWidth = 5; x.strokeRect(5, 5, W - 10, H - 10);
    let size = 52; x.font = `700 ${size}px Poppins, system-ui, sans-serif`;
    while (x.measureText(text).width > W - 36 && size > 14) { size -= 2; x.font = `700 ${size}px Poppins, system-ui, sans-serif`; }
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H / 2 + 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  }
  cache.set(key, m);
  return m;
}

export function signBoard(g, text, w, h, x, y, z, rotY = 0, bg = '#0c5394', fg = '#ffffff') {
  const back = mat(bg), face = textMaterial(text, bg, fg, w / h);
  // BoxGeometry face order: +x, -x, +y, -y, +z (front), -z (back)
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), [back, back, back, back, face, face]);
  mesh.position.set(x, y + h / 2, z); mesh.rotation.y = rotY;
  mesh.castShadow = true; mesh.userData.sign = true; mesh.name = 'sign: ' + text;
  g.add(mesh);
  return mesh;
}
