# Suva: the Virtual City

A 3D Suva built on the city's real streets. Open `city/index.html` through a local web server, for example
`python3 -m http.server` in the repository folder, then go to <http://localhost:8000/city/>.
`city/showroom.html` lays out every model in a row so you can check each one.

## What is real and what is made up
- **Real (from OpenStreetMap):** the coastline, all 1,320 roads in central Suva and Nabua with their widths and the 324 street names, which roads are one-way, all 11,158 building footprints (position, shape, and storeys where the map records them), parks, sports fields, school grounds, the market, ponds and reef, piers, and 176 mapped trees.
- **Made up (original models):** what each building looks like. Each footprint gets the model that fits its size, its zone (town centre, suburb, industrial) and the map's tags, and is turned to face its nearest road. Trees, traffic and people are placed and animated by the program.
- **Suva Bus Station (the bus stand, Rodwell Road):** the yard outline, the four terminal shelters on their real outlines with their real names (Vatuwaqa, Raiwaqa and Nasese; Tamavua, Nasinu, Nausori; Lami, Naitasiri; Natovi ferry buses), the named stops (Lautoka and Coral Coast, Colo-i-Suva, Pacific Transport, the main platform), the bean carts and the lanes through the yard all come from OpenStreetMap. The resealed dark asphalt, line marking, humps and CCTV follow the 2025-26 upgrade. The bay angle and count, roof colours and column spacing are a best fit, not surveyed; buses and passengers are placed by `divisions/central/city/suva/buildings/transport/suva-bus-station/site.js`.
- **HFC Bank Stadium (the National Stadium, Laucala Bay Road):** the grounds, the running track's real inner and outer edges (about 400 m round), the 100 x 66 m pitch and the main grandstand's footprint come from OpenStreetMap. The Fiji Sports Council gives one grandstand (about 4,000 seats, 14 corporate boxes), a concrete embankment and a grass embankment. Guessed: the concrete terraces on the far straight and the grass mounds round both ends, eight lanes, seat colours, the roof, four floodlight towers and the scoreboard (`divisions/central/city/suva/buildings/sport/hfc-bank-stadium/site.js`, `divisions/central/city/suva/buildings/sport/hfc-bank-stadium/grandstand.js`).
- **Damodar City (Grantham Road):** the outline (wrapped round three sides of the car park), the Damodar Car Park and its aisles, the cinema and four named shops (Sports World, Gloria Jean's, Jack's of Fiji, Courts CyberCity) come from OpenStreetMap; news reports give its four cinemas including the tall V-Max. Guessed: the two-storey height, colours, shopfronts and canopies, the cinema block's shape and the parking bays (`divisions/central/city/suva/buildings/shopping/damodar-city/site.js`, `divisions/central/city/suva/buildings/shopping/damodar-city/model.js`).
- **Businesses (Suva only):** every named shop, restaurant, bank, hotel, office, fuel station and so on that OpenStreetMap has in the Suva box (317, USP's campus left out), each matched to its building by `tools/build-suva-map.py` (`businesses` in `map/data/places/suva/map.json`) and signed on that building's wall by `map/business-signs.js`; the 21 with no building on the map get a board on a post. Hospitals, hotels, malls and the market also get a floating label, and every business is in the Go to menu.
- **Nabua (Ratu Mara Road, Fletcher Road, SPC, MGM High School):** the Suva map was widened to 178.464 E and 18.116 S on 22 Dec 2026 to take in all of Nabua (`tools/extend-suva-map.py`). 99 buildings stand on their OpenStreetMap outlines, or on outlines read off the user's satellite views where the map has none (`divisions/central/city/suva/wards/nabua/`). The Fletcher Road roundabout (kerbs, planting, splitter islands, signs, road widths and frontages) follows the user's street photos and satellite view (`blocks/fletcher-road/roundabout.js`, `frontages.js`). Guessed: heights, wall colours, windows, parked cars and trees.
- **CWM Hospital (Waimanu Road):** the main block and the maternity unit are raised on their real outlines (`divisions/central/city/suva/buildings/hospitals/cwm-hospital/site.js`, `divisions/central/city/suva/buildings/hospitals/cwm-hospital/model.js`). Guessed: 4 and 3 floors, the window bands, colours and the red cross.
- **Navua and Nausori:** the roads, all building footprints (1,694 in Navua, 4,246 in Nausori), land use, the Navua and Rewa rivers and Navua's coast are real, from OpenStreetMap, in their true places (Navua 29 km west of Suva, Nausori 16 km north-east). Where the map gives no storeys, buildings there stay at one or two storeys. They load only when you go near them or pick them in Go to…, so the first load is still just Suva.
- **The other towns of Viti Levu:** Pacific Harbour, Sigatoka, Nadi, Denarau, Lautoka, Ba, Tavua, Vatukoula, Rakiraki and Korovou, built the same way as Navua and Nausori (real roads, footprints, land use, rivers and coast). Their boxes are in `tools/towns.json`. Only Viti Levu for now.
- **Viti Levu:** the island's real outline (`map/data/global/island.json`, simplified to about 25 m) is drawn as green land, so the country between the towns is land, not sea. The hills are not modelled yet.
- **Queens Road and the King's Highway:** the 465 km of highway right round the island (and the road up to Vatukoula) are the real roads, split into 10 km squares (`map/data/global/highways/`) that load as the camera comes near. Trees are dotted along them; the hills and villages along the way are not modelled yet.
- **Traffic lights and zebra crossings:** Suva's and the highways' come from the signals and crossings mapped in OpenStreetMap. Nausori has none mapped yet, so the junctions on the King's Highway near the market (including Dunstan St) get lights and zebras as a best guess (`map/crossings.js`).
- **Not modelled yet:** Suva's hills (the ground is flat), fish and sea life, night time.

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the Open Database Licence (ODbL). The page shows this credit at all times; keep it there.

Ground heights come from the [Copernicus DEM](https://spacedata.copernicus.eu/collections/copernicus-digital-elevation-model) GLO-30 (© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA). This is the only data not from OpenStreetMap, used for heights only. The page shows its credit next to OpenStreetMap's; keep both.

## Racing: menus, garage and real-road routes
The game opens on a title screen, like a racing game: **Race · Free roam · High scores · Settings** (`race/frontend/`).
- **Garage:** you walk in under a roller door and pick a car on a turntable. Each car has its own tune (top speed,
  engine, grip, steering) in `race/cars.js`, and the stat bars are worked out from the same numbers.
- **Routes:** real roads, worked out by `tools/build-race-track.py` from the game's OpenStreetMap road files.
  The first is **Suva Bus Stand to Nausori Bus Stand** (19.3 km: Harris Road, Edinburgh Drive, Ratu Mara Road,
  the King's Highway), raced either way, with a checkpoint about every 800 m.
- **Racing** (`race/session.js`): 3-2-1-GO, a dashed guide line on the road, checkpoint arches, time, distance to go,
  a small map, WRONG WAY, and R to get back on the route. Esc pauses. High scores and settings stay on the device.
- **Driving: Arcade or Realistic** (Settings). Arcade is like Need for Speed: light, quick, boost, drift handbrake.
  Realistic gives each car about its real weight, 0-100 km/h time, top speed and braking (`race/cars.js` REAL),
  no boost, and a handbrake that locks the back wheels. High scores are kept apart for each.
- **Ground:** each wheel sits on the real shape of the hills under it (a 48 m patch of the land's heights that
  moves with the car), so the car tilts and bounces with the road.
- **Free roam** is the game as it was: sign in, walk or drive, see other players.

## Terrain

`tools/build-terrain.py` turns the four Copernicus tiles over Viti Levu into `map/data/global/terrain/`: a coarse 240 m grid of the whole island (`island.png`) and 4.8 km squares on a 30 m grid (`t_<tx>_<tz>.png`), heights packed in the red and green bytes. The download commands are at the top of the script. Roofs and tree tops are taken off the surface model, and everything outside the island's outline sits below the sea.

In the game, `world/terrain/heights.js` is the one height lookup: roads and ground cover are draped over the hills (`drape.js`), buildings stand at their lowest corner plus up to 1.5 m on a concrete base, and trees, signs, traffic and people sit on the ground. Each place waits for its fine heights before it is laid out. In the Node tests no terrain is loaded, so the ground stays flat at 0.

## Rivers, creeks and coastline

`tools/fetch-viti-levu-water.mjs` (Node built-ins only, no packages) downloads Viti Levu's water from OpenStreetMap into `map/data/global/water/`: `waterways.geojson` (rivers, streams, canals, drains), `water-bodies.geojson` (lakes, reservoirs, ponds, wide river surfaces) and `coastline.geojson`, at 5 decimals (about 1 m). Run it with `NODE_USE_ENV_PROXY=1 node tools/fetch-viti-levu-water.mjs` behind a proxy. It asks Overpass first and falls back to the main OpenStreetMap API box by box.

In the game `world/water/` turns them into metres with `map/projection.js` (the same `toXZ` as the roads and buildings), shares them out into the terrain's 4.8 km squares and builds the squares near the camera, draped over the ground heights once the fine heights under them are loaded. Rivers sit 4.5 cm above the ground, just under the roads (5 cm and up), so road bridges stay on top.

## One file per component
```
city/
  index.html, main.js     the city page and the code that puts it together
  showroom.html/.js       every model in a row
  buildings/
    single-storey/        one folder per model (<model>/model.js): raised-timber-house, concrete-block-house, corner-shop, bure, warehouse, market-shed
    double-storey/        one folder per model: verandah-shophouse, colonial-villa, walk-up-flats, small-office
    multi-storey/         one folder per model: office-tower, government-block, harbour-hotel, apartment-tower
    index.js              the catalogue by storeys (add a line here for a new model)
  divisions/              one folder per place, by division: <central|western|northern|eastern>/<city|towns|villages>/<id>/
    central/city/suva/    Suva: buildings/<kind>/<place>/ (hotels, hospitals, sport, shopping, transport, parks, schools,
                          government; model + site.js on its real outline), bridges/, style.js
    western/city/lautoka/ Lautoka; western/towns/ Nadi, Denarau (resort hotels), Sigatoka, Ba, Tavua, Vatukoula, Rakiraki
    central/towns/        Nausori, Navua, Pacific Harbour, Korovou
    index.js              each place's division and group (City, Town, Village)
  characters/
    uniformed/police/            police-officer-man, police-officer-woman
    uniformed/civil-servants/    civil-servant-man, civil-servant-woman
    civilians/adults/            man, woman
    civilians/family/            dad, mom
    civilians/children/          boy, girl
    shared/human.js              the body every character uses (clothes and colours are chosen per file)
  vehicles/               taxi-sedan, hatchback, minivan, open-sided-bus, single-cab-ute, double-cab-ute,
                          suv-4x4, suv-white, carrier-truck, small-truck (generic, no brands); shared/wheel.js
                          fiji-ridge-001/  the player's electric expedition SUV: one file per part (body, cabin,
                          interior/, front, rear, arches, wheels, snorkel, roof-rack), plus ridge.js (lights,
                          lift, motion), driver-view.js, panel.js (V L H M keys) and sound.js
  trees/                  one folder per variety: coconut-palm, mango, breadfruit, rain-tree, banyan,
                          frangipani, flame-tree, african-tulip; shared/canopy.js
  props/                  bus-stop-sign, bean-cart, speed-hump, traffic-light, zebra-crossing
  map/                    the maps: data/places/<id>/map.json, data/global/highways/ and data/areas.json, roads, street names, building placement, planting
  graphics/               everything about how the game is drawn: quality levels and every renderer, the look
                          (look.js), sky and sun, time of day, textures, materials, batching. See graphics/README.md
  world/                  ground, sea, countryside (the land along the highways)
    terrain/              the island's real ground heights (heights, mesh, tint, drape), see below
    water/                rivers, creeks, canals, drains, lakes and the coastline's surf, see below
  life/                   traffic (keeps LEFT, as in Fiji) and people on the footpaths
  shared/                 three.js loader, shape helpers, signboards, seeded random numbers
  vendor/                 three.js add-ons (orbit controls, geometry merging)
```
Every model file exports `meta` and `build(options)`, which returns a three.js group (front facing +z, standing on y = 0).
Buildings take `{ w, d, seed, storeys }` so they fit a footprint; the others take `{ seed }` for variety.

## Adding a model
1. Copy a model file in the right folder and change it (for example a new tree in `trees/<variety>/<variety>.js`).
2. Add one line to that folder's `index.js`.
3. Run `npm test`: it checks that each model has its own file in the right folder, builds cleanly and stands on the ground.

## Updating the map

Each mapped place owns a folder under `map/data/places/`. Keep its generated `map.json` there. Use the existing IDs in `tools/towns.json`, including `pacificharbour`. Put future tour content alongside its map. Shared models and geography stay outside those folders. The island outline and the highway squares are shared by every place, so they live in `map/data/global/`.

The towns are built by `tools/build-area-map.py` from the boxes in `tools/towns.json`; the highways from tiles that `tools/flood-highways.py` downloads along every trunk and primary road on Viti Levu; the island outline by `tools/build-island.py`; then `tools/build-manifest.py` writes `map/data/areas.json`. The commands are at the top of each file.

Branches: each town has its own branch (`town/suva`, `town/navua`, `town/lautoka`, …) for work on that place's folder, and `main` combines them all. Changes to `map/data/global/` (the island and the highways) go on their own branch from `main`; once merged, merge `main` into every town branch so they all share it. After merging, run `tools/build-manifest.py` so `areas.json` lists everything. See [docs/repository-structure.md](../docs/repository-structure.md).

`tools/build-suva-map.py` turns OpenStreetMap downloads into `map/data/places/suva/map.json`; its header says how to download them.

## How it runs smoothly
The whole city is drawn as simple blocks. The 200 m squares near the camera are rebuilt with the real models and trees,
merged into a few meshes each, and dropped again when you move away. Traffic and people are only kept near the camera.

### Denarau shoreline and elevations

Denarau's map includes the resort island, marina, beaches, golf course, residential waterways, and the bridge to Nadi. The city uses a Denarau-only render grid sampled every 15 m from Copernicus GLO-30 (about 30 m source resolution), clipped to the mapped OpenStreetMap shore. The local sea surface sits at model zero. The land heights are approximate EGM2008 orthometric elevations from a surface model with isolated peaks filtered out; they are not surveyed terrain, a tide forecast, or nautical depths.

To regenerate the terrain, use the S18 E177 Copernicus source tile from the terrain guide and the four surrounding fine terrain tiles already in this repository:

```sh
python3 tools/build-denarau-terrain.py <Copernicus tile.tif> Divisions/western/towns/denarau/map.json city/map/data/global/terrain Divisions/western/towns/denarau/terrain.png
```
