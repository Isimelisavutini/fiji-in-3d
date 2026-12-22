#!/usr/bin/env python3
"""
Widen the live Suva map without disturbing what is already in it. Everything inside the old box stays exactly
as it is and keeps its place in its list (building numbers are used by the businesses and by some landmarks);
only what lies in the newly covered ground is added at the end.

1. Set the wider box in tools/build-suva-map.py, tools/refresh-suva-roads.py and tools/towns.json.
2. Download the tiles (see tools/build-suva-map.py) and build a fresh copy next to the overrides folder's map:
     python3 tools/build-suva-map.py <tiles> <scratch>/map.json
     mkdir -p <scratch>/roads && cp Divisions/central/city/suva/roads/street-overrides.json <scratch>/roads/
     python3 tools/refresh-suva-roads.py <tiles> <scratch>/map.json
3. python3 tools/extend-suva-map.py <scratch>/map.json Divisions/central/city/suva/map.json "22 Dec 2026"

The highway squares leave out what is inside the town boxes, so the same run trims them to the new box.
"""
import sys, json, glob, os

FRESH, LIVE, DATE = sys.argv[1:4]
new, live = json.load(open(FRESH)), json.load(open(LIVE))
X0, Z0, X1, Z1 = live['bounds']; B = new['bounds']
if not (B[0] <= X0 and B[1] <= Z0 and B[2] >= X1 and B[3] >= Z1): sys.exit('the new box must contain the old one')
if B == live['bounds']: sys.exit('the live map already covers this box')
pairs = lambda p: list(zip(p[::2], p[1::2]))
old = lambda x, z: X0 <= x <= X1 and Z0 <= z <= Z1
any_old = lambda p: any(old(*q) for q in pairs(p))
all_old = lambda p: all(old(*q) for q in pairs(p))
added = {}

def cut(p, box):
    """Clip a flat polygon to a box."""
    P = pairs(p)
    for ax, lim, sign in ((0, box[0], 1), (0, box[2], -1), (1, box[1], 1), (1, box[3], -1)):
        out = []
        for i in range(len(P)):
            a, b = P[i - 1], P[i]; ia, ib = (a[ax] - lim) * sign >= 0, (b[ax] - lim) * sign >= 0
            if ia != ib:
                u = (lim - a[ax]) / (b[ax] - a[ax]); o = round(a[1 - ax] + (b[1 - ax] - a[1 - ax]) * u, 1)
                out.append((lim, o) if ax == 0 else (o, lim))
            if ib: out.append(b)
        P = out
        if not P: return []
    return [v for q in P for v in q]

# land: the whole outline again, as it is one ring
live['land'] = new['land']

# roads and streams were kept whole when any point of them was inside the box
for k in ('roads', 'waterways'):
    more = [r for r in new[k] if not any_old(r['p'])]; live[k] += more; added[k] = len(more)
more = [p for p in new['piers'] if not any_old(p)]; live['piers'] += more

# areas were cut at the box: one that ran over the old edge gets its full shape, the rest are new
key = lambda a, p: (a['k'], tuple(sorted(set(pairs(p)))))
index = {key(a, a['p']): i for i, a in enumerate(live['areas'])}
grown = fresh = 0
for a in new['areas']:
    if all_old(a['p']): continue
    was = cut(a['p'], (X0, Z0, X1, Z1))
    i = index.get(key(a, was)) if len(was) >= 6 else None
    if i is not None: live['areas'][i]['p'] = a['p']; grown += 1; continue
    if len(was) >= 6:                                # changed on the map since: add only the parts beyond the old edge
        for box in ((B[0], B[1], B[2], Z0), (X1, Z0, B[2], Z1), (B[0], Z0, X0, Z1), (B[0], Z1, B[2], B[3])):
            p = cut(a['p'], box) if box[2] > box[0] and box[3] > box[1] else []
            if len(p) >= 6: live['areas'].append({**a, 'p': p}); fresh += 1
        continue
    live['areas'].append(a); fresh += 1
added['areas'] = {'grown': grown, 'new': fresh}

# buildings: those with a corner outside the old box were left out before
number = {}
for i, b in enumerate(new['buildings']):
    if all_old(b['p']): continue
    number[i] = len(live['buildings']); live['buildings'].append(b)
added['buildings'] = len(number)

for k in ('signals',):
    more = [q for q in new[k] if not old(*q)]; live[k] += more; added[k] = len(more)
for k in ('crossings', 'stops', 'giveWays', 'busStops'):
    more = [q for q in new[k] if not old(q['x'], q['z'])]; live[k] += more; added[k] = len(more)
T = [q for q in pairs(new['trees']) if not old(*q)]; live['trees'] += [v for q in T for v in q]; added['trees'] = len(T)
n = 0
for b in new['businesses']:
    if old(b['x'], b['z']): continue
    if b['b'] >= 0:
        if b['b'] not in number: b['b'], b['m'] = -1, 'none'
        else: b['b'] = number[b['b']]
    live['businesses'].append(b); n += 1
added['businesses'] = n
live['bounds'] = B
live['source'] += f'; widened with data downloaded {DATE}'
json.dump(live, open(LIVE, 'w'), separators=(',', ':'))

# the highways' squares: drop what the wider town box now covers
HW = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'city', 'map', 'data', 'global', 'highways')
inb = lambda x, z: B[0] <= x <= B[2] and B[1] <= z <= B[3]
for f in glob.glob(os.path.join(HW, '*.json')):
    m = json.load(open(f)); roads = []; changed = False
    for r in m['roads']:
        run = []; P = pairs(r['p'])
        if not any(inb(*q) for q in P): roads.append(r); continue
        changed = True
        for q in P + [None]:
            if q is None or inb(*q):
                if len(run) > 1: roads.append({**r, 'p': [v for c in run for v in c]})
                run = []
            else: run.append(q)
    if not changed: continue
    m['roads'] = roads
    m['signals'] = [q for q in m['signals'] if not inb(*q)]; m['crossings'] = [c for c in m['crossings'] if not inb(c['x'], c['z'])]
    xs = [v for r in roads for v in r['p'][::2]]; zs = [v for r in roads for v in r['p'][1::2]]
    m['bounds'] = [min(xs), min(zs), max(xs), max(zs)]
    json.dump(m, open(f, 'w'), separators=(',', ':')); added.setdefault('highway squares trimmed', []).append(os.path.basename(f))
print(json.dumps(added))
