/*
  Damodar City: the red, orange and yellow wave mural painted round the cinema block (from photos of
  the centre). Drawn on a canvas in the browser, one panel per wall, with the waves carried on from
  wall to wall by where the panel starts round the block. In Node (tests) the panel is plain grey.
  Panels are marked userData.sign so batch.js keeps their texture coordinates.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';

const PX = 20;                                  // canvas pixels per metre
const GREY = '#c9cdd1';

function muralMaterial(len, h, phase) {
  if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({ color: GREY, roughness: 0.7 });
  const W = Math.max(16, Math.round(len * PX)), Hh = Math.round(h * PX), c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = W; c.height = Hh;
  x.fillStyle = GREY; x.fillRect(0, 0, W, Hh);
  const wave = (u, amp, per, off) => Math.sin((u + phase + off) / per * Math.PI * 2) * amp;
  // a band between two wavy lines, top and bottom given as fractions of the panel height
  const band = (color, top, bot, amp, per, off) => {
    x.fillStyle = color; x.beginPath();
    for (let i = 0; i <= W; i += 4) { const u = i / PX; x.lineTo(i, Hh * top + wave(u, amp, per, off) * PX); }
    for (let i = W; i >= 0; i -= 4) { const u = i / PX; x.lineTo(i, Hh * bot + wave(u, amp * 0.7, per * 1.3, off + 4) * PX); }
    x.closePath(); x.fill();
  };
  band('#cf2e33', 0.28, 0.86, 1.1, 34, 0);     // the red wave
  band('#f2b632', 0.38, 0.72, 1.4, 26, 9);     // yellow over it
  band('#ee8a2a', 0.62, 0.8, 0.6, 22, 3);      // an orange streak
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 });
}

/* a mural panel along wall e (see edges.js), from height y0 to y1, start metres round the block */
export function muralPanel(g, e, y0, y1, start) {
  const h = y1 - y0, face = muralMaterial(e.L, h, start), back = new THREE.MeshStandardMaterial({ color: GREY, roughness: 0.8 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(e.L, h, 0.06), [back, back, back, back, face, back]);
  mesh.position.set((e.a.x + e.b.x) / 2 + e.o.x * 0.05, y0 + h / 2, (e.a.z + e.b.z) / 2 + e.o.z * 0.05);
  mesh.rotation.y = Math.atan2(e.o.x, e.o.z);
  mesh.userData.sign = true; mesh.name = 'mural'; mesh.castShadow = false; mesh.receiveShadow = true;
  g.add(mesh);
  return mesh;
}
