/*
  The 2D map's tiles: OpenFreeMap (https://openfreemap.org), free with no key. Its data is
  OpenStreetMap, made into vector tiles by OpenMapTiles, so the map must show all three credits.
  Some ad blockers (EasyPrivacy) block tiles.openfreemap.org/planet; OpenFreeMap serves the same
  tiles at /backup_planet for that, so the map switches over if /planet can't be reached.
*/
export const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
export const PLANET = 'https://tiles.openfreemap.org/planet';
export const BACKUP_PLANET = 'https://tiles.openfreemap.org/backup_planet';
export const ATTRIBUTION = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> '
  + '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> '
  + 'Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

const swap = s => (typeof s === 'string' ? s.split(PLANET + '/').join(BACKUP_PLANET + '/').replace(new RegExp('^' + PLANET + '$'), BACKUP_PLANET) : s);

/* the same style with its OpenFreeMap tile sources pointed at /backup_planet */
export function useBackup(style) {
  const out = JSON.parse(JSON.stringify(style));
  for (const src of Object.values(out.sources || {})) {
    if (src.url) src.url = swap(src.url);
    if (Array.isArray(src.tiles)) src.tiles = src.tiles.map(swap);
  }
  return out;
}

/* does this style still read tiles from /planet? */
export const usesPlanet = style => Object.values(style.sources || {}).some(s => s.url === PLANET || (s.tiles || []).some(t => String(t).startsWith(PLANET + '/')));

/*
  Fetch the style, then check /planet answers; if it doesn't (ad blocker, network filter), use the backup.
  fetchFn is there for the tests.
*/
export async function loadStyle(fetchFn = fetch) {
  const res = await fetchFn(STYLE_URL);
  if (!res.ok) throw new Error('Map style unavailable (' + res.status + ')');
  const style = await res.json();
  if (!usesPlanet(style)) return { style, backup: false };
  try {
    const probe = await fetchFn(PLANET);
    if (!probe.ok) throw new Error(String(probe.status));
    return { style, backup: false };
  } catch {
    return { style: useBackup(style), backup: true };
  }
}
