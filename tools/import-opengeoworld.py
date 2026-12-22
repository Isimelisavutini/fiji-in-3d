#!/usr/bin/env python3
"""Merge compatible OpenGeoWorld building heights into one Virtual City map."""
import argparse
import json
import math
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MIN_HEIGHT, MAX_HEIGHT = 2, 250


def footprint(vertices):
    if len(vertices) > 1 and vertices[0] == vertices[-1]:
        vertices = vertices[:-1]
    return sorted(vertices)


def cell(vertices):
    count = len(vertices)
    return tuple(math.floor(sum(v[axis] for v in vertices) / count) for axis in (0, 1))


def merge(city, exports):
    lat, lon = city['origin']
    metres_east = 111320 * math.cos(math.radians(lat))
    index = defaultdict(list)
    for i, building in enumerate(city['buildings']):
        if building.get('v') or 'h' in building:
            continue
        values = building['p']
        ring = footprint(list(zip(values[::2], values[1::2])))
        if len(ring) >= 3:
            index[cell(ring)].append((i, ring))

    matches = defaultdict(set)
    for export in exports:
        if export.get('type') != 'FeatureCollection':
            raise ValueError('Expected an OpenGeoWorld GeoJSON FeatureCollection')
        for feature in export['features']:
            props = feature.get('properties') or {}
            geom = feature.get('geometry') or {}
            height = props.get('total_height_m')
            source = str(props.get('source') or '').casefold()
            if (props.get('layer') != 'building' or geom.get('type') != 'Polygon'
                    or props.get('height_from') not in ('mapped', 'measured')
                    or not ('openstreetmap' in source or source.startswith('osm'))
                    or props.get('min_height_m', 0) != 0
                    or isinstance(height, bool) or not isinstance(height, (int, float))
                    or not MIN_HEIGHT <= height <= MAX_HEIGHT):
                continue
            rings = geom['coordinates']
            if len(rings) != 1:
                continue
            ring = footprint([((x - lon) * metres_east, (lat - y) * 110574)
                              for x, y, *_ in rings[0]])
            if len(ring) < 3 or any(not math.isfinite(v) for point in ring for v in point):
                continue
            cx, cz = cell(ring)
            candidates = []
            for x in range(cx - 1, cx + 2):
                for z in range(cz - 1, cz + 2):
                    for i, existing in index[x, z]:
                        if len(ring) == len(existing) and all(
                                any(math.dist(p, q) <= 0.2 for q in existing) for p in ring) and all(
                                any(math.dist(q, p) <= 0.2 for p in ring) for q in existing):
                            candidates.append(i)
            if len(candidates) == 1:
                matches[candidates[0]].add((round(height, 2), props['height_from']))

    applied = 0
    for i, values in matches.items():
        if len(values) != 1:
            continue
        height, provenance = values.pop()
        city['buildings'][i]['h'] = height
        city['buildings'][i]['hs'] = provenance
        applied += 1
    if applied:
        city['buildingHeightSource'] = 'OpenStreetMap contributors (ODbL), via OpenGeoWorld'
    return applied


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('place')
    parser.add_argument('geojson', nargs='+', type=Path)
    parser.add_argument('--write', action='store_true', help='Update the existing map; default is a dry run')
    args = parser.parse_args()
    towns = json.loads((ROOT / 'tools/towns.json').read_text(encoding='utf-8'))
    if args.place not in towns:
        parser.error(f"Unknown place: {args.place}")
    matches = [m for g in ('cities', 'towns') for m in (ROOT / g).glob(f'{args.place}/map.json')]
    if len(matches) != 1: raise ValueError(f'Expected one map for {args.place}')
    path = matches[0]
    city = json.loads(path.read_text(encoding='utf-8'))
    applied = merge(city, (json.loads(p.read_text(encoding='utf-8')) for p in args.geojson))
    if args.write and applied:
        with path.open('w', encoding='utf-8') as output:
            json.dump(city, output, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
            output.write('\n')
    print(f'{args.place}: {applied} of {len(city["buildings"])} footprints enriched'
          + ('' if args.write else ' (dry run)'))


if __name__ == '__main__':
    main()
