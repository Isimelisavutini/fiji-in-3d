#!/usr/bin/env python3
"""
The outline of Viti Levu, so the land between the towns is land and not sea.
From the island's OpenStreetMap relation (place=island, relation 4097004), simplified to about 25 m:
  curl -A "virtual-city-map-builder/1.0" -o rel-4097004.osm https://api.openstreetmap.org/api/0.6/relation/4097004/full
  python3 tools/build-island.py rel-4097004.osm city/map/data/global/island.json
Same origin and axes as the other maps (x metres east, z metres south of Albert Park, Suva).
Map data (c) OpenStreetMap contributors, ODbL.
"""
import sys, json, math, os
import xml.etree.ElementTree as ET
SRC, OUT = sys.argv[1], sys.argv[2]
LAT0, LON0 = -18.140, 178.435
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110574
def xy(lat, lon): return ((lon - LON0) * KX, (LAT0 - lat) * KZ)
root = ET.parse(SRC).getroot()
nodes = {n.get('id'): xy(float(n.get('lat')), float(n.get('lon'))) for n in root.iter('node')}
ways = {w.get('id'): [n.get('ref') for n in w.findall('nd')] for w in root.iter('way')}
rel = next(r for r in root.iter('relation') if r.get('id') == '4097004')
outer = [list(ways[m.get('ref')]) for m in rel.findall('member') if m.get('type') == 'way' and m.get('role') == 'outer' and m.get('ref') in ways]
# join the pieces end to end (either way round) into closed rings
rings = []
while outer:
    ch = outer.pop(0); grew = True
    while grew and ch[0] != ch[-1]:
        grew = False
        for w in outer:
            if w[0] == ch[-1]: ch += w[1:]
            elif w[-1] == ch[-1]: ch += w[::-1][1:]
            elif w[-1] == ch[0]: ch = w[:-1] + ch
            elif w[0] == ch[0]: ch = w[::-1][:-1] + ch
            else: continue
            outer.remove(w); grew = True; break
    rings.append(ch)
def simplify(p, tol):                       # Douglas-Peucker, iterative
    keep = [False] * len(p); keep[0] = keep[-1] = True; stack = [(0, len(p) - 1)]
    while stack:
        i, j = stack.pop(); a, b = p[i], p[j]; dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz) or 1e-9
        best, k = -1, -1
        for m in range(i + 1, j):
            d = abs((p[m][0] - a[0]) * dz - (p[m][1] - a[1]) * dx) / L
            if d > best: best, k = d, m
        if best > tol: keep[k] = True; stack += [(i, k), (k, j)]
    return [q for q, f in zip(p, keep) if f]
out = []
for ch in rings:
    p = [nodes[n] for n in ch if n in nodes]
    if len(p) < 10: continue
    k = max(range(len(p)), key=lambda m: (p[m][0] - p[0][0]) ** 2 + (p[m][1] - p[0][1]) ** 2)   # a closed ring: simplify it in two halves
    s = simplify(p[:k + 1], 25)[:-1] + simplify(p[k:], 25)
    out.append([round(v, 1) for q in s[:-1] for v in q])
out.sort(key=len, reverse=True)
xs = [v for r in out for v in r[0::2]]; zs = [v for r in out for v in r[1::2]]
json.dump({'id': 'island', 'name': 'Viti Levu', 'attribution': 'Map data © OpenStreetMap contributors, ODbL', 'origin': [LAT0, LON0],
           'bounds': [min(xs), min(zs), max(xs), max(zs)], 'land': out}, open(OUT, 'w'), separators=(',', ':'))
print('rings', len(out), 'points', sum(len(r) // 2 for r in out), 'closed', sum(1 for r in rings if r[0] == r[-1]), 'of', len(rings), 'bytes', os.path.getsize(OUT))
