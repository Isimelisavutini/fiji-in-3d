# Repository structure and maintenance

The project has two browser entry points. Vercel redirects the site root to `/city/`. The city renders real map geometry and original models. The journey is a separate scroll-driven landscape with its own content and accessibility modes.

| Area | Owns |
| --- | --- |
| `city/index.html`, `city/main.js` | City page, camera controls, loading, scene composition and frame updates |
| `city/map/data/places/<id>/map.json` | Generated map for one place |
| `city/map/data/areas.json` | Generated lookup for lazily loaded towns and highway tiles |
| `city/map/data/global/highways/`, `city/map/data/global/island.json` | Shared geographic layers |
| `city/map/`, `city/world/`, `city/life/` | Map rendering, environment, traffic and pedestrians |
| [`city/divisions/`](../city/divisions/) | One home folder per place, by division: `city/divisions/<central\|western\|northern\|eastern>/<city\|towns\|villages>/<id>/`. Holds the place's named buildings (`buildings/<kind>/<place>/`, a model and the `site.js` that sets it on its real outline), its bridge inventory (`bridges/`) and its own look (`style.js`). `index.js` gives each place's division and group. Suva is in `central/city/`, Lautoka in `western/city/`; Northern, Eastern and every `villages/` folder are empty for now |
| `city/buildings/`, `city/characters/`, `city/vehicles/`, `city/trees/`, `city/props/` | Reusable model catalogues shared by every place, previewed in `city/showroom.html` |
| `journey/` | Separate landscape, timeline, route and content |
| `src/components/suva/`, `src/main.tsx` | Suva VR scene (React Three Fiber + WebXR), sorted like the city: `hotels/holiday-inn-suva/`, `hotels/grand-pacific-hotel/`, `government/government-buildings/`, `waterfront/` (seawall and harbour water), with the scene and the GPS mount at the top. `npm run build` type-checks it and bundles it into `vr/` (ignored by Git), served at `/vr/` |
| `tools/`, `tests/` | OpenStreetMap generation and project checks |

## Updating a place

1. Find the existing ID and bounds in `tools/towns.json`. Keep the ID stable because the loader and manifest use it.
2. Follow the generator commands in [the city guide](../city/README.md). Write generated output to `city/map/data/places/<id>/map.json`.
3. Run `python3 tools/build-manifest.py` and inspect the resulting change. Suva is the default map and is loaded outside the area manifest.
4. Run `npm test`, then serve the repository over HTTP and open `/city/`. Use Go to… to visit the changed place. Keep OpenStreetMap attribution visible.

## Preparing for VR

Keep tour stops and credits with their place. Start with Suva and store reviewed stop coordinates and headings with its map. Introduce a separately testable camera and input module before adding headset control. Today `city/main.js` uses the orbit target for streaming and nearby detail, so the VR path will need to use the player's world position. Start with a bounded Suva tour and measure frame stability on a headset before widening the route.

Watch two maintenance points as coverage grows. Failed area loads are cached in the current loader, which can prevent retry after a temporary network failure. The map generator and runtime also use a Suva-based world coordinate frame, so test precision on a distant island before committing to countrywide coverage.

## Place branches and global updates

Use `town/<id>` for work specific to one place. The thirteen current IDs are `suva`, `navua`, `nausori`, `pacificharbour`, `sigatoka`, `nadi`, `denarau`, `lautoka`, `ba`, `tavua`, `vatukoula`, `rakiraki` and `korovou`. Keep place content in that place's folder under `city/divisions/`, and its generated map in `city/map/data/places/<id>/` (the /vr/ scene reads maps there). A new place gets a folder in the right division and group, a line in `city/divisions/index.js`, and its own branch. Open a pull request to `main` after testing the place. Regenerate the shared area manifest when a map changes its bounds, centre or listed landmarks.

Keep shared geography in `city/map/data/global/`. Changes to this folder can affect every place. Review global work separately on a branch from `main`, merge it into `main`, then merge `main` into the active branches so they inherit the approved global folder and any loader or generator changes it needs. Merge without force so branch-specific work is preserved. After syncing, compare `git rev-parse main:city/map/data/global` with `git rev-parse HEAD:city/map/data/global` on the target branch. Equal Git tree IDs confirm the entire folder matches.

## Enrich a place with OpenGeoWorld

[OpenGeoWorld](https://github.com/perezjoan/opengeoworld) can export local areas as GeoJSON. Build one or more areas for a place, export their GeoJSON, then run:

```sh
python3 tools/import-opengeoworld.py denarau /path/to/denarau.geojson
python3 tools/import-opengeoworld.py denarau /path/to/denarau.geojson --write
```

Use any place ID from `tools/towns.json`. The importer reports coverage before writing. It imports only OpenStreetMap-sourced mapped or measured heights on uniquely matching full building outlines and skips estimates, raised parts, conflicts, and venue footprints. Keep a record of the exports used and rerun the import after regenerating the maps. Send multiple overlapping exports in one command so conflicts are detected together.

Use the city and WebXR views to check the chosen neighborhood. Virtual City continues to provide its own roads, terrain, landmark models, and facade materials. This workflow does not import aerial imagery or OpenGeoWorld's generated facades.

### First height release

The 28 November 2026 audit checked all 13 place bounds against OpenStreetMap. It published 51 explicit metre heights on uniquely matching existing footprints: 9 in Suva, 41 in Sigatoka, and 1 in Lautoka. Other towns keep their existing heights and storey data. The published values live in `city/map/mapped-building-heights.js`; both the city and WebXR read them. This batch used the OpenStreetMap API directly and the same matching rules as the OpenGeoWorld importer. Storey counts were not converted into new metre heights.
