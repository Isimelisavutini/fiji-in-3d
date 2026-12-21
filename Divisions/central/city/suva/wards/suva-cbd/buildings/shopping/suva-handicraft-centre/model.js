/*
  Suva Curio & Handicraft Centre, Stinson Parade: a long single-storey market hall under a big grey
  corrugated roof with its name painted across it, from the user's photo and sketch (Dec 2026).
    - the roof has sloping ends, with a small upright gable at the car park end, and a deep overhang
      on yellow posts
    - grey panel walls with a dark strip of louvres above them, and open doorways
  The outline is OpenStreetMap way 719058471. Only the Stinson Parade side is in the photos; the back
  is drawn the same way and the heights are estimates.

  Model frame (1 unit = 1 m): the origin is the north end of the Stinson Parade wall, +x along the
  wall towards the car park, +z out to Stinson Parade, floor at y = 0.
*/
import * as THREE from '../../../../../../../../../city/shared/three.js';

export const meta = { id: 'suva-handicraft-centre', name: 'Suva Curio & Handicraft Centre', storeys: 1, size: [44, 18] };
export const LENGTH = 42.2, DEPTH = 16.2;
const EAVE = 2.75, RIDGE = 7, OVER = 0.9;
const HAS_DOM = typeof document !== 'undefined';

