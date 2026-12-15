/*
  The looks a player can pick, by how they get around. Walking: a person (shirt colour).
  Driving: a car, named after the game's own models in vehicles/ (no brands); seed picks the paint the preview shows.
  Pure data plus small SVG previews, so tests/account.js can check the lists.
*/
export const PEOPLE = [
  { id: 'sulu-blue', label: 'Sulu blue', colour: '#1d4ed8' },
  { id: 'bula-red', label: 'Bula red', colour: '#dc2626' },
  { id: 'island-green', label: 'Island green', colour: '#15803d' },
  { id: 'sunset-orange', label: 'Sunset orange', colour: '#ea580c' },
];
export const CARS = [
  { id: 'hatchback', label: 'Hatchback', colour: '#c0392b', seed: 3, model: 'vehicles/hatchback.js', body: 'M4 26 L10 12 L40 12 L54 22 L60 24 L60 30 L4 30 Z', glass: [12, 26] },
  { id: 'taxi-sedan', label: 'Sedan', colour: '#f4f6f2', seed: 1, model: 'vehicles/taxi-sedan.js', body: 'M2 26 L14 12 L40 12 L50 20 L62 22 L62 30 L2 30 Z', glass: [16, 22] },
  { id: 'suv-white', label: 'SUV', colour: '#e5e7eb', seed: 1, model: 'vehicles/suv-white.js', body: 'M2 30 L2 10 L44 10 L56 20 L62 22 L62 30 Z', glass: [6, 34] },
  { id: 'double-cab-ute', label: 'Twin-cab ute', colour: '#23395d', seed: 8, model: 'vehicles/double-cab-ute.js', body: 'M2 30 L2 20 L10 10 L36 10 L36 20 L62 20 L62 30 Z', glass: [12, 20] },
  { id: 'fiji-ridge-001', label: 'Fiji Ridge 001', colour: '#1a5c72', seed: 1, model: 'vehicles/fiji-ridge-001/fiji-ridge-001.js', body: 'M2 30 L2 10 L44 10 L56 19 L62 21 L62 30 Z', glass: [6, 34] },
];
export const MODES = ['walk', 'drive'];

export const findPerson = id => PEOPLE.find(p => p.id === id) || PEOPLE[0];
export const findCar = id => CARS.find(c => c.id === id) || CARS[0];

export function personSvg(p) {
  return `<svg aria-hidden="true" width="40" height="52" viewBox="0 0 44 60"><circle cx="22" cy="12" r="9" fill="#8d5a3b"/><path d="M8 26 L36 26 L33 46 L11 46 Z" fill="${p.colour}"/><rect x="13" y="46" width="7" height="12" fill="#1f2937"/><rect x="24" y="46" width="7" height="12" fill="#1f2937"/></svg>`;
}
export function carSvg(c) {
  return `<svg aria-hidden="true" width="64" height="44" viewBox="0 0 64 40"><path d="${c.body}" fill="${c.colour}" stroke="#0f172a" stroke-width="1"/><rect x="${c.glass[0]}" y="12" width="${c.glass[1]}" height="8" fill="#bae6fd"/><circle cx="16" cy="32" r="6" fill="#111827"/><circle cx="48" cy="32" r="6" fill="#111827"/></svg>`;
}

/* a player row is fine to save: name 1-24 characters, a known mode, person and car */
export function checkPlayer(p) {
  const name = String(p.player_name || '').trim();
  if (name.length < 1) return 'Please type a player name.';
  if (name.length > 24) return 'Keep your player name to 24 letters or fewer.';
  if (!MODES.includes(p.mode)) return 'Choose walking or driving.';
  if (!PEOPLE.some(x => x.id === p.person)) return 'Pick a person.';
  if (!CARS.some(x => x.id === p.car)) return 'Pick a car.';
  return null;
}
