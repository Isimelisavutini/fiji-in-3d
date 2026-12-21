/*
  The YWCA building (now De Vos on the Park) beside Sukuna Park, Suva, drawn from the user's four
  pencil sketches of the real building (Dec 2026):
    north side (Perspectives 02 and 03)  the two tall concrete stair and lift towers with a strip of
                windows between them, the taller east block with its ribbon windows, and the long wing:
                ribbon windows under sloping awnings, then two storeys of framed loggias on top
    west end   (Perspective 01)  a plain wall with slot windows and a stack of balconies with sloping
                slabs behind one tall fin
    east end   (Perspective 04)  a blank wall of poured concrete over the recessed corner entrance,
                its square column and wrap-around steps, with balconies beyond it
    south side  (the edges of 01 and 04)  ribbon windows under long bands with hooked brackets, and
                the two top storeys standing out over them
  The sketches do not show the south side whole, nor any measurements: those are estimates.

  Model frame (1 unit = 1 m): the origin is the middle of the lot, +x towards Regal Lane, +z towards
  Sukuna Park, ground at y = 0. Each side is drawn in its own frame, seen from outside: x runs left
  to right along the wall, z comes out of it.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { signBoard } from '../../../../../../../../../../city/shared/sign.js';

export const X0 = -24, X1 = 24, ZN = -9, ZS = 14;   // the outside walls
export const G = 4.2, F = 3.2;                      // ground floor, upper floors
export const WING = G + 5 * F, EAST = G + 6 * F;    // roof of the long wing (20.2 m) and of the east block (23.4 m)
export const TOP = EAST + 3.4;                      // top of the taller tower
const SPLIT = 5;                                    // the wing is west of this x, the east block east of it
const LOGGIA = 1.4, OVER = 1.2;                     // how deep the north loggias are, how far the top storeys stand out to the south

const HAS_DOM = typeof document !== 'undefined';

/* painted concrete with rain streaks, darker under the top edge */
function stained() {
  const m = new THREE.MeshStandardMaterial({ color: 0xdedbd2, roughness: 0.92 });
  if (!HAS_DOM) return m;
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d'); let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#dedbd2'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 260; i++) {
    const x = r() * 256, y = Math.floor(r() * 7) * 73, h = 30 + r() * 150, w = 1 + r() * 7;
    const f = g.createLinearGradient(0, y, 0, y + h);
    f.addColorStop(0, `rgba(82,80,74,${0.05 + r() * 0.16})`); f.addColorStop(1, 'rgba(82,80,74,0)');
    g.fillStyle = f; g.fillRect(x, y, w, h);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  m.map = t; m.color.set(0xffffff);
  return m;
}

