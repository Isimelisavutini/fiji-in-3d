/*
  The solid concrete walls along both footpaths, painted on the footpath side as a sea mural (white
  wave tops, blue water, sand, red coral and green weed), with a round steel rail on short posts.
  The mural is our own drawing in the style of the photos, not a copy of the artists' work.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { rng } from '../../../../../../../city/shared/rng.js';
import { HALF, spot, steps } from '../path.js';
import { sweep, surface, flat } from './sweep.js';

const TOP = 1.0, WALL = 0.35, TILE = 24;          // the wall's height above the road, its thickness, metres of mural before it repeats

function mural() {
  if (typeof document === 'undefined') return flat('#3f9fd4');
  const W = 3072, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), r = rng(2022), m = W / TILE;
  g.fillStyle = '#e4e6e3'; g.fillRect(0, 0, W, H);
  const water = g.createLinearGradient(0, 20, 0, H); water.addColorStop(0, '#5fb0dc'); water.addColorStop(0.45, '#2f8fcb'); water.addColorStop(1, '#4aa6d6');
  // waves whose lengths divide the tile, so the mural joins up where it repeats
  const wave = x => { const a = x / W * Math.PI * 2; return 27 + Math.sin(a * 5) * 7 + Math.sin(a * 11 + 1) * 4 + Math.sin(a * 23 + 2) * 1.5; };
  const sand = x => { const a = x / W * Math.PI * 2; return H - 13 + Math.sin(a * 7 + 2) * 4 + Math.sin(a * 17) * 2; };
  const below = (f, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, f(x)); g.lineTo(W, H); g.fill(); };
  below(wave, water); below(sand, '#e6c79a');
  g.lineCap = 'round';
  for (let i = 0; i < 17; i++) {
    const x = (i + 0.2 + r() * 0.6) * W / 17, y = sand(x) + 3, h = 42 + r() * 34, kind = r();
    if (kind < 0.6) {                                                            // branching red coral
      g.strokeStyle = kind < 0.3 ? '#c2263a' : '#a82440';
      for (let k = -2; k <= 2; k++) { g.lineWidth = 13 - Math.abs(k) * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + k * 11, y - h * 0.35, x + k * 13, y - h * (1 - Math.abs(k) * 0.14)); g.stroke(); }
    } else if (kind < 0.78) {                                                    // barrel sponge
      g.fillStyle = '#b32a30'; g.fillRect(x - 12, y - h * 0.8, 24, h * 0.8); g.beginPath(); g.ellipse(x, y - h * 0.8, 14, 5, 0, 0, 7); g.fill();
    } else {                                                                     // weed
      g.strokeStyle = '#4c9a4e'; g.lineWidth = 4;
      for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * 5, y); g.quadraticCurveTo(x + k * 6 + 9, y - h * 0.5, x + k * 10 - 3, y - h * 0.9); g.stroke(); }
    }
  }
  for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(70,70,60,' + (0.03 + r() * 0.05) + ')'; g.fillRect(r() * W, r() * H * 0.5, 2 + r() * 3, 8 + r() * 40); }   // weather streaks
  g.fillStyle = 'rgba(30,40,45,0.75)'; for (let k = 0; k < 4; k++) g.fillRect(k * W / 4, 0, 0.05 * m, H);                      // the joints between panels
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, side: THREE.DoubleSide });
}

/* side: 1 the creek side, -1 the harbour side */
export function buildParapets(root, runs) {
  const paint = mural(), wall = flat('#93a5af', 0.9), top = flat('#cfd2cf', 0.9), pipe = flat('#bfc5c8', 0.35, { metalness: 0.6 });
  let length = 0;
  for (const { side, s0, s1 } of runs) {
    const o = d => side * (HALF + d), flatAt = side * HALF;
    const inner = sweep([[o(0), 0.13], [o(0.1), TOP]], s0, s1, paint, { uv: { along: TILE }, flatAt });
    inner.userData.sign = true; inner.name = 'sea mural'; inner.castShadow = false; root.add(inner);
    root.add(sweep([[o(0.1), TOP], [o(WALL), TOP]], s0, s1, top, { flatAt }));
    root.add(sweep([[o(WALL), TOP], [o(WALL), -0.55], [o(0), -0.55]], s0, s1, wall, { flatAt }));
    for (const s of [s0, s1]) root.add(sweep([[o(0), -0.55], [o(0), 0.13], [o(0.1), TOP], [o(WALL), TOP], [o(WALL), -0.55]], s - 0.02, s + 0.02, wall, { flatAt, closed: true }));
    // the rail
    const ring = Array.from({ length: 8 }, (_, k) => [o(0.2) + Math.cos(k * Math.PI / 4) * 0.09, TOP + 0.3 + Math.sin(k * Math.PI / 4) * 0.06]);
    root.add(sweep(ring, s0, s1, pipe, { flatAt, closed: true }));
    for (const s of steps(s0 + 0.3, s1 - 0.3, 2.4)) {
      const p = spot(s, o(0.2)), post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.1), pipe); post.position.set(p.x, surface(s, flatAt) + TOP + 0.13, p.z); root.add(post);
    }
    length += s1 - s0;
  }
  return length;
}
