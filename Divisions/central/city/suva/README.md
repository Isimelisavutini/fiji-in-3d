# Suva

Central Division, City. Place ID `suva`.

- [`buildings/`](buildings/): its named places, one folder each
- [`bridges/`](bridges/): its bridge inventory
- [`style.js`](style.js): its own colours and look
- Map: [`Divisions/central/city/suva/map.json`](../../../../map/data/places/suva/map.json), generated from OpenStreetMap (stays there for now)

Shared models (ordinary buildings, vehicles, trees, people, props) stay in their own folders under `city/` and are reused here.

## Place layout

`wards/` groups existing landmarks using the project’s four Suva areas. These groupings are repository metadata. `shared/schools/` contains the school catalogue and placement helpers. `bridges/`, `waterfront/` and `roads/` include planned slots for future surveyed geometry and overrides. The city continues to use its existing OpenStreetMap geometry.
