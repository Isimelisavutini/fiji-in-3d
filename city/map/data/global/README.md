# Global map data

This folder holds the shared island outlines, highway tiles and ground heights (`terrain/`, from the Copernicus DEM, built by `tools/build-terrain.py`) used by all places, and Viti Levu's rivers, creeks, lakes and coastline (`water/`, from OpenStreetMap, built by `tools/fetch-viti-levu-water.mjs`). Place-specific maps and tours belong under `../places/<id>/`.

See the [branch and maintenance guide](../../../../docs/repository-structure.md) for how to review and sync global changes across branches.
