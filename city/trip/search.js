/*
  From / To search for trips (issue #42). Pure functions, no page needed, checked by tests/trip-search.js.

  An entry is one place you can pick: { label, area, kind, x, z, areaId? }
    label   what people call it ("CWM Hospital", "Victoria Parade")
    area    the town or city it is in, shown under the name so same names are clear ("Suva", "Nadi")
    kind    'place' | 'town' (a town or city centre) | 'business' | 'school' | 'street'
    x, z    game metres (map/projection.js)
    areaId  for towns that load later (map/data/areas.json), so the trip can load them

  Matching forgives case, accents, punctuation and the usual short forms ("St", "Rd", "Pde", "Hosp"),
  matches the start of any word ("vic par" finds Victoria Parade), and initials ("cwm", "usp", "fnu").
*/

const SHORT = {
  st: 'street', str: 'street', rd: 'road', ave: 'avenue', av: 'avenue', dr: 'drive', pde: 'parade', pl: 'place',
  cres: 'crescent', ct: 'court', hwy: 'highway', ln: 'lane', tce: 'terrace', sq: 'square',
  hosp: 'hospital', uni: 'university', univ: 'university', sch: 'school', coll: 'college', mkt: 'market',
  apt: 'airport', intl: 'international', govt: 'government', mt: 'mount', stn: 'station', ctr: 'centre', center: 'centre',
};
const SMALL = new Set(['of', 'the', 'and', 'a', 'at', 'on', 'in', 'for', 'de']);

/* "Ratu Sukuna Rd." -> ['ratu', 'sukuna', 'road'] */
export function words(text) {
  return String(text || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')       // ā -> a, é -> e
    .toLowerCase().replace(/&/g, ' and ').replace(/['’]/g, '')
    .split(/[^a-z0-9]+/).filter(Boolean)
    .map(w => SHORT[w] || w);
}

const initials = ws => ws.filter(w => !SMALL.has(w)).map(w => w[0]).join('');

const KIND_RANK = { place: 0, town: 1, business: 2, school: 2, street: 3 };

/* Build once; search many times. Drops repeats of the same name within 60 m of each other. */
export function buildIndex(entries) {
  const out = [], seen = new Map();
  for (const e of entries) {
    if (!e || !e.label || !Number.isFinite(e.x) || !Number.isFinite(e.z)) continue;
    const key = e.label.toLowerCase() + '|' + (e.area || '');
    const near = (seen.get(key) || []).some(o => Math.hypot(o.x - e.x, o.z - e.z) < 60);
    if (near) continue;
    (seen.get(key) || seen.set(key, []).get(key)).push(e);
    const ws = words(e.label);
    out.push({ e, ws, joined: ws.join(' '), init: initials(ws), areaWs: words(e.area) });
  }
  return out;
}

/* How well one entry fits the query words; 0 = not at all. */
function score(item, qws, qjoined) {
  if (item.joined === qjoined) return 1000;
  let s = 0;
  if (item.joined.startsWith(qjoined)) s = 800;
  else if (qws.length === 1 && qws[0].length >= 2 && item.init.startsWith(qws[0])) s = 700;   // "cwm", "usp"
  else {
    // every query word must start one of the name's words (or the area's: "nadi bus" finds Nadi's bus station)
    let fromName = 0;
    for (const q of qws) {
      if (item.ws.some(w => w.startsWith(q))) fromName++;
      else if (item.areaWs.some(w => w.startsWith(q))) continue;
      else if (q.length >= 4 && item.joined.includes(q)) fromName++;           // inside a word: "sukuna" in "ratusukuna"
      else return 0;
    }
    if (!fromName) return 0;
    s = 400 + 50 * fromName;
    if (item.ws[0] && item.ws[0].startsWith(qws[0])) s += 100;                  // the first word matches first
  }
  if (item.e.kind === 'town' && item.areaWs.join(' ') === qjoined) s += 300;            // "nadi" -> Nadi town centre first
  return s - KIND_RANK[item.e.kind] * 20 - Math.min(item.joined.length, 60);  // shorter, more specific names first
}

/* the best `limit` entries for what was typed, best first */
export function search(index, query, { limit = 8 } = {}) {
  const qws = words(query);
  if (!qws.length) return [];
  const qjoined = qws.join(' '), hits = [];
  for (const item of index) { const s = score(item, qws, qjoined); if (s > 0) hits.push([s, item.e]); }
  hits.sort((a, b) => b[0] - a[0] || a[1].label.localeCompare(b[1].label));
  return hits.slice(0, limit).map(h => h[1]);
}

/* "-18.1416, 178.4419" -> { lat, lon }, else null */
export function parseLatLon(text) {
  const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(String(text || ''));
  if (!m) return null;
  const lat = +m[1], lon = +m[2];
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}
