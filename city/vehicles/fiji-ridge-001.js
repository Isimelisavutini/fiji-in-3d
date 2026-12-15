/*
  FIJI RIDGE 001 — Electric 4x4 Expedition SUV (4.82 m long, 2.08 m wide, 2.28 m tall,
  2.96 m wheelbase on all-terrain off-road tyres).

  Features deep ocean-teal metallic bodywork with Fijian Masi/Tapa geometric livery,
  matte black wheel arches/bumpers/rockers, brushed silver skid plate with recovery shackles,
  full-width front LED bar and hexagonal cyan projector headlights, rear wrap-around red LED
  lightbar, "FIJI 001" plates, raised right-side A-pillar air snorkel, roof expedition rack
  with 340W solar panel, spare wheel, recovery board, dual RotopaX cans, roof LED lightbar,
  gunmetal off-road rims with cyan brake calipers, and luxury black/walnut/gold RHD interior.
*/
import * as THREE from '../shared/three.js';
import { mergeGeometries, toCreasedNormals } from '../vendor/BufferGeometryUtils.js';
import { group } from '../shared/parts.js';
import { mat, C } from '../shared/materials.js';

export const meta = { id: 'fiji-ridge-001', name: 'Fiji Ridge 001', length: 4.82 };

const HALF = 0.98;                      // half the main body width
const WB = [1.48, -1.48];               // front and rear axle (z)
const R = 0.44;                         // wheel radius (all-terrain expedition tyre)

const clamp01 = t => Math.max(0, Math.min(1, t));

/* subtle tumblehome above the beltline */
function bend(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setX(i, p.getX(i) * (1 - 0.09 * clamp01((y - 1.32) / 0.64)));
  }
  return geo;
}

/* extrude a side profile ([z, y] points or Shape) across x0..x1 */
function prism(pts, x0, x1, bevel = 0, curveSegments = 16, bevelSegments = 4) {
  const shape = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: x1 - x0 - 2 * bevel,
    curveSegments,
    steps: 1,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(x1 - bevel, 0, 0);
  return geo;
}

/* extrude a front/rear face outline ([x, y] points or Shape) along z */
function plaque(pts, z, depth = 0.03, bevel = 0) {
  const shape = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10
  }).translate(0, 0, z - depth / 2);
}

function boxGeo(w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const geo = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  return geo.translate(x, y, z);
}

const tidy = geo => {
  for (const k of Object.keys(geo.attributes)) if (k !== 'position') geo.deleteAttribute(k);
  return geo.index ? geo.toNonIndexed() : geo;
};

