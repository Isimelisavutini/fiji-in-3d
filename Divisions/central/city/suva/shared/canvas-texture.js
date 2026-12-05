/*
  Small painted textures for Suva's landmark buildings (stone tiles, louvres, posters, lit signs).
  canvasTexture(w, h, draw) paints a canvas in the browser and returns a texture, or null in Node
  (the tests), so callers fall back to a plain colour. Meshes that use one are added to the scene
  directly, not merged by batch.js, so they keep their texture coordinates.
*/
import * as THREE from '../../../../../city/shared/three.js';

export const hasCanvas = typeof document !== 'undefined';

export function canvasTexture(w, h, draw, { repeat = null, srgb = true } = {}) {
  if (!hasCanvas) return null;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

/* a copy of a tiling texture with its own repeat, sized in metres for one face */
export function tiled(texture, widthM, heightM, tileW, tileH) {
  if (!texture) return null;
  const t = texture.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(widthM / tileW, heightM / tileH);
  t.needsUpdate = true;
  return t;
}

/* a standard material with an optional texture; without one (Node) it is just the colour */
export function surface(color, map, opts = {}) {
  return new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : color, map: map || null, roughness: 0.6, metalness: 0.1, ...opts });
}