function canvasTexture(w, h, draw) {
  if (!HAS_DOM) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function build() {
  const root = new THREE.Group(); root.name = meta.name;
  const std = (color, roughness = 0.9, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const iron = canvasTexture(256, 256, (g, w, h) => {                       // 3 m of corrugated iron, with sheet laps and rain marks
    for (let i = 0; i < 16; i++) { const f = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); f.addColorStop(0, '#8f8e89'); f.addColorStop(0.5, '#d2d0c9'); f.addColorStop(1, '#8f8e89'); g.fillStyle = f; g.fillRect(i * 16, 0, 16, h); }
    let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < 0.4 ? '120,84,52' : '60,60,58'},${0.05 + r() * 0.12})`; g.fillRect(r() * w, r() * h, 3 + r() * 10, 30 + r() * 120); }
    g.fillStyle = 'rgba(50,50,48,0.5)'; g.fillRect(0, 0, w, 3);
  });
  if (iron) iron.wrapS = iron.wrapT = THREE.RepeatWrapping;
  const M = {
    iron: std(iron ? '#ffffff' : '#b4b2ab', 0.6, { map: iron, metalness: 0.15, side: THREE.DoubleSide }), trim: std('#77756f', 0.7), wall: std('#a9a59b'), louvre: std('#2c2f30', 0.6),
    post: std('#d2a648', 0.8), door: std('#1c1a19', 1), slab: std('#94908a', 0.95), gable: std('#b9b5aa'), leaf: std('#8a6544'),
  };
  const box = (x0, x1, y0, y1, z0, z1, m, name) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; if (name) o.name = name; root.add(o); return o;
  };

  // ---- the hall: walls set back 2 m behind the posts on both long sides ----
  const L = LENGTH, zF = -2, zB = -DEPTH + 1.6;
  box(-0.3, L + 0.3, 0, 0.08, -DEPTH, 0.3, M.slab, 'floor');
  box(1.2, L - 1.2, 0, EAVE + 0.3, zB, zF, M.wall, 'hall');
  const doors = [[2.2, 4], [18.6, 21.4], [36, 39]];
  for (const [side, z, s] of [['front', zF, 1], ['back', zB, -1]]) {
    const z0 = Math.min(z, z + s * 0.06), z1 = Math.max(z, z + s * 0.06);
    box(1.3, L - 1.3, 1.95, 2.75, z0, z1, M.louvre, side + ' louvres');
    for (const [a, b] of doors) {
      box(a, b, 0.08, 2.75, Math.min(z, z + s * 0.1), Math.max(z, z + s * 0.1), M.door, side + ' doorway');
      for (const x of [a - 0.95, b + 0.05]) box(x, x + 0.9, 0.1, 2.5, Math.min(z, z + s * 0.16), Math.max(z, z + s * 0.16), M.leaf);     // the doors, folded back
    }
    for (let x = 1.3; x <= L - 1.2; x += 2.32) if (!doors.some(([a, b]) => x > a - 1 && x < b + 1)) box(x - 0.05, x + 0.05, 0.1, 2.75, z0 - 0.02, z1 + 0.02, M.trim);
    const zp = side === 'front' ? 0 : -DEPTH + 0.25;
    for (let i = 0; i <= 10; i++) { const x = 0.3 + i * (L - 0.6) / 10; box(x - 0.09, x + 0.09, 0, EAVE + 0.25, zp - 0.09, zp + 0.09, M.post, 'post'); }
  }

  // ---- the roof ----
  const x0 = -OVER, x1 = L + OVER, z0 = -DEPTH - OVER, z1 = OVER, zm = (z0 + z1) / 2, half = (z1 - z0) / 2, rise = RIDGE - EAVE;
  const hipN = 7.5, hipS = 4.2, gy = 0.62;                                    // how far the ends slope in; the south end stops at the gable, this far up
  const pos = [], uv = [], up = (z, y) => Math.hypot(half - Math.abs(z - zm), y - EAVE);
  const tri = (...P) => P.forEach(p => { pos.push(...p); });
  const long = P => { for (const p of P) uv.push(p[0] / 3, up(p[2], p[1]) / 3); tri(...P); }, end = P => { for (const p of P) uv.push(p[2] / 3, (p[1] - EAVE) / 1.5); tri(...P); };
  const A = [x0, EAVE, z1], B = [x1, EAVE, z1], C = [x1, EAVE, z0], D = [x0, EAVE, z0], N = [x0 + hipN, RIDGE, zm], S = [x1 - hipS, RIDGE, zm];
  const gv = half * (1 - gy), Gf = [x1 - hipS, EAVE + rise * gy, zm + gv], Gb = [x1 - hipS, EAVE + rise * gy, zm - gv];
  long([A, B, Gf]); long([A, Gf, S]); long([A, S, N]);
  long([D, Gb, C]); long([D, S, Gb]); long([D, N, S]);
  end([A, N, D]); end([B, C, Gb]); end([B, Gb, Gf]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
  const roof = new THREE.Mesh(geo, M.iron); roof.castShadow = roof.receiveShadow = true; roof.userData.sign = true; roof.name = 'corrugated roof'; root.add(roof);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute([...Gf, ...Gb, ...S], 3)); tg.computeVertexNormals();
  root.add(new THREE.Mesh(tg, Object.assign(M.gable, { side: THREE.DoubleSide })));
  box(N[0], S[0], RIDGE - 0.04, RIDGE + 0.1, zm - 0.2, zm + 0.2, M.trim, 'ridge');
  for (const z of [z0, z1]) box(x0, x1, EAVE - 0.16, EAVE + 0.04, z - 0.07, z + 0.07, M.trim, 'gutter');
  for (const x of [x0, x1]) box(x - 0.06, x + 0.06, EAVE - 0.16, EAVE + 0.04, z0, z1, M.trim);

  // ---- the name painted on the roof ----
  const TW = 31, TH = 3.3, paint = canvasTexture(2048, 220, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.fillStyle = '#2d4a86'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const text = 'SUVA CURIO & HANDICRAFT CENTRE'; g.font = '900 190px Poppins, Arial Black, system-ui, sans-serif';
    const k = (w - 30) / g.measureText(text).width; g.save(); g.translate(w / 2, h / 2 + 6); g.scale(k, 1); g.fillText(text, 0, 0); g.restore();
  });
  const lettering = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), std(paint ? '#ffffff' : '#2d4a86', 0.8, { map: paint, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
  const slope = Math.atan2(rise, half), v = 0.42;                             // v: how far up the slope its middle is
  lettering.position.set(22.5, EAVE + rise * v + 0.06, z1 - half * v + 0.03); lettering.rotation.x = -(Math.PI / 2 - slope);
  lettering.userData.sign = true; lettering.name = 'sign: Suva Curio & Handicraft Centre'; root.add(lettering);
  return root;
}
