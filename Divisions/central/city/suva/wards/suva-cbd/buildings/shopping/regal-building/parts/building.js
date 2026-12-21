/*
  The Regal Building on Victoria Parade, Suva (the old Regal cinema), drawn from the user's pencil
  sketch of its front (Dec 2026):
    - the big semicircular arch over the middle with REGAL lettered round its band, and a second,
      smaller arch inside it with a band of small motifs and an arched window over a little ledge
    - two tall pylons either side of the arch, each with a narrow slot window and sill; the arch's
      band curves down into them
    - lower stepped wings at both ends with a recessed panel window, and a stepped parapet along
      the bottom of the upper front
    - a deep flat canopy right across the front on a thick fascia, with downlights
    - ground floor: glass double doors in the middle between stone-block piers, big shop windows
      either side, square end columns
    - the old cinema hall behind, to the back of the OpenStreetMap lot, under a low hipped roof
  The street guardrail in the sketch is already put up along the kerb by the block's site.js.

  Model frame (1 unit = 1 m): x = 0 is the Victoria Parade face (+x towards the road), the hall runs
  back to x = -D; z = 0 is the middle of the front, +z towards the Fiji Airways building. Ground y = 0.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { createHippedRoof, textTexture } from '../../../../blocks/victoria-parade-central-street/scene.js';

export const D = 39;        // lot depth (OpenStreetMap)
export const W = 17;        // frontage on Victoria Parade
export const G = 3.9;       // ground floor, to the canopy
const HALL_H = 10.5;
const ARCH = { y: 9.2, r: 4.6, band: 3.45 };   // the big arch: centre height, outer radius, inner radius of the REGAL band

const HAS_DOM = typeof document !== 'undefined';

/* colours picked from the user's street photo (Jul 2022) */
export const COL = {
  cream: 0xf1e9cc,      // the pylons, middle front and parapet
  mustard: 0xe2b85c,    // the end wings
  red: '#d2343a',       // REGAL letters, the wing stripes, the canopy line, the motifs
  redHex: 0xd2343a,
  mauve: '#8d6f69',     // the arch's outer rim, the inner arch band, window trims
  mauveHex: 0x8d6f69,
  ochre: '#d7a35a',     // the curved edges of the pylons
  ochreHex: 0xd7a35a,
  bandWhite: '#f6f5f1', // the REGAL band and the inner bay
  fascia: 0x6f645c,     // canopy fascia and the dark end columns
  tiles: 0xe4dccb,      // the tiled piers
};