/* bend, merge and add one material's parts with smooth/creased shading */
function add(g, geos, material, crease = 0.36, cast = true) {
  if (!geos.length) return null;
  const merged = mergeGeometries(geos.map(geo => bend(tidy(geo))));
  const m = new THREE.Mesh(toCreasedNormals(merged, crease), material);
  m.castShadow = cast;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

/* lower SUV body profile with wheel-arch cutouts */
function suvBodyShape() {
  const s = new THREE.Shape(), ar = 0.56, low = 0.42, a = Math.asin((R - low) / ar);
  s.moveTo(-2.32, low);
  s.lineTo(WB[1] - ar * Math.cos(a), low);
  s.absarc(WB[1], R, ar, Math.PI + a, -a, true);
  s.lineTo(WB[0] - ar * Math.cos(a), low);
  s.absarc(WB[0], R, ar, Math.PI + a, -a, true);
  s.lineTo(2.26, low);
  s.quadraticCurveTo(2.38, low, 2.40, 0.56);       // front lower bumper transition
  s.lineTo(2.41, 1.14);                            // upright expedition nose
  s.quadraticCurveTo(2.39, 1.30, 2.18, 1.34);      // bonnet leading edge
  s.lineTo(1.02, 1.36);                            // muscular flat bonnet
  s.lineTo(-2.26, 1.36);                           // straight expedition beltline
  s.quadraticCurveTo(-2.38, 1.36, -2.38, 1.24);    // rear tailgate shoulder
  s.lineTo(-2.38, 0.56);
  s.quadraticCurveTo(-2.38, low, -2.32, low);
  return s;
}

/* procedural Fijian Masi / Tapa geometric livery texture (Node-safe) */
function makeMasiSideMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshPhysicalMaterial({
      color: '#1a5c72',
      metalness: 0.48,
      roughness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    });
  }
  const w = 512, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#175468');
  grad.addColorStop(0.5, '#1d677e');
  grad.addColorStop(1, '#124354');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tile = 32;
  for (let col = 0; col < 16; col++) {
    for (let row = 0; row < 8; row++) {
      const x = col * tile, y = row * tile;
      const alpha = col >= 8 ? 0.34 : 0.14;
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = `rgba(138, 224, 240, ${alpha})`;
      ctx.fillStyle = `rgba(10, 38, 49, ${alpha * 0.8})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(0, 0, tile, tile);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tile * 0.5, tile * 0.5);
      ctx.lineTo(0, tile);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tile, 0);
      ctx.lineTo(tile * 0.5, tile * 0.5);
      ctx.lineTo(tile, tile);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshPhysicalMaterial({
    map,
    metalness: 0.48,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
}

/* procedural "FIJI 001" expedition number plate (Node-safe) */
function makePlateMaterial() {
  if (typeof document === 'undefined') return mat('#0e1216', 'satin');
  const w = 512, h = 144;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0e1216';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = '#e5e7eb';
  ctx.font = 'bold 74px "Inter", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FIJI 001', w * 0.44, h * 0.54);

  const cx = w * 0.84, cy = h * 0.52;
  ctx.fillStyle = '#22c55e';
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(ang) * 14, cy + Math.sin(ang) * 14, 11, 7, ang, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#dcfce7';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0.15 });
}

/* procedural 340W roof solar panel texture (Node-safe) */
function makeSolarMaterial() {
  if (typeof document === 'undefined') return mat('#0d2238', 'metal');
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#091624';
  ctx.fillRect(0, 0, 256, 256);
  const cols = 6, rows = 8, cw = 256 / cols, ch = 256 / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      ctx.fillStyle = (i + j) % 2 === 0 ? '#0d2238' : '#0a1c30';
      ctx.fillRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4);
      ctx.strokeStyle = 'rgba(120, 195, 235, 0.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshPhysicalMaterial({ map, metalness: 0.65, roughness: 0.15, clearcoat: 0.9 });
}

/* chunky lathe-profiled all-terrain tyre */
function makeOffroadTyreGeo() {
  const pts = [
    new THREE.Vector2(0.255, -0.15),
    new THREE.Vector2(0.355, -0.16),
    new THREE.Vector2(0.415, -0.15),
    new THREE.Vector2(0.434, -0.118),
    new THREE.Vector2(R,     -0.078),
    new THREE.Vector2(R,      0.078),
    new THREE.Vector2(0.434,  0.118),
    new THREE.Vector2(0.415,  0.15),
    new THREE.Vector2(0.355,  0.16),
    new THREE.Vector2(0.255,  0.15)
  ];
  return new THREE.LatheGeometry(pts, 28).rotateZ(Math.PI / 2);
}

/* 6-spoke gunmetal beadlock wheel with cyan brake caliper */
function wheel(g, x, z, side, rimMat, tyreMat, darkMat, rotorMat, caliperMat, cyanMat) {
  const caliper = new THREE.Mesh(
    boxGeo(0.068, 0.14, 0.095, x - side * 0.03, R + 0.025, z + (z > 0 ? -0.13 : 0.13)),
    caliperMat
  );
  caliper.castShadow = true;
  g.add(caliper);

  const t = new THREE.Mesh(makeOffroadTyreGeo(), tyreMat);
  t.position.set(x, R, z);
  t.castShadow = true;
  t.receiveShadow = true;
  t.userData.keep = true;

  const parts = [], dark = [], accents = [];
  dark.push(new THREE.CylinderGeometry(0.258, 0.258, 0.29, 20).rotateZ(Math.PI / 2));
  for (const s of [-1, 1]) {
    parts.push(new THREE.TorusGeometry(0.254, 0.02, 6, 24).rotateY(Math.PI / 2).translate(s * 0.146, 0, 0));
    parts.push(new THREE.CylinderGeometry(0.068, 0.075, 0.028, 16).rotateZ(Math.PI / 2).translate(s * 0.146, 0, 0));
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      parts.push(boxGeo(0.026, 0.195, 0.046, s * 0.144, Math.cos(a) * 0.152, Math.sin(a) * 0.152, a));
      if (s === side) {
        accents.push(
          new THREE.CylinderGeometry(0.011, 0.011, 0.018, 8)
            .rotateZ(Math.PI / 2)
            .translate(s * 0.156, Math.cos(a) * 0.044, Math.sin(a) * 0.044)
        );
      }
    }
  }

  const tidyW = p => {
    for (const k of Object.keys(p.attributes)) if (k !== 'position' && k !== 'normal') p.deleteAttribute(k);
    return p.index ? p.toNonIndexed() : p;
  };

  t.add(new THREE.Mesh(mergeGeometries(parts.map(tidyW)), rimMat));
  t.add(new THREE.Mesh(mergeGeometries(dark.map(tidyW)), darkMat));
  if (accents.length) t.add(new THREE.Mesh(mergeGeometries(accents.map(tidyW)), cyanMat));

  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.185, 0.024, 22).rotateZ(Math.PI / 2).translate(-side * 0.025, 0, 0),
    rotorMat
  );
  t.add(rotor);

  g.add(t);
  g.userData.wheels.push(t);
}

export function build() {
  const g = group(meta.name);
  g.userData.wheels = [];
  g.userData.wheelRadius = R;

  // Materials matching FIJI RIDGE 001 coastal expedition spec
  const paint = new THREE.MeshPhysicalMaterial({
    color: '#1a5c72',
    metalness: 0.52,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const masiSideMat = makeMasiSideMaterial();
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#102028',
    metalness: 0.08,
    roughness: 0.06,
    transmission: 0.34,
    transparent: true,
    opacity: 0.80,
    ior: 1.5
  });

  const trim = mat('#15181c', 'satin');
  const silver = mat('#cbd5e1', 'metal');
  const cyanLed = mat('#67e8f9', 'emissive');
  const headlight = mat('#e0f7ff', 'emissive');
  const brake = mat('#ef4444', 'emissive');
  const amber = mat('#f59e0b', 'emissive');
  const ink = mat('#0e1114');
  const leather = mat('#161618', 'satin');
  const walnut = mat('#5c3317', 'satin');
  const gold = mat('#d4af37', 'metal');
  const rotopaxTeal = mat('#0e7490', 'satin');
  const recoveryTan = mat('#c29b61', 'satin');
  const rotorMat = mat('#aeb4ba', 'metal');
  const caliperMat = mat('#22d3ee', 'metal');
  const rimMat = mat('#334155', 'metal');
  const plateMat = makePlateMaterial();
  const solarMat = makeSolarMaterial();

  const PAINT = [], TRIM = [], GLASS = [], SILVER = [], CYAN = [], LAMP = [], BRAKE = [], AMBER = [];
  const INK = [], LEATHER = [], WALNUT = [], GOLD = [], ROTOPAX = [], RECOVERY = [];

  // Main lower SUV body & sculpted bonnet
  PAINT.push(prism(suvBodyShape(), -HALF, HALF, 0.055));
  PAINT.push(prism([[2.24, 1.34], [1.06, 1.36], [1.14, 1.44], [2.14, 1.40]], -0.56, 0.56, 0.04));

  // Full-length SUV glasshouse & flat expedition roof (z: 1.04 front windscreen to -2.26 rear)
  GLASS.push(prism([[1.06, 1.35], [0.46, 1.94], [-2.06, 1.94], [-2.26, 1.35]], -0.90, 0.90, 0.02));
  PAINT.push(prism([[0.52, 1.92], [-2.10, 1.92], [-2.16, 1.98], [0.44, 1.98]], -0.88, 0.88, 0.02));

  // Rear tailgate window frame & upper spoiler
  PAINT.push(boxGeo(1.74, 0.56, 0.06, 0, 1.64, -2.28));
  GLASS.push(boxGeo(1.36, 0.38, 0.08, 0, 1.66, -2.29));
  TRIM.push(boxGeo(1.72, 0.07, 0.16, 0, 1.96, -2.18));

  // Dark inner wheel-arch wells
  for (const z of WB) {
    INK.push(new THREE.CylinderGeometry(0.54, 0.54, 1.76, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(0, R, z));
  }

  // Luxury black/walnut/gold RHD interior (visible through tinted glass)
  LEATHER.push(boxGeo(1.60, 0.28, 0.48, 0, 1.30, 0.78));               // dashboard
  WALNUT.push(boxGeo(1.56, 0.08, 0.10, 0, 1.36, 0.58));                // burled walnut dash fascia
  GOLD.push(boxGeo(0.38, 0.14, 0.03, 0, 1.44, 0.56, -0.15));           // center infotainment frame
  // RHD steering wheel (right side = -x when facing +z)
  WALNUT.push(new THREE.TorusGeometry(0.165, 0.024, 8, 20).rotateX(0.35).translate(-0.42, 1.44, 0.46));
  GOLD.push(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12).rotateX(Math.PI / 2).translate(-0.42, 1.44, 0.46));
  // Front & rear quilted leather seats
  for (const sx of [-0.42, 0.42]) {
    LEATHER.push(boxGeo(0.48, 0.58, 0.14, sx, 1.40, -0.06, -0.14));
    LEATHER.push(boxGeo(0.22, 0.17, 0.10, sx, 1.74, -0.12, -0.10));
  }
  LEATHER.push(boxGeo(1.48, 0.54, 0.16, 0, 1.40, -1.04, -0.14));

  // Side pillars, fender flares, rockers, mirrors & handles
  for (const s of [-1, 1]) {
    const xo = s * 0.915, side = (pts, list) => list.push(prism(pts, xo - 0.014, xo + 0.014));
    // A, B, C and D pillars
    side([[1.06, 1.35], [0.94, 1.35], [0.36, 1.94], [0.48, 1.94]], PAINT);
    side([[0.04, 1.35], [-0.12, 1.35], [-0.12, 1.93], [0.04, 1.93]], TRIM);
    side([[-0.98, 1.35], [-1.14, 1.35], [-1.14, 1.93], [-0.98, 1.93]], TRIM);
    side([[-1.94, 1.35], [-2.18, 1.35], [-2.08, 1.93], [-1.86, 1.93]], PAINT);

    // Chunky matte black off-road fender flares
    for (const z of WB) {
      TRIM.push(new THREE.TorusGeometry(0.56, 0.062, 8, 24, Math.PI + 0.46).rotateZ(-0.23).rotateY(Math.PI / 2).translate(s * 0.97, R, z));
    }

    // Heavy-duty side rock sliders / running boards
    TRIM.push(boxGeo(0.18, 0.06, 1.96, s * 1.04, 0.39, 0.0));
    SILVER.push(boxGeo(0.03, 0.04, 1.90, s * 1.13, 0.39, 0.0));

    // Door shut lines & flush black expedition handles
    for (const z of [0.98, -0.04, -1.06]) {
      INK.push(boxGeo(0.014, 0.88, 0.014, s * 0.985, 0.90, z));
    }
    for (const z of [0.16, -0.78]) TRIM.push(boxGeo(0.036, 0.045, 0.20, s * 0.995, 1.18, z));

    // Expedition side mirrors with amber LED turn strips
    TRIM.push(boxGeo(0.14, 0.06, 0.10, s * 0.98, 1.44, 0.72));
    PAINT.push(boxGeo(0.24, 0.16, 0.12, s * 1.10, 1.48, 0.70, 0, s * 0.1));
    AMBER.push(boxGeo(0.16, 0.02, 0.02, s * 1.12, 1.45, 0.765, 0, s * 0.1));

    // Hexagonal cyan projector headlights + front fog lamps
    TRIM.push(boxGeo(0.38, 0.18, 0.08, s * 0.72, 1.12, 2.40));
    LAMP.push(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 6).rotateX(Math.PI / 2).translate(s * 0.76, 1.12, 2.44));
    CYAN.push(new THREE.TorusGeometry(0.068, 0.012, 6, 6).translate(s * 0.76, 1.12, 2.445));
    LAMP.push(boxGeo(0.16, 0.065, 0.02, s * 0.72, 0.66, 2.46));

    // Recovery shackles on front bumper
    CYAN.push(new THREE.TorusGeometry(0.052, 0.016, 6, 12).rotateX(Math.PI / 2).translate(s * 0.42, 0.56, 2.48));
  }

  // Raised right-side A-pillar air snorkel (right side = -x)
  TRIM.push(new THREE.CylinderGeometry(0.048, 0.052, 0.76, 12).rotateX(-0.56).translate(-0.98, 1.62, 0.68));
  TRIM.push(boxGeo(0.12, 0.11, 0.16, -0.98, 1.95, 0.44));
  INK.push(boxGeo(0.08, 0.07, 0.03, -0.98, 1.95, 0.525));

  // Front grille, full-width cyan-white LED bar, bumper & brushed silver skid plate
  INK.push(boxGeo(1.06, 0.30, 0.06, 0, 1.06, 2.41));
  CYAN.push(boxGeo(1.88, 0.042, 0.03, 0, 1.24, 2.44));                 // signature full-width front LED bar
  TRIM.push(boxGeo(1.98, 0.24, 0.14, 0, 0.64, 2.42));                  // matte black off-road front bumper
  SILVER.push(boxGeo(1.06, 0.10, 0.18, 0, 0.44, 2.38, 0.38));          // brushed silver skid plate

  // Rear wrap-around red LED lightbar & heavy-duty rear bumper
  BRAKE.push(boxGeo(1.86, 0.075, 0.04, 0, 1.20, -2.39));
  BRAKE.push(boxGeo(0.04, 0.075, 0.22, -0.96, 1.20, -2.30));
  BRAKE.push(boxGeo(0.04, 0.075, 0.22,  0.96, 1.20, -2.30));
  TRIM.push(boxGeo(1.98, 0.24, 0.14, 0, 0.58, -2.41));
  SILVER.push(boxGeo(0.96, 0.08, 0.14, 0, 0.44, -2.38, -0.32));

  // Roof Expedition Rack (frame rails, crossbars, front LED lightbar, RotopaX cans, recovery board)
  for (const s of [-1, 1]) {
    TRIM.push(boxGeo(0.055, 0.07, 2.34, s * 0.76, 2.04, -0.82));       // longitudinal rack rails
    for (const z of [0.22, -0.78, -1.82]) {
      TRIM.push(boxGeo(0.05, 0.09, 0.08, s * 0.76, 1.99, z));          // rack stanchions
    }
  }
  for (const z of [0.32, -0.22, -0.82, -1.42, -1.96]) {
    TRIM.push(boxGeo(1.56, 0.04, 0.05, 0, 2.04, z));                   // crossbars
  }
  // Roof forward LED lightbar
  TRIM.push(boxGeo(1.32, 0.08, 0.09, 0, 2.09, 0.34));
  LAMP.push(boxGeo(1.24, 0.045, 0.03, 0, 2.09, 0.39));
  // Dual teal RotopaX cans on left side of rack
  ROTOPAX.push(boxGeo(0.32, 0.09, 0.44, 0.46, 2.09, -0.46));
  ROTOPAX.push(boxGeo(0.32, 0.09, 0.44, 0.46, 2.09, -0.98));
  // Tan off-road recovery traction board on right side of rack
  RECOVERY.push(boxGeo(0.34, 0.05, 1.02, -0.46, 2.08, -0.72));

  // Merge & add geometry groups
  add(g, PAINT, paint);
  add(g, GLASS, glass, 0.36, false);
  add(g, TRIM, trim);
  add(g, SILVER, silver);
  add(g, CYAN, cyanLed, 0.36, false);
  add(g, LAMP, headlight, 0.36, false);
  add(g, BRAKE, brake, 0.36, false);
  add(g, AMBER, amber, 0.36, false);
  add(g, INK, ink);
  add(g, LEATHER, leather);
  add(g, WALNUT, walnut);
  add(g, GOLD, gold);
  add(g, ROTOPAX, rotopaxTeal);
  add(g, RECOVERY, recoveryTan);

  // Side Masi livery decorative panels (overlaid cleanly on both flanks)
  for (const s of [-1, 1]) {
    const masiPanel = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 0.68), masiSideMat);
    masiPanel.position.set(s * (HALF + 0.004), 0.96, -0.52);
    masiPanel.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    g.add(masiPanel);
  }

  // 340W roof solar panel
  const solarPanel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.03, 0.92), solarMat);
  solarPanel.position.set(0, 2.075, -0.18);
  solarPanel.castShadow = true;
  g.add(solarPanel);

  // Roof-mounted full-size spare wheel at rear of expedition rack
  const tyreMat = mat(C.tyre);
  const spare = new THREE.Mesh(makeOffroadTyreGeo(), tyreMat);
  spare.rotation.z = Math.PI / 2;
  spare.position.set(0, 2.16, -1.56);
  spare.scale.set(0.84, 0.84, 0.84);
  spare.castShadow = true;
  g.add(spare);

  // Front & rear "FIJI 001" expedition number plates
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.14), plateMat);
  frontPlate.position.set(0, 0.64, 2.495);
  g.add(frontPlate);

  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.14), plateMat);
  rearPlate.position.set(0, 0.58, -2.485);
  rearPlate.rotation.y = Math.PI;
  g.add(rearPlate);

  // Four off-road all-terrain wheels with gunmetal rims & cyan brake calipers
  const rimDark = mat('#1e293b', 'satin');
  for (const z of WB) {
    for (const s of [-1, 1]) {
      wheel(g, s * 0.88, z, s, rimMat, tyreMat, rimDark, rotorMat, caliperMat, caliperMat);
    }
  }

  return g;
}
