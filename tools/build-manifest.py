#!/usr/bin/env python3
"""
Write city/map/data/areas.json, the list of areas the city loads as the camera comes near:
each generated town in tools/towns.json (except Suva, which always loads) and each 10 km
highway square in city/map/data/global/highways/. The island outline loads separately.
  python3 tools/build-manifest.py
"""
import json, os, glob
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', 'city', 'map', 'data')
towns = json.load(open(os.path.join(HERE, 'towns.json')))
old = {a['id']: a for a in json.load(open(os.path.join(DATA, 'areas.json')))} if os.path.exists(os.path.join(DATA, 'areas.json')) else {}
out = []
for tid, (name, box) in towns.items():
    if tid == 'suva': continue
    matches = [m for g in ('cities', 'towns') for m in glob.glob(os.path.join(HERE, '..', g, tid, 'map.json'))]
    if not matches: continue
    if len(matches) != 1: raise ValueError(f'Ambiguous map folder for {tid}')
    f = matches[0]
    relative_path = os.path.relpath(f, DATA).replace(os.sep, '/')
    if not os.path.exists(f): continue
    m = json.load(open(f))
    centre = m.get('centre') or old.get(tid, {}).get('centre')
    if not centre: b = m['bounds']; centre = {'x': (b[0] + b[2]) / 2, 'z': (b[1] + b[3]) / 2}
    seen, places = set(), []
    for p in m.get('places', []):
        n = p['n'].strip()
        if n.lower() in seen or n.isupper(): continue
        seen.add(n.lower()); places.append([name + ': ' + n, p['x'], p['z']])
    out.append({'id': tid, 'name': name, 'file': relative_path, 'kind': 'town', 'bounds': m['bounds'], 'centre': centre, 'places': places if tid == 'denarau' else places[:8]})
for f in sorted(glob.glob(os.path.join(DATA, 'global', 'highways', '*.json'))):
    m = json.load(open(f))
    out.append({'id': m['id'], 'name': m['name'], 'file': 'global/highways/' + os.path.basename(f), 'kind': 'highways', 'bounds': m['bounds']})
json.dump(out, open(os.path.join(DATA, 'areas.json'), 'w'), indent=1)
print(len(out), 'areas:', sum(a['kind'] == 'town' for a in out), 'towns,', sum(a['kind'] == 'highways' for a in out), 'highway squares')
