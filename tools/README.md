# Fiji geospatial tools

Run from the repository root using Python 3.10+:

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install requests numpy rasterio pyproj
python tools/fetch-fiji-lulc.py
```

The script tries Pacific Data Hub's 2022 dataset first, then 2021 if acquisition fails.
Use `--year 2021` to select the earlier dataset explicitly. The publisher lists classes
1–8; the script checks actual unmasked integer values, logs the source nodata and CRS
for each file, and fails if unexpected codes or missing classes occur. Inspect the
inventory and source legend before distributing outputs. ODbL attribution and source
URLs are recorded in the metadata. Source data resolution is 10 m; the default exported
grid samples at 60 m to keep the browser payload small. To export a smaller Suva AOI
at 10 m: `python tools/fetch-fiji-lulc.py --bounds -4000 -4000 4000 4000 --cell 10`.

Raw archives and TIFFs go to data/raw/lulc/. The generated binary byte grid and JSON
metadata go to city/map/data/global/fiji-lulc.bin and fiji-lulc-meta.json.
No source rasters are committed. The grid uses 0 for output nodata; the metadata
records each source's original nodata. Pixels are sampled with nearest-neighbor
resampling. Original split Tikina files remain separate; GDAL transforms each
source CRS independently to the EPSG:4326 extent corresponding to the existing
Albert Park approximate local frame. The Viti Levu exporter rejects crossing AOIs.
For future Fiji-wide exports, split geographic AOIs at 180 before exporting;
use pyproj Transformer.from_crs('EPSG:4326','EPSG:3460',always_xy=True) for
projected preprocessing and its reverse before applying the existing city frame.
EPSG:3460 is not the renderer's local coordinate system.

Outer terrain is opt-in: call terrain.enableOuterTerrain(), then await
terrain.prefetchOuterHeight(x,z) before using terrain.heightAt(x,z) outside local
coverage. Missing remote samples return NaN; callers must defer geometry until finite.
Existing local grids always win. This does not add an outer-island mesh manager
or new island map geometry. AWS terrain tiles may use a different vertical datum
and include vegetation/structures; do not assume surveyed heights.

Verification:

```sh
npm ci
npm test
npm run build
python3 -m http.server 8000
```

Open http://localhost:8000/city/ and inspect Suva and Denarau with and without
generated LULC data. Existing OSM town tint layers override LULC where present.
The Node tests exercise synthetic height grids, not measured Albert Park elevation
or live AWS tiles.

## Suva road layer refresh (`refresh-suva-roads.py`)

Updates only the roads, traffic signals, crossings and stop / give-way signs in
`Divisions/central/city/suva/map.json` from current OpenStreetMap tiles (same four tiles as
`build-suva-map.py`), keeping buildings and businesses as they are. Measured street widths and
clearway streets that OSM lacks go in `Divisions/central/city/suva/roads/street-overrides.json`
and are baked in on each run:

```sh
python3 tools/refresh-suva-roads.py path/to/tiles Divisions/central/city/suva/map.json
```
