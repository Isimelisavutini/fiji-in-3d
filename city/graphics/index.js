/*
  Graphics: one place that controls how the whole game is drawn. Every 3D view (the city, the race garage,
  the model showroom) gets its renderer from here, so a change here changes all of them.

  Two halves:
    QUALITY   how much work the picture takes: sharpness (pixel ratio), smooth edges, shadows and their detail,
              sky reflections, how far you can see, texture sharpness. Low / Medium / High / Ultra, picked
              for the device the first time and then kept (Settings → Graphics quality in the game's menu).
    LOOK      what it looks like: colours, sky, sun, light, roads. That lives in look.js next to this file (one look
              for every city, each place's style.js changes only what it needs); it is re-exported here so the
              game has one door for graphics (lookFor, GLOBAL_LOOK come from this file too).

  createRenderer(canvas, extra)   a three.js renderer with the shared settings (colour, tone mapping, shadows)
  quality()                       the current quality settings
  setQuality(name)                change it everywhere, right away (smooth edges need a reload)
  onGraphicsChange(fn)            be told when it changes (sky.js redoes shadows and reflections)
  shadowLight(light)              a light whose shadow detail follows the quality

  Also in this folder: post.js (the glow on lights, High and Ultra), atmosphere.js (night lights, street lights,
  wet roads, rain) and weather.js (Dry / Wet roads / Rain).
*/
import * as THREE from '../shared/three.js';
export { lookFor, GLOBAL_LOOK } from './look.js';

export const QUALITY = {
  low:    { label: 'Low',    bloom: false, pixelRatio: 1,   antialias: false, shadows: false, shadowSize: 1024, reflections: false, view: 0.7,  anisotropy: 2 },
  medium: { label: 'Medium', bloom: false, pixelRatio: 1.5, antialias: true,  shadows: true,  shadowSize: 1024, reflections: true,  view: 0.85, anisotropy: 4 },
  high:   { label: 'High',   bloom: true,  pixelRatio: 2,   antialias: true,  shadows: true,  shadowSize: 2048, reflections: true,  view: 1,    anisotropy: 8 },
  ultra:  { label: 'Ultra',  bloom: true,  pixelRatio: 3,   antialias: true,  shadows: true,  shadowSize: 4096, reflections: true,  view: 1.3,  anisotropy: 16 },
};
export const LEVELS = Object.keys(QUALITY);

/* the shared way every view is drawn */
export const RENDER = {
  colorSpace: THREE.SRGBColorSpace,
  toneMapping: THREE.ACESFilmicToneMapping,
  shadowType: THREE.PCFSoftShadowMap,
};

const KEY = 'vc-graphics';
const store = (() => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } })();

/* first visit: phones and small tablets start on Medium, computers on High */
export function defaultLevel(env = globalThis) {
  try {
    const coarse = env.matchMedia && env.matchMedia('(pointer: coarse)').matches;
    const small = Math.min(env.innerWidth || 1920, env.innerHeight || 1080) < 820;
    return coarse && small ? 'medium' : 'high';
  } catch { return 'high'; }
}

let level = (() => { try { const v = store && store.getItem(KEY); return QUALITY[v] ? v : defaultLevel(); } catch { return 'high'; } })();
const renderers = new Set(), lights = new Set(), listeners = new Set();

export const quality = () => ({ level, ...QUALITY[level] });

export function setQuality(name) {
  if (!QUALITY[name] || name === level) return;
  level = name;
  try { store && store.setItem(KEY, name); } catch { /* fine */ }
  for (const r of renderers) applyTo(r);
  for (const l of lights) applyLight(l);
  for (const fn of listeners) fn(quality());
}
export function onGraphicsChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

function applyTo(r) {
  const q = QUALITY[level];
  r.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, q.pixelRatio));
  r.shadowMap.enabled = q.shadows;
  r.shadowMap.type = RENDER.shadowType;
  r.shadowMap.needsUpdate = true;
  if (r.domElement && r.domElement.clientWidth) r.setSize(r.domElement.clientWidth, r.domElement.clientHeight, false);
}
function applyLight(l) {
  const size = QUALITY[level].shadowSize;
  if (!l.shadow || (l.shadow.mapSize.x === size)) return;
  l.shadow.mapSize.set(size, size);
  if (l.shadow.map) { l.shadow.map.dispose(); l.shadow.map = null; }
}

export function createRenderer(canvas, extra = {}) {
  const { exposure, ...opts } = extra;
  const r = new THREE.WebGLRenderer({ canvas, antialias: QUALITY[level].antialias, powerPreference: 'high-performance', ...opts });
  r.outputColorSpace = RENDER.colorSpace;
  r.toneMapping = RENDER.toneMapping;
  if (exposure != null) r.toneMappingExposure = exposure;
  applyTo(r);
  renderers.add(r);
  const dispose = r.dispose.bind(r);
  r.dispose = () => { renderers.delete(r); dispose(); };
  return r;
}

export function shadowLight(light) { lights.add(light); applyLight(light); return light; }

/* how far the haze sits: the look's fog distances stretched by the quality's view distance */
export const fogDistance = (near, far) => ({ near: near * QUALITY[level].view, far: far * QUALITY[level].view });
