# Fiji map (issue #123)

The **Map** button and the corner minimap in the city game.

- `index.js`: the map itself. One MapLibre map that is either the corner minimap or the full map. It loads only when first shown. The minimap starts on for wide screens and off on phones, and the player's choice is remembered on the device.
- `geo.js`: map (longitude, latitude) to city (x, z) and back, safe across the 180° line. Also handles the built areas you can fly to.
- `tiles.js`: the OpenFreeMap style. It switches to `/backup_planet` when an ad blocker stops `/planet`.
- `fiji-map.css`: the look.

MapLibre GL JS 6.22.0 (BSD-3-Clause) is in `../vendor/maplibre/`. Tiles come from [OpenFreeMap](https://openfreemap.org), which is OpenStreetMap data made into tiles by OpenMapTiles. The map shows that credit, and the game's credit line repeats it.

A tap inside a built town, in Suva, or on the highway squares flies the 3D city there and loads the town. Anywhere else says "Not built yet", until 3D streaming arrives in #124. A self-hosted Fiji `.pmtiles` file comes later in #130.
