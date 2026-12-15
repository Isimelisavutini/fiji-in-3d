/*
  Shared architectural 3D components and procedural canvas textures for Suva's showcase gas stations.
  Zero dynamic Three.js lights (uses crisp emissive signage, glowing under-canopy LED strips, and warm
  backlit shop glazing so framerate stays fast on phones).
*/
import * as THREE from '../../../../../../city/shared/three.js';

const IS_BROWSER = typeof document !== 'undefined';

function makeCanvasTex(w, h, draw) {
  if (!IS_BROWSER) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.1,
    ...opts,
  });
}

export function addBox(parent, w, h, d, material, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y + h / 2, z);
  if (ry) m.rotation.y = ry;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addCyl(parent, rt, rb, h, segs, material, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), material);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/* Branded fascia text banner */
export function makeFasciaMaterial({ bg = '#ffffff', text = '', sub = '', textColor = '#dc2626', accent = null, w = 512, h = 96 }) {
  const tex = makeCanvasTex(w, h, (ctx, cw, ch) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, cw, ch);
    if (accent) {
      ctx.fillStyle = accent;
      ctx.fillRect(0, ch - 12, cw, 12);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = textColor;
    ctx.font = sub ? '800 38px system-ui, -apple-system, "Segoe UI", sans-serif' : '800 50px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.fillText(text, cw / 2, sub ? ch * 0.38 : ch * 0.5);
    if (sub) {
      ctx.fillStyle = '#334155';
      ctx.font = '600 22px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillText(sub, cw / 2, ch * 0.74);
    }
  });
  return new THREE.MeshStandardMaterial({
    color: tex ? 0xffffff : bg,
    map: tex,
    emissive: tex ? 0xffffff : 0x000000,
    emissiveMap: tex,
    emissiveIntensity: tex ? 0.22 : 0,
    roughness: 0.32,
    metalness: 0.12,
  });
}

/* Tall LED digital fuel price board texture (Fiji FJD prices) */
export function makePriceBoardMaterial({ bg = '#1e293b', headerBg = '#ffffff', brand = 'TotalEnergies', brandColor = '#e11d48', emblem = 'total' }) {
  const tex = makeCanvasTex(256, 512, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Top glowing brand marquee panel
    ctx.fillStyle = headerBg;
    ctx.fillRect(10, 12, w - 20, 178);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 12, w - 20, 178);

    if (emblem === 'total') {
      // Colourful multi-arc swirl emblem inspired by Station 1 drawing
      const cx = w / 2, cy = 86;
      const arcs = [
        ['#ef4444', 0.2, 2.2, 34],
        ['#f97316', 1.6, 3.6, 30],
        ['#eab308', 2.9, 4.6, 26],
        ['#22c55e', 4.1, 5.4, 28],
        ['#0ea5e9', 5.1, 6.4, 34],
      ];
      for (const [col, a0, a1, r] of arcs) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, r, a0, a1);
        ctx.stroke();
      }
      ctx.fillStyle = brandColor;
      ctx.font = '800 28px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(brand, w / 2, 158);
    } else {
      // Winged red crest + Mobil wordmark inspired by Station 2 drawing
      const cx = w / 2, cy = 78;
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(cx - 46, cy + 10);
      ctx.quadraticCurveTo(cx - 12, cy - 36, cx + 48, cy - 18);
      ctx.quadraticCurveTo(cx + 18, cy + 4, cx + 38, cy + 26);
      ctx.quadraticCurveTo(cx - 6, cy + 16, cx - 46, cy + 10);
      ctx.fill();
      ctx.fillStyle = '#0369a1';
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Mobil', w / 2, 152);
    }

    // 3 LED price slots (FJD)
    const rows = [
      ['UNLEADED', '2.89', '#22c55e'],
      ['DIESEL', '2.52', '#facc15'],
      ['PREMIX', '2.45', '#38bdf8'],
    ];
    rows.forEach(([label, price, col], idx) => {
      const y = 212 + idx * 92;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(14, y, w - 28, 76, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 16px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, 26, y + 24);

      ctx.fillStyle = col;
      ctx.font = '800 36px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('$' + price, w - 26, y + 50);
    });
  });
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex,
    emissive: 0xffffff,
    emissiveMap: tex,
    emissiveIntensity: 0.38,
    roughness: 0.25,
    metalness: 0.15,
  });
}

