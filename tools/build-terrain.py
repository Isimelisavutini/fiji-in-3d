#!/usr/bin/env python3
"""
Ground heights for Viti Levu, from the Copernicus DEM (GLO-30, about 30 m), so the island rises from
the sea to Suva's ridges and the mountains of the interior.

Download the four 1-degree tiles that cover the island (free, no sign-in):
  for t in S18_00_E177 S18_00_E178 S19_00_E177 S19_00_E178; do
    n=Copernicus_DSM_COG_10_${t}_00_DEM
    curl -o $n.tif https://copernicus-dem-30m.s3.amazonaws.com/$n/$n.tif
  done
  pip install numpy scipy pillow tifffile imagecodecs
  python3 tools/build-terrain.py <folder with the .tif files> city/map/data/global/terrain

The DEM is a surface model: it includes roofs and tree tops. A grey-scale opening (about 150 m)
takes off buildings and most of the canopy, then a light blur smooths the 30 m steps, so roads and
buildings can sit on it. Heights outside the island's OpenStreetMap outline go below the sea.

Output, in the shared world frame (x metres east, z metres south of Albert Park, Suva):
  index.json      grid sizes, the list of fine tiles, the height encoding and the credit line
  island.png      the whole island on a coarse 240 m grid (always loaded)
  t_<tx>_<tz>.png 4.8 km squares on a 30 m grid (161 x 161 samples, edges shared), loaded near the camera
Heights are packed in the red and green bytes of an RGB PNG: h = (R * 256 + G) / 10 - 10 metres.

Contains modified Copernicus Sentinel data / Copernicus DEM (c) DLR e.V. 2010-2014 and
(c) Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA.
"""
import sys, os, json, math, glob
import numpy as np
import tifffile
from scipy import ndimage
from PIL import Image, ImageDraw

SRC, OUT = sys.argv[1], sys.argv[2]
ROOT = os.path.join(os.path.dirname(__file__), '..')
LAT0, LON0 = -18.140, 178.435
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110574
CELL, TILE, COARSE = 30, 4800, 240          # metres
N = TILE // CELL                              # cells per tile side (161 samples)
SEABED = -4.0                                 # metres, just below the sea plane outside the coast

# 1. mosaic the 1-degree tiles into one raster, north row first
tiles = sorted(glob.glob(os.path.join(SRC, 'Copernicus_DSM_COG_10_*_DEM.tif')))
lat_top, lon_left, px = None, None, 1 / 3600
parts = {}
for f in tiles:
    with tifffile.TiffFile(f) as t:
        page = t.pages[0]; a = page.asarray().astype(np.float32)
        tie = page.tags['ModelTiepointTag'].value; scale = page.tags['ModelPixelScaleTag'].value
        parts[f] = (a, tie[3], tie[4], scale[0], scale[1])
lon0 = min(p[1] for p in parts.values()); lat1 = max(p[2] for p in parts.values())
sx = min(p[3] for p in parts.values()); sy = min(p[4] for p in parts.values())
W = round((max(p[1] + p[0].shape[1] * p[3] for p in parts.values()) - lon0) / sx)
H = round((lat1 - min(p[2] - p[0].shape[0] * p[4] for p in parts.values())) / sy)
dem = np.zeros((H, W), np.float32)
for a, lo, la, ssx, ssy in parts.values():
    r, c = round((lat1 - la) / sy), round((lo - lon0) / sx)
    dem[r:r + a.shape[0], c:c + a.shape[1]] = a
print('mosaic', dem.shape, 'max', dem.max())

# 2. bare-ish earth: no negative land, roofs and canopy opened off, 30 m steps blurred
dem = np.maximum(dem, 0)
dem = ndimage.grey_opening(dem, size=(5, 5))
dem = ndimage.gaussian_filter(dem, 1.5)

# 3. resample to the world grid over the island's bounds
island = json.load(open(os.path.join(ROOT, 'city/map/data/global/island.json')))
bx0, bz0, bx1, bz1 = island['bounds']
gx0, gz0 = math.floor(bx0 / TILE) * TILE, math.floor(bz0 / TILE) * TILE
gx1, gz1 = math.ceil(bx1 / TILE) * TILE, math.ceil(bz1 / TILE) * TILE
nx, nz = (gx1 - gx0) // CELL + 1, (gz1 - gz0) // CELL + 1
xs = gx0 + np.arange(nx) * CELL; zs = gz0 + np.arange(nz) * CELL
X, Z = np.meshgrid(xs, zs)
lat = LAT0 - Z / KZ; lon = LON0 + X / KX
# GLO-30 tie points mark pixel corners; sample at pixel centres
rows = (lat1 - lat) / sy - 0.5; cols = (lon - lon0) / sx - 0.5
grid = ndimage.map_coordinates(dem, [rows, cols], order=1, mode='nearest').astype(np.float32)
del X, Z, lat, lon, rows, cols
print('world grid', grid.shape)

# 4. the island outline: land keeps its height (at least 0.3 m), the rest drops below the sea
mask = Image.new('L', (nx, nz), 0); d = ImageDraw.Draw(mask)
for r in island['land']:
    d.polygon([((r[i] - gx0) / CELL, (r[i + 1] - gz0) / CELL) for i in range(0, len(r), 2)], fill=1)
land = np.array(mask, bool)
# grow by one cell so the coast never shows a sliver of sea between the outline and the slope
land = ndimage.binary_dilation(land)
grid = np.where(land, np.maximum(grid, 0.3), SEABED).astype(np.float32)

def encode(h):
    v = np.clip(np.round((h + 10) * 10), 0, 65535).astype(np.uint16)
    rgb = np.zeros(h.shape + (3,), np.uint8); rgb[..., 0] = v >> 8; rgb[..., 1] = v & 255
    return Image.fromarray(rgb, 'RGB')

os.makedirs(OUT, exist_ok=True)
for f in glob.glob(os.path.join(OUT, 't_*.png')): os.remove(f)
name = lambda n: ('m' + str(-n)) if n < 0 else str(n)
fine = []
for tz in range(gz0 // TILE, gz1 // TILE):
    for tx in range(gx0 // TILE, gx1 // TILE):
        c0, r0 = (tx * TILE - gx0) // CELL, (tz * TILE - gz0) // CELL
        if not land[r0:r0 + N + 1, c0:c0 + N + 1].any(): continue
        encode(grid[r0:r0 + N + 1, c0:c0 + N + 1]).save(os.path.join(OUT, f't_{name(tx)}_{name(tz)}.png'), optimize=True)
        fine.append([tx, tz])
step = COARSE // CELL
coarse = grid[::step, ::step]
encode(coarse).save(os.path.join(OUT, 'island.png'), optimize=True)
json.dump({
    'id': 'terrain', 'name': 'Viti Levu ground heights',
    'attribution': 'Heights: Copernicus DEM GLO-30, (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA',
    'encoding': 'h = (R * 256 + G) / 10 - 10',
    'origin': {'lat': LAT0, 'lon': LON0},
    'seabed': SEABED,
    'fine': {'cell': CELL, 'tile': TILE, 'size': N + 1, 'tiles': fine},
    'coarse': {'cell': COARSE, 'x0': gx0, 'z0': gz0, 'w': coarse.shape[1], 'h': coarse.shape[0], 'file': 'island.png'}
}, open(os.path.join(OUT, 'index.json'), 'w'), separators=(',', ':'))
print(len(fine), 'fine tiles; coarse', coarse.shape, 'max', float(grid.max()))
