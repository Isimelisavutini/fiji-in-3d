import { mapUrl as suvaMapUrl } from '../../cities/suva/index.js';

/*
  Loads the Suva map (cities/suva/map.json, made from OpenStreetMap by tools/build-suva-map.py).
  Map data (c) OpenStreetMap contributors, ODbL. The page shows that credit at all times.
*/
export async function loadMap(url = suvaMapUrl) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not load the Suva map: ' + res.status);
  return res.json();
}