/* Warm backlit convenience shop glass storefront texture */
export function makeShopGlassMaterial() {
  const tex = makeCanvasTex(512, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#334155');
    grad.addColorStop(0.35, '#475569');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Warm lit interior ceiling glow & shelves visible through glass
    ctx.fillStyle = 'rgba(254, 240, 199, 0.35)';
    ctx.fillRect(16, 18, w - 32, 22);
    for (let s = 0; s < 3; s++) {
      const sy = 110 + s * 42;
      ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.fillRect(24, sy, w - 48, 18);
      for (let k = 0; k < 14; k++) {
        ctx.fillStyle = k % 3 === 0 ? 'rgba(248, 113, 113, 0.45)' : (k % 3 === 1 ? 'rgba(56, 189, 248, 0.4)' : 'rgba(253, 224, 71, 0.42)');
        ctx.fillRect(32 + k * 32, sy - 12, 20, 14);
      }
    }
    // Mullion frames & diagonal glass reflection
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 6;
    for (let x = 0; x <= w; x += w / 4) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(w * 0.1, 0); ctx.lineTo(w * 0.28, 0); ctx.lineTo(w * 0.08, h); ctx.lineTo(0, h);
    ctx.fill();
  });
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex,
    emissive: 0xffe4b5,
    emissiveMap: tex,
    emissiveIntensity: 0.22,
    roughness: 0.14,
    metalness: 0.35,
  });
}

/* Roll-up service bay garage door texture */
export function makeGarageDoorMaterial() {
  const tex = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 22) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, y, w, 3);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, y + 3, w, 3);
    }
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  });
  return new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.5, metalness: 0.35 });
}

/* Painted white forecourt directional arrow decal */
export function addLaneArrow(parent, x, y, z, ry = 0) {
  const arrowMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85, depthWrite: false });
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1.5), arrowMat);
  shaft.rotation.x = -Math.PI / 2;
  g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.72, 3), arrowMat);
  head.rotation.x = -Math.PI / 2;
  head.position.set(0, 0.01, -0.95);
  head.scale.set(1, 1, 0.05);
  g.add(head);
  parent.add(g);
}

/* Detailed dual-sided fuel dispenser pump with screens, nozzles, hoses & yellow bollards */
export function addPumpIsland(parent, { x, z, ry = 0, accent = '#e11d48', includeBin = true, includeBollards = true }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;

  const curbMat = mat('#cbd5e1', { roughness: 0.75 });
  const bodyMat = mat('#f1f5f9', { roughness: 0.35, metalness: 0.25 });
  const darkMat = mat('#1e293b', { roughness: 0.45, metalness: 0.35 });
  const accentMat = mat(accent, { roughness: 0.3, metalness: 0.2 });
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.75, roughness: 0.2 });
  const bollardMat = mat('#eab308', { roughness: 0.35, metalness: 0.25 });
  const hoseMat = mat('#111827', { roughness: 0.8 });

  // Raised rounded concrete island pad
  addBox(g, 1.15, 0.18, 2.3, curbMat, 0, 0, 0);

  // Dispenser base, upright pillars & top canopy hood
  addBox(g, 0.78, 0.72, 0.56, darkMat, 0, 0.18, 0);
  addBox(g, 0.82, 0.16, 0.60, accentMat, 0, 0.88, 0);
  addBox(g, 0.12, 0.95, 0.48, bodyMat, -0.34, 0.96, 0);
  addBox(g, 0.12, 0.95, 0.48, bodyMat, 0.34, 0.96, 0);
  addBox(g, 0.88, 0.24, 0.58, accentMat, 0, 1.88, 0);
  addBox(g, 0.58, 0.62, 0.46, bodyMat, 0, 1.16, 0);

  // Dual glowing LCD price screens (front & back)
  addBox(g, 0.44, 0.24, 0.50, screenMat, 0, 1.44, 0);

  // Colour-coded fuel nozzles & looped black hoses
  const nozzleCols = ['#22c55e', '#facc15', '#ef4444'];
  nozzleCols.forEach((col, i) => {
    const nx = -0.14 + i * 0.14;
    addBox(g, 0.05, 0.14, 0.52, mat(col, { roughness: 0.3 }), nx, 1.18, 0);
  });
  [-0.39, 0.39].forEach(hx => {
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 6, 14, Math.PI * 1.15), hoseMat);
    hose.position.set(hx, 1.42, 0);
    hose.rotation.y = Math.PI / 2;
    hose.rotation.z = Math.PI * 0.85;
    g.add(hose);
  });

  // Yellow safety U-bollards at island ends
  if (includeBollards) {
    [-0.98, 0.98].forEach(bz => {
      addCyl(g, 0.045, 0.045, 0.72, 8, bollardMat, -0.32, 0.18, bz);
      addCyl(g, 0.045, 0.045, 0.72, 8, bollardMat, 0.32, 0.18, bz);
      addBox(g, 0.68, 0.08, 0.08, bollardMat, 0, 0.86, bz);
    });
  }

  // Island waste bin / windscreen washer cabinet
  if (includeBin) {
    addBox(g, 0.38, 0.78, 0.38, mat('#64748b', { roughness: 0.6 }), 0, 0.18, 0.68);
  }

  parent.add(g);
  return g;
}

