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
  exposure: 1.02,
  sky: {
    background: '#a6d5ee',
    fog: { color: '#c8dfec', near: 1100, far: 6500 },
    dome: { top: '#246fb9', bottom: '#dcebf3' },
    hemi: { sky: '#d4ecff', ground: '#64764c', intensity: 1.02 },
    sun: { color: '#fff1d6', intensity: 2.55, offset: [-420, 620, 260] }   // afternoon sun in the north-west
  },
  reflections: { on: true, intensity: 0.65 },
  ground: {
    city: '#b9c099', town: '#829e59',
    cover: {
      residential: '#c1c8a1', commercial: '#c9c1b2', industrial: '#b8b4aa', campus: '#c7cca0',
      park: '#5d8b41', grass: '#749c4f', pitch: '#508e3d', wood: '#356130', wetland: '#638260',
      parking: '#8d8f90', busyard: '#52565b', market: '#b4a68e', water: '#247da0', pool: '#38b0d0', reef: '#44b2b4'
    }
  },
  roads: {
    asphalt: '#3d4247', service: '#66696d', footpath: '#cbc6bb', kerb: '#dcd8ce', path: '#d8cfb6', lines: '#f2f0e8',
    textures: true
  }
};

/*
  How wide roads are drawn, for every city. The map keeps each road's real width (measured, OSM, lanes x 3.2 m
  or its class's usual width); drivable roads are drawn this much wider so racing at speed with the chase
  camera has room (real lanes are about 3.2 m; at 1.35 they are about 4.3 m). Service lanes and footpaths keep
  their real width. Buildings and footpaths step back to match (map/road-building-clearance.js).
*/
export const ROAD_WIDTH = Object.freeze({ scale: 1.35, keep: Object.freeze(['service']) });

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