/* the stone blocks on the piers either side of the doors */
function ashlar() {
  const m = new THREE.MeshStandardMaterial({ color: 0xd7cdb6, roughness: 0.85 });
  if (!HAS_DOM) return m;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e4dccb'; ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(120,110,95,0.45)'; ctx.lineWidth = 2;
  for (let r = 0; r < 4; r++) {
    const y = r * 32; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
    for (let x = (r % 2) * 32; x <= 128; x += 64) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  m.map = t; m.color.set(0xffffff); return m;
}

/* the arch's face: REGAL round the band and the row of motifs on the inner arch, on a see-through canvas */
function archFace(cream, ink, part) {
  const S = 1024, c = HAS_DOM ? document.createElement('canvas') : null;
  if (!c) return new THREE.MeshStandardMaterial({ color: cream, transparent: true, opacity: 0 });
  c.width = S; c.height = S / 2;
  const ctx = c.getContext('2d'), cx = S / 2, cy = S / 2, k = (S / 2) / ARCH.r;   // pixels per metre
  ctx.clearRect(0, 0, S, S / 2);
  // REGAL, letter by letter round the band, reading left to right over the top
  if (part === 'letters') {
  // the band: white, with a thick mauve-brown rim outside and a thin ochre edge inside (as in the photo)
  const arc = (r, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 2 * Math.PI); ctx.stroke(); };
  arc((ARCH.r + ARCH.band) / 2 * k, (ARCH.r - ARCH.band) * k, COL.bandWhite);
  arc((ARCH.r - 0.14) * k, 0.28 * k, COL.mauve);
  arc((ARCH.band + 0.07) * k, 0.14 * k, COL.ochre);
  const letters = 'REGAL', rMid = ((ARCH.r + ARCH.band) / 2 - 0.1) * k, fs = (ARCH.r - ARCH.band) * k * 0.72;
  ctx.fillStyle = ink; ctx.font = `800 ${fs}px Inter, 'Helvetica Neue', Arial, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const spread = 1.45;   // radians the word covers
  for (let i = 0; i < letters.length; i++) {
    const a = -Math.PI / 2 - spread / 2 + spread * (i / (letters.length - 1));
    ctx.save(); ctx.translate(cx + Math.cos(a) * rMid, cy + Math.sin(a) * rMid); ctx.rotate(a + Math.PI / 2);
    ctx.fillText(letters[i], 0, 0); ctx.restore();
  }
  } else {
  // the inner arch's band of small motifs
  const r2 = 2.55 * k;
  ctx.strokeStyle = COL.mauve; ctx.lineWidth = 0.4 * k; ctx.beginPath(); ctx.arc(cx, cy, r2, Math.PI, 2 * Math.PI); ctx.stroke();
  ctx.fillStyle = COL.red;
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + Math.PI * (i / 12);
    const x = cx + Math.cos(a) * r2, y = cy + Math.sin(a) * r2;
    ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 8, y); ctx.closePath(); ctx.fill();
  }
  }
  const t = textTexture(c);
  return new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.4, roughness: 0.6 });
}

/* a flat shape (in the front's z-y plane) given thickness from x0 to x1 */
function slab(shape, x0, x1, mat) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false, curveSegments: 32 });
  g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);   // shape x -> -z ... see below
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}

export function buildRegal(group) {
  const cream = new THREE.MeshStandardMaterial({ color: COL.cream, roughness: 0.66 });
  const mustard = new THREE.MeshStandardMaterial({ color: COL.mustard, roughness: 0.66 });
  const red = new THREE.MeshStandardMaterial({ color: COL.redHex, roughness: 0.5 });
  const mauve = new THREE.MeshStandardMaterial({ color: COL.mauveHex, roughness: 0.6 });
  const ochre = new THREE.MeshStandardMaterial({ color: COL.ochreHex, roughness: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f1ec, roughness: 0.6 });
  const fascia = new THREE.MeshStandardMaterial({ color: COL.fascia, roughness: 0.6 });
  const slotGlass = new THREE.MeshPhysicalMaterial({ color: 0x4f6b7c, roughness: 0.1, metalness: 0.25 });
  // clear shop glass (the user asked for clear glass), with lit shops behind it
  const shopGlass = new THREE.MeshPhysicalMaterial({ color: 0xdfeef2, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
  const shopWall = new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.8, emissive: 0xfff1d6, emissiveIntensity: 0.35 });
  const shopFloor = new THREE.MeshStandardMaterial({ color: 0xc9bfae, roughness: 0.6 });
  const shopCeil = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e0, emissiveIntensity: 0.6 });
  const fitting = new THREE.MeshStandardMaterial({ color: 0x7a5a3e, roughness: 0.7 });
  const shade = new THREE.MeshStandardMaterial({ color: 0xd8cdb2, roughness: 0.72 });
  const soffit = new THREE.MeshStandardMaterial({ color: 0x8a8178, roughness: 0.8 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x24313a, roughness: 0.12, metalness: 0.2 });
  const frame = new THREE.MeshStandardMaterial({ color: 0x3f474f, roughness: 0.5, metalness: 0.4 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffe9a8, emissiveIntensity: 0.4 });
  const blocks = ashlar();

  const box = (x0, x1, y0, y1, z0, z1, mat, name) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = m.receiveShadow = true;
    if (name) m.name = name; group.add(m); return m;
  };
  const hw = W / 2;
  // ExtrudeGeometry turned by rotateY(PI/2) maps the shape's x to -z: draw shapes with x = -z
  const sh = pts => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y))); return s; };

  // ---- the hall behind the front, to the back of the lot ----
  const SHOP = 6.5;   // depth of the shops behind the glass
  box(-D, -SHOP, 0, HALL_H, -hw, hw, cream, 'Regal hall');
  box(-SHOP, -1.2, G + 0.35, HALL_H, -hw, hw, cream);
  // the shops behind the clear glass: lit back wall, floor, ceiling, side walls and a few counters
  box(-SHOP - 0.05, -SHOP + 0.1, 0, G, -hw + 0.3, hw - 0.3, shopWall);
  box(-SHOP, -1.0, 0, 0.05, -hw + 0.3, hw - 0.3, shopFloor);
  box(-SHOP, -1.0, G - 0.12, G + 0.35, -hw + 0.3, hw - 0.3, shopCeil);
  box(-SHOP, -1.0, 0, G, -hw, -hw + 0.3, cream); box(-SHOP, -1.0, 0, G, hw - 0.3, hw, cream);
  for (const s of [-1, 1]) {
    box(-SHOP, -1.0, 0, G, s * 2.8 - 0.1, s * 2.8 + 0.1, cream);                 // walls between the foyer and the shops
    box(-4.2, -3.2, 0, 1.0, s * 5.4 - 1.6, s * 5.4 + 1.6, fitting);              // counters
    box(-SHOP + 0.15, -SHOP + 0.6, 0.3, 2.4, s * 5.4 - 2.2, s * 5.4 + 2.2, fitting); // shelves on the back wall
  }
  const roof = createHippedRoof(D - 1.2, W + 0.4, 2.2, roofMat); roof.position.set((-D - 1.2) / 2, HALL_H, 0); group.add(roof);

  // ---- ground floor ----

  for (const s of [-1, 1]) {
    box(-1.0, -0.2, 0, G, s * 2.05 - 0.75, s * 2.05 + 0.75, blocks, 'Stone-block pier');      // piers by the doors
    box(-1.0, -0.85, 0.45, G - 0.3, s > 0 ? 2.8 : -7.9, s > 0 ? 7.9 : -2.8, shopGlass);           // shop windows
    for (const z of [3.8, 5.85, 7.9]) box(-0.9, -0.75, 0.45, G - 0.3, s * z - 0.06, s * z + 0.06, frame);
    box(-0.9, -0.75, 2.85, 2.97, s > 0 ? 2.8 : -7.9, s > 0 ? 7.9 : -2.8, frame);             // transom
    box(-1.0, -0.6, 0, 0.45, s > 0 ? 2.8 : -7.9, s > 0 ? 7.9 : -2.8, blocks);                 // stall riser
    box(-0.8, 0.2, 0, G, s * 8.15 - 0.35, s * 8.15 + 0.35, fascia, 'End column');
  }
  box(-1.0, -0.9, 0.05, 2.9, -1.3, 1.3, shopGlass, 'Regal doors');
  for (const z of [-1.3, -0.65, 0, 0.65, 1.3]) box(-0.9, -0.75, 0.05, 2.9, z - 0.05, z + 0.05, frame);
  box(-0.9, -0.75, 2.9, 3.05, -1.35, 1.35, frame);
  box(-1.0, -0.95, 3.05, G - 0.3, -1.3, 1.3, shopGlass);

  // ---- the canopy right across the front ----
  box(-1.2, 3.2, G - 0.1, G + 0.35, -hw - 0.6, hw + 0.6, soffit, 'Regal canopy');
  box(2.95, 3.35, G - 0.35, G + 0.55, -hw - 0.6, hw + 0.6, fascia);        // thick grey-brown fascia
  box(3.35, 3.38, G + 0.12, G + 0.24, -hw - 0.6, hw + 0.6, red);           // its red line
  box(3.35, 3.38, G - 0.3, G - 0.26, -hw - 0.6, hw + 0.6, white);          // and the thin white line below
  box(2.6, 3.0, G + 0.35, G + 0.55, -hw - 0.6, hw + 0.6, fascia);          // its top step
  for (const z of [-6, -2, 2, 6]) box(1.6, 1.9, G - 0.14, G - 0.1, z - 0.15, z + 0.15, lamp);

  // ---- the upper front ----
  const y0 = G + 0.35;
  box(-1.2, 0.1, y0, y0 + 1.2, -hw, hw, cream, 'Stepped parapet');                         // base band
  box(-1.2, 0.35, y0, y0 + 1.55, -2.6, 2.6, cream);                                         // raised middle step
  box(0.1, 0.25, y0 + 1.05, y0 + 1.2, -hw, -2.6, shade); box(0.1, 0.25, y0 + 1.05, y0 + 1.2, 2.6, hw, shade);   // ledges

  for (const s of [-1, 1]) {
    // stepped end wings with a recessed panel window
    box(-1.2, -0.1, y0 + 1.2, 8.4, s * 6.1 - (s > 0 ? 0 : 2.4), s * 6.1 + (s > 0 ? 2.4 : 0), mustard, 'Side wing');
    box(-1.2, -0.3, 8.4, 8.9, s > 0 ? 6.1 : -7.7, s > 0 ? 7.7 : -6.1, mustard);
    box(-0.1, 0.0, 7.75, 8.05, s * 6.1 - (s > 0 ? 0 : 2.4), s * 6.1 + (s > 0 ? 2.4 : 0), red);   // red stripe
    box(-0.1, 0.0, 7.55, 7.62, s * 6.1 - (s > 0 ? 0 : 2.4), s * 6.1 + (s > 0 ? 2.4 : 0), red);
    box(-0.12, 0.02, 5.9, 7.3, s * 7.3 - 0.85, s * 7.3 + 0.85, mauve);                       // panel frame
    box(-0.05, 0.06, 6.05, 7.15, s * 7.3 - 0.65, s * 7.3 + 0.65, cream);                      // its cream infill
    // the tall pylons with their slot windows and sills
    box(-1.2, 0.3, y0, 10.4, s * 4.6 - 1.5, s * 4.6 + 1.5, cream, 'Pylon');
    box(0.25, 0.36, 7.9, 9.7, s * 4.6 - 0.24, s * 4.6 + 0.24, slotGlass);
    box(0.25, 0.5, 7.75, 7.9, s * 4.6 - 0.4, s * 4.6 + 0.4, shade);
  }

  // the big arch: a half disc on its own wall, standing behind the pylons
  const N = 40, ring = (r0, r1, from = 0, to = Math.PI) => {
    const p = [];
    for (let i = 0; i <= N; i++) { const a = from + (to - from) * i / N; p.push([Math.cos(a) * r1, ARCH.y + Math.sin(a) * r1]); }
    for (let i = N; i >= 0; i--) { const a = from + (to - from) * i / N; p.push([Math.cos(a) * r0, ARCH.y + Math.sin(a) * r0]); }
    return sh(p);
  };
  const half = r => { const p = [[r, y0]]; for (let i = 0; i <= N; i++) { const a = Math.PI * i / N; p.push([Math.cos(a) * r, ARCH.y + Math.sin(a) * r]); } p.push([-r, y0]); return sh(p); };
  group.add(Object.assign(slab(half(ARCH.r), -1.2, -0.3, cream), { name: 'Regal arch' }));
  // its REGAL band stands proud and runs down into the pylons
  group.add(slab(ring(ARCH.band, ARCH.r), -0.3, 0.42, ochre));
  // the inner arch, set back, with its thin band and the little arched window on a ledge
  group.add(slab(half(ARCH.band - 0.05), -0.3, -0.22, white));
  group.add(slab(ring(2.35, 2.75), -0.3, -0.15, mauve));
  const win = [[0.55, 6.4]]; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; win.push([Math.cos(a) * 0.55, 7.75 + Math.sin(a) * 0.55]); } win.push([-0.55, 6.4]);
  group.add(slab(sh(win), -0.3, -0.18, glass));
  { // mauve trim round the window's arched head
    const t = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; t.push([Math.cos(a) * 0.75, 7.75 + Math.sin(a) * 0.75]); }
    for (let i = 16; i >= 0; i--) { const a = Math.PI * i / 16; t.push([Math.cos(a) * 0.55, 7.75 + Math.sin(a) * 0.55]); }
    group.add(slab(sh(t), -0.3, -0.12, mauve));
  }
  box(-0.2, -0.12, 6.4, 8.25, -0.04, 0.04, white); box(-0.2, -0.12, 7.4, 7.48, -0.55, 0.55, white);
  box(-0.3, 0.3, 6.15, 6.4, -1.0, 1.0, cream);                                              // ledge
  // the lettering and motifs on the front of the band
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2 * ARCH.r, ARCH.r), archFace('#f0e8d4', COL.red, 'letters'));
  face.rotation.y = Math.PI / 2; face.position.set(0.44, ARCH.y + ARCH.r / 2, 0); face.name = 'REGAL lettering';
  group.add(face);
  // the motifs on the inner arch's band
  const motifs = new THREE.Mesh(new THREE.PlaneGeometry(2 * ARCH.r, ARCH.r), archFace('#f0e8d4', COL.red, 'motifs'));
  motifs.rotation.y = Math.PI / 2; motifs.position.set(-0.13, ARCH.y + ARCH.r / 2, 0); group.add(motifs);

  return { materials: { wall: cream, roof: roofMat }, signMats: [] };
}