/* Modern curved forecourt streetlamp (emissive luminaire, zero PointLight) */
export function addStreetLamp(parent, x, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  const poleMat = mat('#94a3b8', { metalness: 0.65, roughness: 0.35 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xfff7ed, emissiveIntensity: 0.65, roughness: 0.2 });
  addCyl(g, 0.07, 0.11, 5.4, 8, poleMat, 0, 0, 0);
  const arm = addBox(g, 0.09, 0.09, 1.45, poleMat, 0, 5.32, 0.68);
  arm.rotation.x = -0.14;
  addBox(g, 0.34, 0.10, 0.62, headMat, 0, 5.38, 1.32);
  parent.add(g);
}

/* Tropical Suva coconut palm */
export function addPalm(parent, x, z, height = 6.2, lean = 0.08) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunkMat = mat('#7c5a43', { roughness: 0.92 });
  const frondMat = mat('#2e6f40', { roughness: 0.78, side: THREE.DoubleSide });
  const segs = 5;
  let tx = 0, ty = 0;
  for (let i = 0; i < segs; i++) {
    const sh = height / segs;
    const r0 = 0.20 - i * 0.018;
    const r1 = 0.18 - i * 0.018;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, sh + 0.06, 7), trunkMat);
    seg.position.set(tx, ty + sh / 2, 0);
    seg.rotation.z = -lean * (i + 1) * 0.35;
    seg.castShadow = true;
    g.add(seg);
    tx += Math.sin(lean * (i + 1) * 0.35) * sh;
    ty += sh;
  }
  const crown = new THREE.Group();
  crown.position.set(tx, ty, 0);
  for (let f = 0; f < 7; f++) {
    const a = (f / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.35, 4), frondMat);
    frond.scale.set(0.32, 1, 1);
    frond.position.set(Math.cos(a) * 0.95, 0.15, Math.sin(a) * 0.95);
    frond.rotation.y = -a + Math.PI / 2;
    frond.rotation.x = 1.18;
    crown.add(frond);
  }
  g.add(crown);
  parent.add(g);
}

/* Lush green bush with vibrant red Fijian hibiscus blooms (for Hibiscus Autoport!) */
export function addHibiscusBush(parent, x, y, z, radius = 0.65, blooms = true) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const leafMat = mat('#2f7a3e', { roughness: 0.85 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.25, roughness: 0.55 });
  const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(radius, 1), leafMat);
  bush.scale.set(1.15, 0.78, 1.15);
  bush.position.y = radius * 0.55;
  g.add(bush);
  if (blooms) {
    const offsets = [[0.35, 0.65, 0.25], [-0.3, 0.72, 0.2], [0.1, 0.82, -0.28], [-0.28, 0.55, -0.25], [0.32, 0.5, -0.15]];
    for (const [bx, by, bz] of offsets) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), flowerMat);
      fl.position.set(bx * radius, by * radius, bz * radius);
      g.add(fl);
    }
  }
  parent.add(g);
}
