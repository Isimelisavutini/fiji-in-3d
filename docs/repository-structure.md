# Repository structure and maintenance

The project has two browser entry points. Vercel redirects the site root to `/city/`. The city renders real map geometry and original models. The journey is a separate scroll-driven landscape with its own content and accessibility modes.

| Area | Owns |
| --- | --- |
| `city/index.html`, `city/main.js` | City page, camera controls, loading, scene composition and frame updates |
| `city/map/data/places/<id>/map.json` | Generated map for one place |
| `city/map/data/areas.json` | Generated lookup for lazily loaded towns and highway tiles |
| `city/map/data/highways/`, `city/map/data/island.json` | Shared geographic layers |
| `city/map/`, `city/world/`, `city/life/` | Map rendering, environment, traffic and pedestrians |
| `city/buildings/`, `city/characters/`, `city/vehicles/`, `city/trees/`, `city/props/` | Reusable model catalogues, previewed in `city/showroom.html` |
| `journey/` | Separate landscape, timeline, route and content |
| `tools/`, `tests/` | OpenStreetMap generation and project checks |

## Updating a place

1. Find the existing ID and bounds in `tools/towns.json`. Keep the ID stable because the loader and manifest use it.
2. Follow the generator commands in [the city guide](../city/README.md). Write generated output to `city/map/data/places/<id>/map.json`.
3. Run `python3 tools/build-manifest.py` and inspect the resulting change. Suva is the default map and is loaded outside the area manifest.
4. Run `npm test`, then serve the repository over HTTP and open `/city/`. Use Go to… to visit the changed place. Keep OpenStreetMap attribution visible.

## Preparing for VR

Keep tour stops and credits with their place. Start with Suva and store reviewed stop coordinates and headings with its map. Introduce a separately testable camera and input module before adding headset control. Today `city/main.js` uses the orbit target for streaming and nearby detail, so the VR path will need to use the player's world position. Start with a bounded Suva tour and measure frame stability on a headset before widening the route.

Watch two maintenance points as coverage grows. Failed area loads are cached in the current loader, which can prevent retry after a temporary network failure. The map generator and runtime also use a Suva-based world coordinate frame, so test precision on a distant island before committing to countrywide coverage.
