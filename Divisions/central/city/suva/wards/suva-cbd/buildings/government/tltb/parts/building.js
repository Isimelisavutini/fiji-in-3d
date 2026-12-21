/*
  The TLTB building itself, ported line for line from sections 7 and 8 of the user's pasted three.js
  scene (Dec 2026): the bevelled porte-cochère with its LED downlights, teal columns, arched TLTB sign,
  bronze plaque and no-entry disc; then the L-shaped massing: the glass curtain-wall tower with the
  stepped crown and TLTB letters, saffron edge band and lightning mast, the dark two-storey corner
  window box and the ten maroon sun blades, the saffron stair/lift core, Wing A on Victoria Parade with
  its maroon louvre bands and checkerboard level 4, Wing B on Thurston Street with three rows of ribbon
  windows, maroon frieze and checkerboard level 4, rooftop chillers and the inner courtyard apron.

  Coordinates are the scene's own (1 unit = 1 m, +x east, +z south, the Victoria Parade front faces -x,
  footpath level WALK_Y = 0.16). site.js scales and places the whole group on the real lot.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { materials } from './textures.js';

export const WALK_Y = 0.16;

const addBox = (parent, w, h, d, x, y, z, mat) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
};

export function buildTltbBuilding(g) {
  const mats = materials();
    /* ── 7. EXACT BEVELED PORTE-COCHÈRE + ARCHED 'TLTB' SIGN ──────────── */
    // Outer fascia rim: x [-9.4..-3.6], z [-2.8..7.8], y [4.25..4.65]
    addBox(g, 5.8, 0.4, 10.6, -6.5, 4.45, 2.5, mats.canopyFascia);
  
    // Custom 3D truncated inverted frustum beveled soffit (sloping ~38° inward down to y=3.48)
    const bevGeo = new THREE.BufferGeometry();
    const ox0 = -9.4, ox1 = -3.6, oz0 = -2.8, oz1 = 7.8, oy = 4.25;
    const ix0 = -7.9, ix1 = -3.6, iz0 = -1.5, iz1 = 6.5, iy = 3.48;
    const verts = new Float32Array([
      // Bottom flat inner soffit
      ix0, iy, iz0,  ix1, iy, iz0,  ix1, iy, iz1,
      ix0, iy, iz0,  ix1, iy, iz1,  ix0, iy, iz1,
      // Front West bevel face
      ox0, oy, oz0,  ix0, iy, iz0,  ix0, iy, iz1,
      ox0, oy, oz0,  ix0, iy, iz1,  ox0, oy, oz1,
      // North bevel face
      ox0, oy, oz0,  ox1, oy, oz0,  ix1, iy, iz0,
      ox0, oy, oz0,  ix1, iy, iz0,  ix0, iy, iz0,
      // South bevel face
      ox0, oy, oz1,  ix0, iy, iz1,  ix1, iy, iz1,
      ox0, oy, oz1,  ix1, iy, iz1,  ox1, oy, oz1
    ]);
    bevGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    bevGeo.computeVertexNormals();
    const bevelMesh = new THREE.Mesh(bevGeo, mats.canopySoffit);
    bevelMesh.castShadow = true; bevelMesh.receiveShadow = true;
    g.add(bevelMesh);
  
    // 4 recessed warm-LED downlights flush in flat inner soffit
    [[-6.8, -0.2], [-6.8, 5.0], [-4.8, -0.2], [-4.8, 5.0]].forEach(([lx, lz]) => {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 14), mats.ledDisc);
      disc.position.set(lx, 3.475, lz); g.add(disc);
    });
  
    // 4 thick round dark teal columns SET WELL BACK under flat inner soffit
    [[-7.0, -0.7], [-7.0, 5.5], [-4.2, -0.7], [-4.2, 5.5]].forEach(([cx, cz]) => {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.18, 16), mats.canopyFascia);
      plinth.position.set(cx, WALK_Y + 0.09, cz); g.add(plinth);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 3.34, 18), mats.teal);
      col.position.set(cx, WALK_Y + 1.67, cz); col.castShadow = true; col.receiveShadow = true; g.add(col);
    });
  
    // EXACT Arched-Top Extruded 'TLTB' Canopy Sign (width 6.0m, edge h=1.72m, center arch h=2.18m)
    const archShape = new THREE.Shape();
    archShape.moveTo(-3.0, 0);
    archShape.lineTo(3.0, 0);
    archShape.lineTo(3.0, 1.72);
    archShape.quadraticCurveTo(0, 2.64, -3.0, 1.72);
    archShape.closePath();
    const archGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.29, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    const posAttr = archGeo.attributes.position;
    const uvs = [];
    for (let i = 0; i < posAttr.count; i++) {
      uvs.push((posAttr.getX(i) + 3.0) / 6.0, posAttr.getY(i) / 2.25);
    }
    archGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const canopySignMesh = new THREE.Mesh(archGeo, [mats.canopySign, mats.canopySignEdge]);
    // Rotate so front face faces West (-X) directly toward Victoria Parade
    canopySignMesh.rotation.y = -Math.PI / 2;
    canopySignMesh.position.set(-8.86, 4.65, 2.7);
    canopySignMesh.castShadow = true;
    g.add(canopySignMesh);
  
    // Bronze wall plaque right of canopy + small circular red-ringed sign (image_897683)
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.48, 1.85), mats.plaque);
    plaque.position.set(-3.76, 2.65, 7.65); g.add(plaque);
    const smallSign = new THREE.Mesh(new THREE.CircleGeometry(0.22, 18), mats.noEntry);
    smallSign.position.set(-4.3, 2.6, 8.6); smallSign.rotation.y = -Math.PI / 2; g.add(smallSign);
  
    /* ── 8. L-SHAPED TLTB BUILDING MASSING ────────────────────────────── */
    // Central Glass Curtain Wall Tower
    addBox(g, 7.0, 18.44, 8.5, -0.1, WALK_Y + 9.22, 2.75, mats.cream);
    const cwFront = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 13.95), mats.curtainFront);
    cwFront.position.set(-3.63, 11.62, 2.75); cwFront.rotation.y = -Math.PI / 2; g.add(cwFront);
    const cwNorth = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 13.95), mats.curtainSide);
    cwNorth.position.set(-2.0, 11.62, -1.53); cwNorth.rotation.y = Math.PI; g.add(cwNorth);
    // Stepped cream crown parapet + raised 3D TLTB lettering
    addBox(g, 6.4, 3.0, 7.9, -0.1, 20.1, 2.75, mats.cream);
        const cSignW = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.32, 3.8), mats.crown);
    cSignW.position.set(-3.35, 20.0, 2.75); g.add(cSignW);
    // Saffron-yellow right edge band + lightning rod mast with two triple-ring clamps
    addBox(g, 0.85, 16.0, 0.85, -3.3, 12.6, 7.15, mats.yellow);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.1, 17.5, 10), mats.whiteMetal);
    mast.position.set(-3.8, 16.2, 7.35); mast.castShadow = true; g.add(mast);
    [12.0, 16.5].forEach(ry => {
      const clamp = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 8, 14), mats.whiteMetal);
      clamp.rotation.x = Math.PI / 2; clamp.position.set(-3.8, ry, 7.35); g.add(clamp);
    });
  
    // 2-Storey Dark Corner Window Box directly beneath bottom brise-soleil blade (image_897683)
    addBox(g, 3.1, 5.86, 3.0, -2.65, WALK_Y + 2.93, 9.9, mats.darkGlass);
    [1.8, 3.2, 4.6, 5.95].forEach(my => {
      addBox(g, 3.18, 0.07, 3.08, -2.65, my, 9.9, mats.mullion);
    });
  
    // 10-Blade Maroon Brise-Soleil wrapping the SW corner
    addBox(g, 3.2, 13.4, 3.2, -2.6, 12.8, 9.9, mats.darkGlass);
    for (let i = 0; i < 10; i++) {
      const fy = 6.2 + i * 1.44;
      addBox(g, 3.85, 0.18, 3.85, -2.6, fy, 9.95, mats.maroon);
      addBox(g, 3.78, 0.07, 3.78, -2.6, fy + 0.11, 9.95, mats.finSlab);
    }
  
    // Saffron-Yellow Vertical Stair/Lift Core (z=11.4, x=-2.0..3.4, to y=21.3)
    addBox(g, 5.4, 21.14, 5.2, 0.7, WALK_Y + 10.57, 8.8, mats.yellow);
    [16.6, 12.4, 9.8, 4.6].forEach((wy, idx) => {
      const h = (idx === 0 || idx === 3) ? 3.8 : 0.9;
      addBox(g, 0.6, h, 0.18, 0.7, wy, 11.42, mats.darkGlass);
    });
  
    // Wing A (North Wing, Victoria Parade)
    addBox(g, 11.4, 10.34, 23.5, 2.5, WALK_Y + 5.17, -13.25, mats.cream);
    [5.5, 8.6].forEach(ly => {
      addBox(g, 0.52, 1.9, 16.0, -3.4, ly, -12.0, mats.maroon);
      addBox(g, 0.8, 0.14, 16.4, -3.5, ly + 1.0, -12.0, mats.cream);
      for (let fz = -19.5; fz <= -4.5; fz += 0.9) addBox(g, 0.62, 1.84, 0.07, -3.52, ly, fz, mats.maroon);
    });
    // Wall-mounted split AC condenser left of canopy (image_89763f)
    addBox(g, 0.42, 0.62, 0.92, -3.45, 2.8, -5.2, mats.acUnit);
    // Wing A Level 4 Cantilevered Checkerboard Box
    addBox(g, 13.0, 3.8, 24.4, 1.7, 12.4, -13.25, mats.charcoal);
    const waW = new THREE.Mesh(new THREE.PlaneGeometry(24.4, 3.8), mats.checkerLong);
    waW.position.set(-4.82, 12.4, -13.25); waW.rotation.y = -Math.PI / 2; g.add(waW);
    const waN = new THREE.Mesh(new THREE.PlaneGeometry(13.0, 3.8), mats.checkerShort);
    waN.position.set(1.7, 12.4, -25.47); waN.rotation.y = Math.PI; g.add(waN);
    addBox(g, 12.4, 0.22, 23.6, 1.7, 14.4, -13.25, mats.roof);
  
    // Wing B (East Wing, Thurston St / Gladstone Rd)
    addBox(g, 20.1, 10.34, 9.9, 13.45, WALK_Y + 5.17, 6.45, mats.cream);
    addBox(g, 20.4, 0.42, 10.2, 13.45, 10.3, 6.45, mats.maroon);
    [2.3, 5.5, 8.6].forEach((ry, i) => {
      const rS = new THREE.Mesh(new THREE.PlaneGeometry(18.8, 1.56), mats.ribbonLong);
      rS.position.set(13.45, ry, 11.43); g.add(rS);
      const rN = new THREE.Mesh(new THREE.PlaneGeometry(18.8, 1.56), mats.ribbonLong);
      rN.position.set(13.45, ry, 1.47); rN.rotation.y = Math.PI; g.add(rN);
      addBox(g, 19.2, 0.12, 0.46, 13.45, ry + 0.85, 11.62, mats.cream);
      if (i > 0) {
        const rE = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.56), mats.ribbonShort);
        rE.position.set(23.53, ry, 6.45); rE.rotation.y = Math.PI / 2; g.add(rE);
      }
    });
    // Wing B Level 4 Cantilevered Box
    addBox(g, 21.8, 3.8, 11.5, 14.3, 12.4, 7.25, mats.charcoal);
    const wbS = new THREE.Mesh(new THREE.PlaneGeometry(21.8, 3.8), mats.checkerLong);
    wbS.position.set(14.3, 12.4, 13.02); g.add(wbS);
    const wbE = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 3.8), mats.checkerShort);
    wbE.position.set(25.22, 12.4, 7.25); wbE.rotation.y = Math.PI / 2; g.add(wbE);
    addBox(g, 21.2, 0.22, 10.8, 14.3, 14.4, 7.25, mats.roof);
  
    // Rooftop mechanical chillers & inner courtyard apron
    addBox(g, 2.8, 1.4, 3.4, 1.8, 15.2, -13.0, mats.acUnit);
    addBox(g, 3.2, 1.35, 2.4, 14.0, 15.18, 7.2, mats.acUnit);
    addBox(g, 22.0, 0.04, 24.0, 15.0, WALK_Y + 0.02, -11.0, mats.courtyard);
  
  return g;
}