export function buildYwcaBuilding(root) {
  const std = (color, roughness = 0.85, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const M = {
    wall: std(0xdedbd2), stain: stained(), shade: std(0xbdb9ae), joint: std(0x8f8c83), dark: std(0x3b3d3f),
    awning: std(0x4a6f93, 0.6, { metalness: 0.15 }), frame: std(0xe9e8e3, 0.6), rail: std(0x34383b, 0.6),
    paving: std(0xb1aca1, 0.95), roof: std(0x9b9a95, 0.95),
    glass: std(0x26333c, 0.18, { metalness: 0.3 }),
    lit: std(0x31404a, 0.2, { metalness: 0.25, emissive: 0xffd89a, emissiveIntensity: 0 }),
  };

  /* a box by its extents; stained boxes keep their texture, so they stay out of the merged meshes */
  const span = (g, x0, x1, y0, y1, z0, z1, mat, name) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.castShadow = m.receiveShadow = true; if (name) m.name = name;
    if (mat === M.stain) {                           // streaks at one size, however wide the wall
      m.userData.sign = true;
      const uv = m.geometry.attributes.uv, ku = Math.max(x1 - x0, z1 - z0) / 7, kv = (y1 - y0) / 22;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ku, uv.getY(i) * kv);
    }
    g.add(m); return m;
  };
  /* one side of the building, seen from outside */
  const side = (name, x, z, yaw) => { const g = new THREE.Group(); g.name = name; g.position.set(x, 0, z); g.rotation.y = yaw; root.add(g); return g; };
  /* a sloping sheet: its top edge on the wall at y, its bottom edge `out` metres away from it */
  const slope = (g, x0, x1, y, drop, out, z, mat, t = 0.1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, Math.hypot(drop, out), t), mat);
    m.position.set((x0 + x1) / 2, y - drop / 2, z + out / 2); m.rotation.x = -Math.atan2(out, drop);
    m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  let pane = 0;
  /* a window: glass with a frame and mullions about every `every` metres */
  const windows = (g, x0, x1, y0, y1, z, every = 1.3) => {
    const n = Math.max(1, Math.round((x1 - x0) / every)), w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) span(g, x0 + i * w, x0 + (i + 1) * w, y0, y1, z, z + 0.05, (pane++ * 7) % 11 < 4 ? M.lit : M.glass);
    for (let i = 0; i <= n; i++) span(g, x0 + i * w - 0.04, x0 + i * w + 0.04, y0, y1, z, z + 0.11, M.frame);
    span(g, x0, x1, y0 - 0.08, y0, z, z + 0.14, M.frame); span(g, x0, x1, y1 - 0.06, y1, z, z + 0.12, M.frame);
    span(g, x0, x1, y0 + (y1 - y0) * 0.66, y0 + (y1 - y0) * 0.66 + 0.05, z, z + 0.1, M.frame);
  };
  /* the lines left between concrete pours, two to a storey */
  const joints = (g, x0, x1, y0, y1, z) => {
    for (let y = G; y < y1 - 0.3; y += F) for (const at of [y, y + 0.9]) if (at > y0 + 0.2 && at < y1 - 0.2) span(g, x0, x1, at - 0.03, at + 0.03, z, z + 0.05, M.joint);
  };
  const level = n => G + (n - 1) * F;                // floor of upper storey n (1 is the first above the ground)

  // ---- the solid blocks ----
  span(root, X0 + 0.02, SPLIT, 0, level(4), ZN, ZS, M.wall, 'YWCA long wing');
  span(root, X0 + 0.02, SPLIT, level(4), WING, ZN + LOGGIA, ZS, M.wall, 'YWCA long wing, top storeys');
  span(root, SPLIT, X1 - 3.4, 0, G, ZN, ZS, M.wall, 'YWCA east block, ground floor');
  span(root, X1 - 3.4, X1 - 0.02, 0, G, ZN, ZS - 7, M.wall);                      // set back at the corner entrance
  span(root, SPLIT, X1 - 0.02, G, EAST, ZN, ZS, M.wall, 'YWCA east block');
  span(root, X0 - 0.15, SPLIT, WING, WING + 0.35, ZN - 0.15, ZS + OVER + 0.1, M.roof);   // roofs and their edges
  span(root, SPLIT - 0.15, X1 + 0.15, EAST, EAST + 0.4, ZN - 0.2, ZS + 0.2, M.roof);
  span(root, SPLIT + 3, X1 - 5, EAST + 0.4, EAST + 2.6, 0, 8, M.shade, 'plant room');
  for (let x = X0 + 5; x < SPLIT - 1; x += 5.8) {                                    // the little sloping roof lights along the wing
    const w = slope(root, x - 1.1, x + 1.1, WING + 1.5, 1.2, 2.6, ZN + 0.4, M.shade, 0.14); w.name = 'roof light';
    span(root, x - 1.1, x + 1.1, WING + 0.3, WING + 1.45, ZN + 0.3, ZN + 0.42, M.glass);
  }

  // ---- north side: seen from the lane, the east block is on the left ----
  {
    const g = side('YWCA north side', 0, ZN, Math.PI);
    span(g, -24, -23.3, 0, EAST + 0.2, 0, 0.9, M.wall);                               // the end fin
    for (let n = 1; n <= 6; n++) {                                                    // east block: ribbon windows and awnings
      const y = level(n);
      windows(g, -23.3, -15, y + 0.95, y + 2.6, 0.02);
      slope(g, -23.3, -15, y + 3.25, 0.95, 0.75, 0.02, M.awning);
      span(g, -23.3, -15, y + 0.05, y + 0.8, 0, 0.12, M.shade);
    }
    span(g, -15, -12, 0, EAST + 2.2, 0, 1.7, M.stain, 'YWCA stair tower'); joints(g, -15.02, -11.98, 0, EAST + 2.2, 1.7);
    span(g, -12, -9.5, EAST, EAST + 1.7, -1, 0.3, M.shade);                           // the strip between the towers
    for (let n = 1; n <= 6; n++) { windows(g, -11.9, -9.6, level(n) + 0.8, level(n) + 2.75, 0.3, 0.8); span(g, -12, -9.5, level(n) - 0.35, level(n) + 0.75, 0, 0.42, M.wall); }
    span(g, -12, -9.5, 0, EAST, 0, 0.28, M.shade);
    span(g, -9.5, -5, 0, TOP - 1.5, 0, 2.4, M.stain, 'YWCA lift tower'); joints(g, -9.52, -4.98, 0, TOP - 1.5, 2.4);
    span(g, -9.2, -5.3, TOP - 1.5, TOP - 0.3, 0, 1.7, M.dark);                        // the dark opening under its cap
    for (const x of [-9.5, -5.3]) span(g, x, x + 0.3, TOP - 1.5, TOP - 0.3, 0, 2.4, M.wall);
    span(g, -9.7, -4.8, TOP - 0.3, TOP, -0.2, 2.6, M.wall);
    // the long wing: a tall first storey, two storeys of ribbon windows under awnings
    windows(g, -4.7, 0.6, G - 0.4, level(2) - 0.6, 0.02, 0.9);
    slope(g, -4.9, 0.8, level(2) + 0.35, 0.9, 0.8, 0.02, M.awning);
    for (const n of [2, 3]) {
      windows(g, -4.7, 23.2, level(n) + 0.75, level(n) + 2.5, 0.02);
      slope(g, -4.9, 23.4, level(n + 1) + 0.2, 1.1, 0.95, 0.02, M.awning);
    }
    span(g, 1.4, 3.4, 0, level(2), 0, 0.9, M.stain);                                  // the round-shouldered pier beside the annex
    span(g, 23.4, 24, 0, WING, 0, 0.2, M.wall);
    // two storeys of loggias: columns, slabs and parapets in front of set-back windows
    const bay = 28.6 / 5;
    for (let i = 0; i <= 5; i++) { const x = Math.min(23.55, -4.6 + i * bay); span(g, x - 0.22, x + 0.22, level(4), WING, -0.45, 0.1, M.wall); }
    for (const n of [4, 5]) {
      const y = level(n);
      span(g, -5, 24, y - 0.15, y + 0.1, -LOGGIA, 0.05, M.wall);
      span(g, -5, 24, y + 0.5, y + 1.15, -0.2, -0.02, M.wall);
      for (let i = 0; i < 5; i++) {
        windows(g, -4.3 + i * bay, -5 + (i + 1) * bay, y + 0.3, y + 2.6, -LOGGIA + 0.02, 1.2);
        if (i % 2 === 0) span(g, -4.3 + i * bay, -2.4 + i * bay, y + 0.1, y + 2.9, -LOGGIA, -LOGGIA + 0.16, M.shade);   // the solid panels
      }
    }
    // the flat canopy and doors under the towers
    span(g, -22.8, -3.6, 3.35, 3.65, 0, 4.4, M.dark, 'YWCA north canopy');
    span(g, -22.8, -3.6, 3.65, 3.75, 0, 4.3, M.shade);
    for (const x of [-21.75, -16.25, -5.25]) span(g, x - 0.14, x + 0.14, 0, 3.35, 3.9, 4.18, M.wall);
    windows(g, -22.6, -15.6, 0.7, 2.9, 0.02, 1.4); windows(g, -11.8, -9.7, 0.1, 2.9, 0.3, 1.05);
    span(g, -22.8, -3.6, 0, 0.12, 0, 2, M.paving);                                     // the landing at the doors
    // the low solid annex in front of the wing, with its sloping shoulder
    span(g, 3.4, 23.4, 0, 5.4, 0, 3, M.stain, 'YWCA annex'); span(g, 3.2, 23.6, 5.4, 5.65, 0, 3.2, M.shade);
    windows(g, 5, 8.4, 2.2, 4.3, 3, 0.85);
  }

  // ---- south side: over the park ----
  {
    const g = side('YWCA south side', 0, ZS, 0);
    for (const n of [1, 2, 3]) {
      const y = level(n);
      windows(g, -23.2, 23.2, y + 0.8, y + 2.45, 0.02);
      slope(g, -23.6, 23.6, y + 0.65, 0.95, 0.45, 0.02, M.wall, 0.14);
      for (const x of [-23.4, -8, 8, 23.4]) {                                         // the hooked brackets
        const h = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 6, 12, Math.PI), M.rail); h.position.set(x, y + 2.3, 0.35); h.rotation.y = Math.PI / 2; g.add(h);
        span(g, x - 0.05, x + 0.05, y + 1.2, y + 2.3, 0.74, 0.86, M.rail);
      }
    }
    for (const [x0, x1, last] of [[-24, 5, 5], [5, 24, 6]]) {                         // the top storeys stand out, their fronts panelled
      span(g, x0, x1, level(4) - 0.25, last === 5 ? WING : EAST, 0, OVER, M.wall);
      for (let n = 4; n <= last; n++) { windows(g, x0 + 0.5, x1 - 0.5, level(n) + 1.2, level(n) + 2.6, OVER, 1.5); span(g, x0 + 0.2, x1 - 0.2, level(n) + 0.05, level(n) + 1.05, OVER, OVER + 0.18, M.shade); }
      for (let x = x0 + 0.2; x <= x1; x += (x1 - x0 - 0.4) / 6) span(g, x - 0.12, x + 0.12, level(4) - 0.25, last === 5 ? WING : EAST, OVER, OVER + 0.26, M.wall);
    }
    windows(g, -22.5, 14, 0.6, 3.1, 0.02, 1.5);
    for (let x = -22.8; x < 16; x += 6.1) span(g, x - 0.2, x + 0.2, 0, G, 0, 0.35, M.wall);
  }

  // ---- west end: over Stinson Parade ----
  const balconies = (g, x0, x1, fin, floors, top) => {
    for (let n = 1; n <= floors; n++) {
      const y = level(n);
      windows(g, x0 + 0.2, x1 - 0.2, y + 0.15, y + 2.55, 0.02, 1.2);
      const slab = slope(g, x0, x1, y + 0.05, 0.5, 1.9, 0, M.wall, 0.16); slab.name = 'balcony slab';
      span(g, x0, x1, y, y + 0.12, 0, 1.9, M.wall);
      span(g, x0, x1, y + 0.75, y + 1.1, 1.72, 1.9, M.wall);                          // the rail beam, dark behind it
      span(g, x0 + 0.05, x1 - 0.05, y + 0.12, y + 0.75, 1.78, 1.82, M.rail);
      for (const x of [x0, x1 - 0.12]) span(g, x, x + 0.12, y + 0.12, y + 1.1, 0, 1.85, M.wall);
    }
    slope(g, x0, x1, top + 0.15, 0.45, 2.1, 0, M.wall, 0.16);
    if (fin !== null) span(g, fin - 0.55, fin + 0.55, 0, top + 0.6, 1.92, 2.5, M.wall, 'balcony fin');
  };
  {
    const g = side('YWCA west end', X0, (ZN + ZS) / 2, -Math.PI / 2), z = v => v - (ZN + ZS) / 2;   // local x of a model z
    span(g, z(ZN), z(2.6), 0, WING, 0, 0.35, M.stain, 'YWCA west wall'); joints(g, z(ZN), z(2.6), 0, WING, 0.35);
    span(g, z(-5.4), z(-4.1), 0, WING, 0.35, 0.5, M.shade);
    for (let n = 1; n <= 5; n++) for (const a of [-8.5, 1.1]) windows(g, z(a), z(a + 1.1), level(n) + 0.5, level(n) + 2.8, 0.36, 1.1);
    balconies(g, z(2.9), z(9.9), z(7.4), 5, WING);
    span(g, z(10.1), z(ZS + OVER), 0, WING, 0, 0.3, M.wall);
    for (let n = 1; n <= 5; n++) windows(g, z(11), z(12.6), level(n) + 1.1, level(n) + 2.4, 0.31, 0.8);
    windows(g, z(3), z(9.8), 0.3, 3, 0.02, 1.4);
  }

  // ---- east end: over Regal Lane, with the corner entrance ----
  {
    const g = side('YWCA east end', X1, (ZN + ZS) / 2, Math.PI / 2), s = v => (ZN + ZS) / 2 - v;
    span(g, s(ZS), s(1.6), G, EAST, 0, 0.35, M.stain, 'YWCA east wall'); joints(g, s(ZS), s(1.6), G, EAST, 0.35);
    balconies(g, s(1.4), s(-5.4), null, 6, EAST);
    span(g, s(-5.6), s(ZN), 0, EAST, 0, 0.25, M.wall);
    for (let n = 1; n <= 6; n++) windows(g, s(-6.4), s(-7.9), level(n) + 0.9, level(n) + 2.5, 0.26, 0.75);
    span(g, s(ZS + 0.25), s(1.4), G - 0.65, G, -3.4, 0.55, M.wall, 'YWCA entrance beam');
    span(g, s(ZS - 0.05), s(ZS - 0.95), 0, G - 0.6, -0.75, 0.15, M.wall, 'YWCA corner column');
    windows(g, s(ZS - 0.3), s(ZS - 6.8), 0.65, G - 0.75, -3.4, 1.25);                  // the glazed entrance, set back
    windows(g, s(ZS - 6.9) - 0.1, s(1.6), 0.65, G - 0.75, 0.02, 1.4);
    // the steps, wrapping the corner
    for (let k = 0; k < 4; k++) {
      const o = 0.35 + (3 - k) * 0.38;
      span(g, s(ZS + Math.min(o, 1.4)), s(6.2), k * 0.15, (k + 1) * 0.15, -3.4, o + 0.6, M.paving);
    }
    const sign = signBoard(g, 'DE VOS ON THE PARK', 4.6, 1.15, s(8.2), G - 0.75, 0.68, 0, '#24475f', '#ffffff'); sign.name = 'sign: De Vos on the Park';
    signBoard(g, 'YWCA BUILDING', 3.2, 0.7, s(3.6), G - 0.6, 0.66, 0, '#ffffff', '#24475f');
  }

  return M;
}
