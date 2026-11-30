/*
  Which division and group (City, Town, Village) each place belongs to, by place ID.
  Each place's own folder is divisions/<division>/<city|towns|villages>/<id>/ (see README.md).
*/
export const PLACES = {
  suva: { name: 'Suva', division: 'Central', group: 'City' },
  nausori: { name: 'Nausori', division: 'Central', group: 'Town' },
  navua: { name: 'Navua', division: 'Central', group: 'Town' },
  pacificharbour: { name: 'Pacific Harbour', division: 'Central', group: 'Town' },
  korovou: { name: 'Korovou', division: 'Central', group: 'Town' },
  lautoka: { name: 'Lautoka', division: 'Western', group: 'City' },
  nadi: { name: 'Nadi', division: 'Western', group: 'Town' },
  denarau: { name: 'Denarau', division: 'Western', group: 'Town' },
  sigatoka: { name: 'Sigatoka', division: 'Western', group: 'Town' },
  ba: { name: 'Ba', division: 'Western', group: 'Town' },
  tavua: { name: 'Tavua', division: 'Western', group: 'Town' },
  vatukoula: { name: 'Vatukoula', division: 'Western', group: 'Town' },
  rakiraki: { name: 'Rakiraki', division: 'Western', group: 'Town' }
};

export const DIVISIONS = ['Central', 'Western', 'Northern', 'Eastern'];

/* "Western › Town › Nadi" */
export function placeLabel(id, name) {
  const p = PLACES[id];
  return p ? p.division + ' › ' + p.group + ' › ' + (name || p.name) : (name || id);
}