/*
  Not in the scene: Wing A carried on north by `extra` scene metres, so the building reaches its north
  fence by the Mobil station as in the aerial photos (Isimeli, 21 Dec 2026). The same parts as the
  scene's Wing A: cream walls, the two maroon louvre bands with fins on the street front, the
  checkerboard level 4 box and roof, ribbon windows on the new north end.
*/
export function extendWingANorth(g, extra) {
  if (!(extra > 0.1)) return g;
  const mats = materials(), z1 = -25.0, z0 = z1 - extra, zc = (z0 + z1) / 2, n = -25.47 - extra;
  addBox(g, 11.4, 10.34, extra, 2.5, WALK_Y + 5.17, zc, mats.cream);
  [5.5, 8.6].forEach(ly => {
    addBox(g, 0.52, 1.9, extra, -3.4, ly, zc, mats.maroon);
    addBox(g, 0.8, 0.14, extra, -3.5, ly + 1.0, zc, mats.cream);
    for (let fz = z1 - 0.45; fz > z0 + 0.3; fz -= 0.9) addBox(g, 0.62, 1.84, 0.07, -3.52, ly, fz, mats.maroon);
  });
  [2.3, 5.5, 8.6].forEach(ry => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 1.56), mats.ribbonShort);
    r.position.set(2.5, ry, z0 - 0.01); r.rotation.y = Math.PI; g.add(r);
  });
  addBox(g, 13.0, 3.8, extra, 1.7, 12.4, -25.45 - extra / 2, mats.charcoal);
  const w = new THREE.Mesh(new THREE.PlaneGeometry(extra, 3.8), mats.checkerShort);
  w.position.set(-4.82, 12.4, -25.45 - extra / 2); w.rotation.y = -Math.PI / 2; g.add(w);
  const nf = new THREE.Mesh(new THREE.PlaneGeometry(13.0, 3.8), mats.checkerShort);
  nf.position.set(1.7, 12.4, n); nf.rotation.y = Math.PI; g.add(nf);
  addBox(g, 12.4, 0.22, extra, 1.7, 14.4, -25.45 - extra / 2, mats.roof);
  return g;
}
