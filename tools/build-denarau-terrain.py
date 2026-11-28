#!/usr/bin/env python3
"""Build Denarau's coast-masked 15 m render grid from 30 m Copernicus DSM."""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

X0, Z0, CELL, SIZE = -114540, -42510, 15, 301
TILE, BASE_CELL = 4800, 30


def interpolate(a, x, y, triangular=False):
    i = np.clip(x.astype(int), 0, a.shape[1] - 2)
    j = np.clip(y.astype(int), 0, a.shape[0] - 2)
    u, v = np.clip(x - i, 0, 1), np.clip(y - j, 0, 1)
    nw, ne, sw, se = a[j, i], a[j, i+1], a[j+1, i], a[j+1, i+1]
    if triangular:
        return np.where(u+v <= 1, nw+(ne-nw)*u+(sw-nw)*v,
                        se+(sw-se)*(1-u)+(ne-se)*(1-v))
    return (nw*(1-u)+ne*u)*(1-v)+(sw*(1-u)+se*u)*v


def extreme(a, fn):
    padded = np.pad(a, 1, mode='edge')
    return fn(np.lib.stride_tricks.sliding_window_view(padded, (3, 3)), axis=(-2, -1))


def build(source, map_path, base, output):
    place = json.loads(map_path.read_text())
    lat0, lon0 = place['origin']
    xs, zs = np.meshgrid(X0 + np.arange(SIZE)*CELL, Z0 + np.arange(SIZE)*CELL)
    with Image.open(source) as dem:
        sx, sy, _ = dem.tag_v2[33550]
        _, _, _, west, north, _ = dem.tag_v2[33922]
        cols = (lon0 + xs/(111320*math.cos(math.radians(lat0))) - west)/sx - 0.5
        rows = (north - lat0 + zs/110574)/sy - 0.5
        x0, x1 = math.floor(cols.min())-3, math.ceil(cols.max())+4
        y0, y1 = math.floor(rows.min())-3, math.ceil(rows.max())+4
        if not (0 <= x0 < x1 <= dem.width and 0 <= y0 < y1 <= dem.height):
            raise ValueError('Denarau lies outside the DSM tile')
        raw = np.asarray(dem.crop((x0, y0, x1, y1)), dtype=float)
    # Remove isolated roofs and canopy peaks without broad smoothing of low relief.
    cleaned = extreme(extreme(raw, np.min), np.max)
    ground = interpolate(cleaned, cols-x0, rows-y0)

    mask = Image.new('1', (SIZE, SIZE), 0)
    draw = ImageDraw.Draw(mask)
    for ring in place['land']:
        draw.polygon(list(zip((np.asarray(ring[::2])-X0)/CELL,
                              (np.asarray(ring[1::2])-Z0)/CELL)), fill=1)
    land = np.asarray(mask, dtype=bool)
    # Negative samples describe a render-only offshore surface, never measured bathymetry.
    h = np.where(land, np.maximum(ground, 0.2), -0.6)

    # Match the surrounding terrain exactly at the patch edge.
    base_h = np.full(h.shape, -4.0)
    tx, tz = xs // TILE, zs // TILE
    name = lambda n: f'm{-n}' if n < 0 else str(n)
    for a, b in set(zip(tx.flat, tz.flat)):
        png = np.asarray(Image.open(base/f't_{name(a)}_{name(b)}.png').convert('RGB'), dtype=np.uint16)
        original = (png[:,:,0]*256 + png[:,:,1])/10 - 10
        sel = (tx == a) & (tz == b)
        base_h[sel] = interpolate(original, (xs[sel]-a*TILE)/BASE_CELL,
                                  (zs[sel]-b*TILE)/BASE_CELL, triangular=True)
    edge = np.minimum.reduce([xs-X0, X0+(SIZE-1)*CELL-xs, zs-Z0, Z0+(SIZE-1)*CELL-zs])
    alpha = np.clip(edge/60, 0, 1)
    h = base_h*(1-alpha)+h*alpha
    q = np.round((h+10)*10).astype(np.uint16)
    rgb = np.zeros(h.shape+(3,), dtype=np.uint8)
    rgb[:,:,0], rgb[:,:,1] = q >> 8, q & 255
    Image.fromarray(rgb).save(output, optimize=True)
    core = land & (edge >= 60)
    print('Land elevations (approx. metres relative to model sea level):',
          np.round(np.percentile(h[core], [0, 50, 95, 100]), 2).tolist())
    assert np.all(h[core] > 0) and np.all(h[~land & (edge >= 60)] < 0)
    assert np.max(np.abs(h[edge == 0] - base_h[edge == 0])) < 1e-6


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for arg in ('surface', 'map', 'base', 'output'):
        parser.add_argument(arg, type=Path)
    args = parser.parse_args()
    build(args.surface, args.map, args.base, args.output)
