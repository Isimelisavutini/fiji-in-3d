# Divisions

Every place in the game has one home folder, sorted by Fiji's four divisions and then by city, towns or villages:

```text
divisions/<division>/<city|towns|villages>/<place-id>/
  README.md     what is here
  buildings/    named places, one folder each (<kind>/<place>/ with model.js and site.js)
  bridges/      the bridge inventory
  style.js      the place's own look, when it has one
```

The divisions are `central`, `western`, `northern` and `eastern`. Folder names are lower case because the website treats `Central` and `central` as different folders. Place IDs match `tools/towns.json`, the map files and the `town/<id>` branches. [`index.js`](index.js) lists each place's division and group for the game.

Shared things stay where they are, because every place uses them: ordinary buildings by storey (`city/buildings/`), vehicles, trees, characters, props, the map and road code, and the island-wide data in `city/map/data/global/`. Each place's generated map stays at `city/map/data/places/<id>/map.json` for now, because the /vr/ scene reads it there.

| Place | Division | Group | Folder | Bridges | Bridge map segments |
| --- | --- | --- | --- | --- | ---: |
| Suva | Central | City | [suva/](central/city/suva/) | [bridges](central/city/suva/bridges/) | 19 |
| Nausori | Central | Town | [nausori/](central/towns/nausori/) | [bridges](central/towns/nausori/bridges/) | 5 |
| Navua | Central | Town | [navua/](central/towns/navua/) | [bridges](central/towns/navua/bridges/) | 9 |
| Pacific Harbour | Central | Town | [pacificharbour/](central/towns/pacificharbour/) | [bridges](central/towns/pacificharbour/bridges/) | 8 |
| Korovou | Central | Town | [korovou/](central/towns/korovou/) | [bridges](central/towns/korovou/bridges/) | 3 |
| Lautoka | Western | City | [lautoka/](western/city/lautoka/) | [bridges](western/city/lautoka/bridges/) | 15 |
| Nadi | Western | Town | [nadi/](western/towns/nadi/) | [bridges](western/towns/nadi/bridges/) | 8 |
| Denarau | Western | Town | [denarau/](western/towns/denarau/) | [bridges](western/towns/denarau/bridges/) | 3 named |
| Sigatoka | Western | Town | [sigatoka/](western/towns/sigatoka/) | [bridges](western/towns/sigatoka/bridges/) | 5 |
| Ba | Western | Town | [ba/](western/towns/ba/) | [bridges](western/towns/ba/bridges/) | 7 |
| Tavua | Western | Town | [tavua/](western/towns/tavua/) | [bridges](western/towns/tavua/bridges/) | 3 |
| Vatukoula | Western | Town | [vatukoula/](western/towns/vatukoula/) | [bridges](western/towns/vatukoula/bridges/) | 2 |
| Rakiraki | Western | Town | [rakiraki/](western/towns/rakiraki/) | [bridges](western/towns/rakiraki/bridges/) | 6 |

Northern and Eastern are empty for now (Viti Levu only). Villages are empty in every division.

## Bridges

Keep a `README.md` in each place's `bridges/` folder to list its bridges and their modelling status. Each listed segment is part or all of a mapped crossing, and one bridge can span several segments. Add a folder for an individual bridge when it has model files or references to keep together.
