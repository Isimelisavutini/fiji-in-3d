import { mapUrl as suvaMapUrl } from '../../Divisions/central/city/suva/index.js';

/*
  Loads the Suva map (Divisions/central/city/suva/map.json, made from OpenStreetMap by tools/build-suva-map.py).
  Map data (c) OpenStreetMap contributors, ODbL. The page shows that credit at all times.
*/
export async function loadMap(url = suvaMapUrl) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not load the Suva map: ' + res.status);
  return res.json();
}
