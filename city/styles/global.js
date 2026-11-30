/*
  The city's look, one place for all of it. GLOBAL_LOOK is the shared look every city and town starts
  from; each city can have its own style.js in its place folder (divisions/<division>/<group>/<id>/) that changes only what it needs (Suva first).
  lookFor(id) gives the full look for one area: the global look with that city's changes laid over it.

  What a look controls:
    exposure       how bright the picture is overall (the renderer's tone mapping exposure)
    sky            background, haze (fog), the sky dome's colours, sky light and the sun
    reflections    sky reflections on glass, cars and water (made in the browser, nothing downloaded)
    ground         the land colour and the colour of each kind of ground cover (parks, car parks, ...)
    roads          colours of roads, footpaths, kerbs and lines, and whether they get surface textures
  The page's panel and buttons are styled by global.css next to this file.
*/
import { SUVA } from '../../Divisions/central/city/suva/style.js';

export const GLOBAL_LOOK = {
  exposure: 0.95,
  sky: {
    background: '#9fd3ee',
    fog: { color: '#bfe0ef', near: 1100, far: 6500 },
    dome: { top: '#3f8fd2', bottom: '#d6eef7' },
    hemi: { sky: '#cfe8ff', ground: '#6d7f4a', intensity: 1.1 },
    sun: { color: '#fff1d6', intensity: 2.4, offset: [-420, 620, 260] }   // afternoon sun in the north-west
  },
  reflections: { on: false, intensity: 0 },
  ground: {
    city: '#c3c9a0', town: '#8fab62',
    cover: {
      residential: '#c9cfa9', commercial: '#cfc7b8', industrial: '#c2bdb2', campus: '#cfd3a4',
      park: '#6e9b4c', grass: '#86ad5a', pitch: '#5f9e46', wood: '#3f6f37', wetland: '#6f8f6a',
      parking: '#9b9b97', busyard: '#5a5e63', market: '#b8aa92', water: '#2a86ad', pool: '#3fb6d6', reef: '#4fb8b8'
    }
  },
  roads: {
    asphalt: '#3d4146', service: '#6a6d70', footpath: '#cbc6bb', kerb: '#dcd8ce', path: '#d8cfb6', lines: '#f1efe6',
    textures: false
  }
};

/* one style.js per place in its divisions/ folder, by area id */
const CITIES = { suva: SUVA };

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
function merge(base, over) {
  const out = { ...base };
  for (const [k, v] of Object.entries(over || {})) out[k] = isObj(v) && isObj(base[k]) ? merge(base[k], v) : v;
  return out;
}

const looks = new Map();
export function lookFor(id) {
  const key = CITIES[id] ? id : '';
  if (!looks.has(key)) looks.set(key, merge(GLOBAL_LOOK, CITIES[key] || {}));
  return looks.get(key);
}
