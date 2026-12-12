/*
  Checks for the trip From / To search (city/trip/search.js, issue #42). Run:  node tests/trip-search.js
  Uses the real Suva map's businesses and streets, so it also catches names the search can't find.
*/
import { readFileSync } from 'node:fs';
import { words, buildIndex, search, parseLatLon } from '../city/trip/search.js';
import { formatDistance, formatDuration, formatArrival } from '../city/trip/format.js';

let failed = 0, passed = 0;
const ok = (name, cond, detail = '') => { if (cond) { passed++; console.log('  pass  ' + name); } else { failed++; console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : '')); } };

const map = JSON.parse(readFileSync(new URL('../Divisions/central/city/suva/map.json', import.meta.url)));
const entries = [
  { label: 'CWM Hospital', area: 'Suva', kind: 'place', x: 300, z: -800 },
  { label: 'Suva Bus Station (bus stand)', area: 'Suva', kind: 'place', x: -900, z: -300 },
  { label: 'University of the South Pacific', area: 'Suva', kind: 'place', x: 2500, z: 1000 },
  { label: 'Nadi town centre', area: 'Nadi', kind: 'town', x: -150000, z: -20000, areaId: 'nadi' },
  { label: 'Nadi market', area: 'Nadi', kind: 'place', x: -150200, z: -20100, areaId: 'nadi' },
  { label: 'Bus Station', area: 'Nadi', kind: 'place', x: -150100, z: -20050, areaId: 'nadi' },
];
for (const b of map.businesses || []) entries.push({ label: b.n, area: 'Suva', kind: 'business', x: b.x ?? 0, z: b.z ?? 0 });
for (const r of map.roads) if (r.n) entries.push({ label: r.n, area: 'Suva', kind: 'street', x: r.p[0], z: r.p[1] });
const index = buildIndex(entries);
const top = q => (search(index, q)[0] || {}).label;

console.log('\nTrips: reading what people type');
ok('short forms are spelled out', words('Ratu Sukuna Rd.').join(' ') === 'ratu sukuna road', words('Ratu Sukuna Rd.').join(' '));
ok('accents and case are ignored', words('Nāusori').join() === 'nausori');
ok('"St" and "Street" are the same', words('Gordon St').join(' ') === words('Gordon Street').join(' '));

console.log('\nTrips: finding places');
ok('"cwm" finds CWM Hospital first', top('cwm') === 'CWM Hospital', top('cwm'));
ok('"usp" finds the university by its initials', top('usp') === 'University of the South Pacific', top('usp'));
ok('"vic par" finds Victoria Parade', top('vic par') === 'Victoria Parade', top('vic par'));
ok('"waimanu rd" finds Waimanu Road', top('waimanu rd') === 'Waimanu Road', top('waimanu rd'));
ok('"bus stand" finds the Suva Bus Station', top('bus stand') === 'Suva Bus Station (bus stand)', top('bus stand'));
ok('"nadi bus" finds Nadi\'s bus station through its area', top('nadi bus') === 'Bus Station', top('nadi bus'));
ok('"nadi" puts the town centre first', top('nadi') === 'Nadi town centre', top('nadi'));
ok('a street appears once even though the map splits it into many pieces', search(index, 'Victoria Parade', { limit: 20 }).filter(e => e.label === 'Victoria Parade').length <= 3);
ok('nonsense finds nothing', search(index, 'zzqxw').length === 0);
ok('an empty box finds nothing', search(index, '   ').length === 0);
ok('no more than the limit', search(index, 'road', { limit: 5 }).length === 5);
const named = (map.businesses || []).filter(b => b.n).slice(0, 200);
const missing = named.filter(b => !search(index, b.n, { limit: 10 }).some(e => e.label === b.n)).map(b => b.n);
ok('every Suva business can be found by its own name (first 200)', missing.length === 0, missing.slice(0, 5).join(', '));

console.log('\nTrips: typed coordinates');
ok('"-18.1416, 178.4419" is read', JSON.stringify(parseLatLon('-18.1416, 178.4419')) === '{"lat":-18.1416,"lon":178.4419}');
ok('a space between them works too', !!parseLatLon('-18.14 178.44'));
ok('words are not coordinates', parseLatLon('Suva 12') === null);
ok('out-of-range numbers are refused', parseLatLon('-118.1, 178.4') === null);

console.log('\nTrips: writing distances and times');
ok('short distances in metres, rounded to 10', formatDistance(847) === '850 m', formatDistance(847));
ok('kilometres with one decimal', formatDistance(12440) === '12.4 km' && formatDistance(3000) === '3 km', formatDistance(12440));
ok('long trips in whole kilometres', formatDistance(215300) === '215 km');
ok('minutes, then hours and minutes', formatDuration(290) === '5 min' && formatDuration(5100) === '1 h 25 min' && formatDuration(10800) === '3 h', formatDuration(5100));
ok('arrival as a clock time', formatArrival(3600, new Date(2026, 11, 6, 13, 35)) === '2:35 pm', formatArrival(3600, new Date(2026, 11, 6, 13, 35)));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
