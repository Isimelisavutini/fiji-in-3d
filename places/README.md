# Places

Every place has one home folder, in one of two top-level folders:

```text
cities/<id>/    Suva, Lautoka
towns/<id>/     Nadi, Denarau, Sigatoka, Ba, Tavua, Vatukoula, Rakiraki, Nausori, Navua, Pacific Harbour, Korovou
```

Inside a place folder:

```text
README.md     what is here
map.json      the place's map
buildings/    named places, one folder each (Suva groups its buildings by ward in wards/)
bridges/      the bridge inventory and models
style.js      the place's own look, when it has one
```

[`index.js`](index.js) lists the division (Central, Western, Northern, Eastern) and group of each place for the game, so a
place's division is a label and not a folder. Villages and the Northern and Eastern divisions have no places yet.

`cities/` is worked on from the `cities` branch and `towns/` from the `towns` branch. See [docs/BRANCHES.md](../docs/BRANCHES.md).

| Place | Division | Group | Folder | Bridges | Bridge map segments |
| --- | --- | --- | --- | --- | ---: |
| Suva | Central | City | [suva/](../cities/suva/) | [bridges](../cities/suva/bridges/) | 19 |
| Nausori | Central | Town | [nausori/](../towns/nausori/) | [bridges](../towns/nausori/bridges/) | 5 |
| Navua | Central | Town | [navua/](../towns/navua/) | [bridges](../towns/navua/bridges/) | 9 |
| Pacific Harbour | Central | Town | [pacificharbour/](../towns/pacificharbour/) | [bridges](../towns/pacificharbour/bridges/) | 8 |
| Korovou | Central | Town | [korovou/](../towns/korovou/) | [bridges](../towns/korovou/bridges/) | 3 |
| Lautoka | Western | City | [lautoka/](../cities/lautoka/) | [bridges](../cities/lautoka/bridges/) | 15 |
| Nadi | Western | Town | [nadi/](../towns/nadi/) | [bridges](../towns/nadi/bridges/) | 8 |
| Denarau | Western | Town | [denarau/](../towns/denarau/) | [bridges](../towns/denarau/bridges/) | 3 named |
| Sigatoka | Western | Town | [sigatoka/](../towns/sigatoka/) | [bridges](../towns/sigatoka/bridges/) | 5 |
| Ba | Western | Town | [ba/](../towns/ba/) | [bridges](../towns/ba/bridges/) | 7 |
| Tavua | Western | Town | [tavua/](../towns/tavua/) | [bridges](../towns/tavua/bridges/) | 3 |
| Vatukoula | Western | Town | [vatukoula/](../towns/vatukoula/) | [bridges](../towns/vatukoula/bridges/) | 2 |
| Rakiraki | Western | Town | [rakiraki/](../towns/rakiraki/) | [bridges](../towns/rakiraki/bridges/) | 6 |

## Bridges

Keep a `README.md` in each place's `bridges/` folder to list its bridges and their modelling status. Each listed segment is part or all of a mapped crossing, and one bridge can span several segments. Add a folder for an individual bridge when it has model files or references to keep together.
