/*
  Loads the Suva map (map/data/suva.json, made from OpenStreetMap by tools/build-suva-map.py).
  Map data (c) OpenStreetMap contributors, ODbL. The page shows that credit at all times.
*/
export async function loadMap(url = new URL('./data/suva.json', import.meta.url)) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Could not load the Suva map: ' + res.status);
  return res.json();
}
