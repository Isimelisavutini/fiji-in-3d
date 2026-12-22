/*
  The deck: two lanes of asphalt with its lines, raised concrete footpaths and kerbs, the concrete
  expansion joints at each end, and under it the slab, four beams, two piers and the end walls.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import { asphaltTexture, worldUV } from '../../../../../../../city/graphics/textures.js';
import { LENGTH, HALF_ROAD, HALF } from '../path.js';
import { sweep, rect, stand, surface, std, flat } from './sweep.js';

const PIERS = [0.34, 0.68], SLAB = -0.4, BEAM = -1.35, SEA = -0.62;      // the piers stop at the water: the sea is drawn first, so anything lower would show through it
const beams = [-6, -2, 2, 6];

export function buildDeck(root, look) {
  const M = { concrete: flat('#a5a29a', 0.95), kerb: flat('#8b8982', 0.95), steel: std('#8b9fab', 0.8), dark: flat('#33363a'), line: flat('#e8e8e2', 0.85), joint: flat('#b9b5ab', 0.95) };
  const asphalt = std(look.roads.asphalt, 0.95), tex = asphaltTexture(); if (look.roads.textures && tex) asphalt.map = tex;
  const road = sweep([[-HALF_ROAD, 0.06], [0, 0.06], [HALF_ROAD, 0.06]], 0, LENGTH, asphalt); worldUV(road.geometry, 8);
  road.name = 'bridge asphalt'; road.userData.sign = true; road.castShadow = false; root.add(road);     // sign: keeps its own texture when batched
  for (const k of [1, -1]) {
    root.add(sweep([[k * HALF_ROAD, 0.05], [k * HALF_ROAD, 0.15], [k * (HALF_ROAD + 0.25), 0.15]], 0, LENGTH, M.kerb));
    root.add(sweep([[k * (HALF_ROAD + 0.25), 0.15], [k * HALF, 0.15]], 0, LENGTH, M.concrete));
    root.add(sweep([[k * (HALF_ROAD - 0.46), 0.075], [k * (HALF_ROAD - 0.34), 0.075]], 0.8, LENGTH - 0.8, M.line));
    for (let s = 6; s < LENGTH; s += 6) root.add(sweep([[k * (HALF_ROAD + 0.02), 0.156], [k * HALF, 0.156]], s, s + 0.04, M.dark));   // footpath bay joints
  }
  for (let s = 3; s + 3 < LENGTH; s += 8) root.add(sweep([[-0.07, 0.076], [0.07, 0.076]], s, s + 3, M.line));
  for (const s of [0.1, LENGTH - 1.1]) {
    root.add(sweep([[-HALF_ROAD, 0.07], [HALF_ROAD, 0.07]], s, s + 1, M.joint));
    root.add(sweep([[-HALF_ROAD, 0.08], [HALF_ROAD, 0.08]], s + 0.46, s + 0.54, M.dark));
  }
  // underneath
  root.add(sweep([[-HALF - 0.2, SLAB], [HALF + 0.2, SLAB]], 0, LENGTH, M.steel));
  for (const o of beams) root.add(sweep(rect(o - 0.28, o + 0.28, BEAM, SLAB), 0.2, LENGTH - 0.2, M.steel, { flatAt: 0, closed: true }));
  for (const f of PIERS) {
    const s = LENGTH * f, g = stand(s, 0), box = (w, h, d, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M.steel); b.position.y = y + h / 2; b.castShadow = b.receiveShadow = true; g.add(b); };
    box(2 * HALF + 0.9, 0.95, 1.5, BEAM - 0.95);                                  // the crosshead, its ends showing past the beams
    const foot = SEA - surface(s);
    for (const x of [-4.2, 0, 4.2]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, BEAM - 0.9 - foot, 12), M.steel); c.position.set(x, (BEAM - 0.9 + foot) / 2, 0); c.castShadow = true; g.add(c); }
    root.add(g);
  }
  return { piers: PIERS.length, clear: Math.min(...PIERS.map(f => surface(LENGTH * f))) + BEAM - 0.95 };
}
