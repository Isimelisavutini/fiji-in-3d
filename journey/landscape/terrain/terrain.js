/* Terrain meshes: a detailed strip along the road and a coarse surround to the horizon, coloured by height, slope and chapter. */
import * as THREE from '../vendor/three.module.min.js';
import { ROAD_END, roadY, zoneA, zoneB, sm } from '../../route/route.js';
import { fbm } from '../noise/noise.js';
import { ground, MPS, xc, SEA } from '../ground/ground.js';

export function buildTerrain(scene, small) {
  /* ---------- terrain meshes ---------- */
  const C = {
    reef: new THREE.Color('#cdbf98'), sand: new THREE.Color('#e9d9b2'), wet: new THREE.Color('#b8a47c'),
    grass: new THREE.Color('#6f8f3e'), cane: new THREE.Color('#86a24a'), cane2: new THREE.Color('#5f8236'),
    jLow: new THREE.Color('#2f5a2c'), jHigh: new THREE.Color('#1f3d22'), rock: new THREE.Color('#47433f'),
    earth: new THREE.Color('#8a5f3e'), headGrass: new THREE.Color('#7f9a4c'),
    dry: new THREE.Color('#9aa257'), lush: new THREE.Color('#557f34'), mud: new THREE.Color('#6e5c40'), bank: new THREE.Color('#4f6a33')
  };
  const tmp = new THREE.Color(), land = new THREE.Color();
  function colourAt(x, y, z, slope) {
    const u = -z / MPS, ry = roadY(u), d = x - xc(u), D = Math.abs(d), a = zoneA(u), b = zoneB(u), n = fbm(x * 0.05, z * 0.05, 3);
    const river = a * (1 - b) * Math.exp(-Math.pow((d - 40) / 24, 2));   // the inland river: muddy bed and green banks, not beach
    if (y < SEA - 0.25) tmp.copy(C.reef).lerp(C.mud, river);
    else if (y < SEA + 0.6) tmp.copy(C.wet).lerp(C.bank.clone().lerp(C.mud, 0.5), river);
    else {
      tmp.copy(C.sand);
      land.copy(C.grass);
      // meadow: patches of lusher and drier grass, so open ground is never one flat green
      const pm = fbm(x * 0.012 + 7, z * 0.012 - 3, 3);
      land.lerp(C.lush, sm(pm, 0.45, 0.7) * 0.7).lerp(C.dry, sm(0.42 - pm, 0, 0.18) * 0.6);
      if (a > 0.5 && b < 0.5 && D > 14 && D < 130 && Math.abs(d - 40) > 12) { // cane fields: whole blocks, each a little different (rows come from the ground texture)
        const blk = fbm(Math.floor(x / 38) * 1.7, Math.floor(z / 30) * 1.3, 1);
        land.lerpColors(C.cane, C.cane2, blk);
      }
      if (b > 0.5) land.copy(C.headGrass);
      // on the coast the sea side stays sand; elsewhere land greens up just above the water
      const greenUp = sm(y - SEA, 1.0, 2.6) * (d < 0 ? a + (1 - a) * sm(D, 40, 60) * 0 : 1);
      tmp.lerp(land, Math.max(greenUp, d < 0 ? 0 : sm(y - SEA, 1.0, 2.6), sm(river, 0.05, 0.35)));  // river banks are grass, not beach
      tmp.lerp(C.bank, sm(river, 0.3, 0.8) * 0.8);  // darker, lusher grass at the water's edge
      if (D > 7 && D < 13 && u > -1.6 && u < ROAD_END) tmp.lerp(C.earth, 0.25); // worn verge
      tmp.lerp(C.jLow, sm(y - ry, 6, 22));
      tmp.lerp(C.jHigh, sm(y, 90, 260));
    }
    tmp.lerp(C.rock, sm(slope, 0.36, 0.62) * sm(y - SEA, 4, 18));
    tmp.multiplyScalar((0.88 + n * 0.24) * 1.07);
    return tmp;
  }
  function makeTerrain(x0, x1, z0, z1, sx, sz, sink) {
    const g = new THREE.PlaneGeometry(x1 - x0, z0 - z1, sx, sz);
    g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, ground(x, z) - (sink ? sink(x, z) : 0)); }
    g.computeVertexNormals();
    const nr = g.attributes.normal, col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const c = colourAt(p.getX(i), p.getY(i), p.getZ(i), 1 - Math.max(0, nr.getY(i))); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, map: grain(x1 - x0, z0 - z1) }));
    m.receiveShadow = true; scene.add(m); return m;
  }
  /* fine ground grain: a tiling speckle of grass and soil (about 6 m a tile), mean brightness 1, fading with mipmaps far off */
  let grainImg = null;
  function grain(w, h) {
    if (!grainImg) {
      const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const cx = cv.getContext('2d'), im = cx.createImageData(S, S);
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
        const n = fbm(i * 0.09, j * 0.09, 4) * 0.5 + fbm(i * 0.5, j * 0.5, 2) * 0.5, blade = Math.sin(i * 1.7 + fbm(i * 0.2, j * 0.05, 2) * 6) * 0.5 + 0.5;
        const v = Math.round(255 * Math.min(1, 0.8 + n * 0.26 + blade * 0.06)), k = (j * S + i) * 4;
        im.data[k] = v; im.data[k + 1] = Math.min(255, v + 3); im.data[k + 2] = Math.max(0, v - 6); im.data[k + 3] = 255;
      }
      cx.putImageData(im, 0, 0); grainImg = cv;
    }
    const t = new THREE.CanvasTexture(grainImg); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 6, h / 6);
    t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t;
  }
  const NX0 = -420, NX1 = 420, NZ0 = 140, NZ1 = -1240;
  const nearStep = small ? 4 : 2.6;
  makeTerrain(NX0, NX1, NZ0, NZ1, Math.round((NX1 - NX0) / nearStep), Math.round((NZ0 - NZ1) / nearStep));
  makeTerrain(-7000, 7000, 3000, -9000, small ? 120 : 180, small ? 120 : 180, (x, z) => (x > NX0 && x < NX1 && z < NZ0 && z > NZ1 ? 6 : 0));
}
