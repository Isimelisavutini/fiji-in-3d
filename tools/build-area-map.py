#!/usr/bin/env python3
"""
Turn OpenStreetMap extracts of a town on Viti Levu (Navua, Nausori, Lautoka, Nadi...), or of the highways between the
towns, into a map file the city loads (city/map/data/places/<area>/map.json). The same origin and axes as
the Suva map are used, so every area sits in its true place: x metres east, z metres south of the
origin near Albert Park, Suva.

Map data (c) OpenStreetMap contributors, available under the Open Database Licence (ODbL):
https://www.openstreetmap.org/copyright . The city credits this on screen.

Towns (whole town: roads, buildings, land use, rivers, coastline):
  curl -A "virtual-city-map-builder/1.0" -o navua/navua.osm \
    "https://api.openstreetmap.org/api/0.6/map?bbox=178.150,-18.235,178.190,-18.200"
  python3 tools/build-area-map.py town navua "Navua" 178.150,-18.235,178.190,-18.200 navua/*.osm Divisions/central/towns/navua/map.json
  (Nausori: bbox 178.515,-18.045,178.555,-18.015)

Highways (only the trunk and primary roads: Queens Road and the King's Highway round Viti Levu),
from 0.02 degree tiles that follow the road (tools/flood-highways.py downloads them), written as one
file per 10 km square into a folder:
  python3 tools/build-area-map.py highways hw "Queens Road and King's Highway" \
    -- corridor/*.osm city/map/data/global/highways
  Stretches inside the town boxes (tools/towns.json) are left out (each town has its own roads).
Then python3 tools/build-manifest.py writes city/map/data/areas.json.
"""
import sys, json, math, os
import xml.etree.ElementTree as ET

MODE, ID, NAME, BOX = sys.argv[1:5]
FILES, OUT = sys.argv[5:-1], sys.argv[-1]
LAT0, LON0 = -18.140, 178.435
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110574
def xy(lat, lon): return (round((lon - LON0) * KX, 1), round((LAT0 - lat) * KZ, 1))
def box_xy(w, s, e, n): x0, z1 = xy(s, w); x1, z0 = xy(n, e); return x0, z0, x1, z1
# every town's box (west, south, east, north): tools/towns.json
TOWNS = {k: tuple(v[1]) for k, v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'towns.json'))).items()}

nodes, ways, rels = {}, {}, {}
for f in FILES:
    for ev, el in ET.iterparse(f):
        if el.tag == 'node':
            nodes[el.get('id')] = (float(el.get('lat')), float(el.get('lon')), {t.get('k'): t.get('v') for t in el.findall('tag')})
        elif el.tag == 'way':
            ways[el.get('id')] = ([n.get('ref') for n in el.findall('nd')], {t.get('k'): t.get('v') for t in el.findall('tag')})
        elif el.tag == 'relation':
            rels[el.get('id')] = ([(m.get('type'), m.get('ref'), m.get('role')) for m in el.findall('member')], {t.get('k'): t.get('v') for t in el.findall('tag')})
        if el.tag in ('node', 'way', 'relation'): el.clear()

def pts(nds): return [xy(*nodes[n][:2]) for n in nds if n in nodes]
def flat(p): return [v for q in p for v in q]

WIDTH = {'trunk': 10, 'trunk_link': 9, 'primary': 9.5, 'primary_link': 9, 'secondary': 8, 'secondary_link': 7.5, 'tertiary': 7, 'tertiary_link': 7,
         'unclassified': 6, 'residential': 5.5, 'living_street': 5.5, 'service': 3.5, 'busway': 6.4,
         'track': 3.5, 'footway': 2.5, 'footpath': 2.5, 'path': 2.5, 'pedestrian': 3.5, 'cycleway': 2.5, 'steps': 2.5, 'corridor': 2.5}

def road_of(t, p):
    r = {'t': t['highway'], 'w': WIDTH[t['highway']], 'p': flat(p)}
    if t.get('name'): r['n'] = t['name']
    if t.get('oneway') == 'yes': r['o'] = 1
    if t.get('lanes', '').isdigit(): r['l'] = int(t['lanes'])
    if t.get('width'): r['width'] = t['width']  # explicit OSM width, not legacy default
    return r

if MODE == 'highways':
    boxes = [box_xy(*b) for b in TOWNS.values()]
    inbox = lambda q: any(b[0] <= q[0] <= b[2] and b[1] <= q[1] <= b[3] for b in boxes)
    # side roads to towns off the highway: the smaller roads inside these boxes are kept too
    LINKS = [box_xy(177.835, -17.500, 177.880, -17.450)]          # Tavua to Vatukoula (the gold mine road)
    inlink = lambda p: any(all(b[0] <= q[0] <= b[2] and b[1] <= q[1] <= b[3] for q in p[len(p) // 2:len(p) // 2 + 1]) for b in LINKS)
    roads = []
    for nds, t in ways.values():
        if t.get('highway') not in ('trunk', 'trunk_link', 'primary', 'primary_link') and not (t.get('highway') in ('secondary', 'tertiary') and inlink(pts(nds))): continue
        run = []
        for q in pts(nds) + [None]:
            if q is None or inbox(q):
                if len(run) >= 2: roads.append(road_of(t, run))
                run = []
            else: run.append(q)

    # traffic lights and pedestrian crossings mapped as points on the roads
    signals, crossings = [], []
    for la, lo, t in nodes.values():
        h = t.get('highway'); q = xy(la, lo)
        if not not inbox(q) and any(abs(q[0] - r['p'][i]) < 0.2 and abs(q[1] - r['p'][i + 1]) < 0.2 for r in roads for i in range(0, len(r['p']), 2)): continue
        if h == 'traffic_signals': signals.append(list(q))
        elif h == 'crossing' or t.get('crossing'):
            c = {'x': q[0], 'z': q[1]}
            k = t.get('crossing') or t.get('crossing_ref') or ''
            if k in ('traffic_signals',) or t.get('crossing:signals') == 'yes': c['s'] = 1
            if k in ('zebra', 'marked', 'traffic_signals') or t.get('crossing_ref') == 'zebra' or t.get('crossing:markings') not in (None, 'no'): c['m'] = 1
            crossings.append(c)
    
    # cut into 10 km squares, one file each, so only the stretch near the camera is loaded
    CELL = 10000
    cells = {}
    for r in roads:
        P = list(zip(r['p'][0::2], r['p'][1::2])); run, key = [P[0]], None
        for a, b in zip(P, P[1:]):
            k = (math.floor((a[0] + b[0]) / 2 / CELL), math.floor((a[1] + b[1]) / 2 / CELL))
            if key is not None and k != key:
                cells.setdefault(key, []).append({**r, 'p': flat(run)}); run = [a]
            key = k; run.append(b)
        if key is not None and len(run) >= 2: cells.setdefault(key, []).append({**r, 'p': flat(run)})
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.endswith('.json'): os.remove(os.path.join(OUT, f))
    km = 0
    for (cx, cz), rs in sorted(cells.items()):
        xs = [v for r in rs for v in r['p'][0::2]]; zs = [v for r in rs for v in r['p'][1::2]]
        b = [min(xs), min(zs), max(xs), max(zs)]
        near = lambda q: b[0] - 1 <= q[0] <= b[2] + 1 and b[1] - 1 <= q[1] <= b[3] + 1
        cid = f'{ID}_{cx}_{cz}'.replace('-', 'm')
        out = {'id': cid, 'name': NAME, 'kind': 'highways', 'source': 'OpenStreetMap, downloaded 26 Nov 2026',
               'attribution': 'Map data © OpenStreetMap contributors, ODbL', 'origin': [LAT0, LON0],
               'bounds': b, 'land': [], 'roads': rs, 'areas': [], 'buildings': [], 'piers': [], 'trees': [], 'busStops': [],
               'signals': [q for q in signals if near(q)], 'crossings': [c for c in crossings if near((c['x'], c['z']))]}
        json.dump(out, open(os.path.join(OUT, cid + '.json'), 'w'), separators=(',', ':'))
        km += sum(sum(math.hypot(r['p'][i] - r['p'][i - 2], r['p'][i + 1] - r['p'][i - 1]) for i in range(2, len(r['p']), 2)) for r in rs) / 1000
    print('highway pieces', len(roads), 'squares', len(cells), 'km', round(km, 1))
    sys.exit()

# ---- a town
W, S_, E, N = map(float, BOX.split(','))
XMIN, ZMIN, XMAX, ZMAX = box_xy(W, S_, E, N)
def inside_box(p): return any(XMIN <= x <= XMAX and ZMIN <= z <= ZMAX for x, z in p)

def clip(poly):
    def cut(p, inside, inter):
        out = []
        for i in range(len(p)):
            a, b = p[i - 1], p[i]
            if inside(b):
                if not inside(a): out.append(inter(a, b))
                out.append(b)
            elif inside(a): out.append(inter(a, b))
        return out
    def ix(xv): return lambda a, b: (xv, round(a[1] + (b[1] - a[1]) * (xv - a[0]) / ((b[0] - a[0]) or 1e-9), 1))
    def iz(zv): return lambda a, b: (round(a[0] + (b[0] - a[0]) * (zv - a[1]) / ((b[1] - a[1]) or 1e-9), 1), zv)
    p = poly
    for inside, inter in ((lambda q: q[0] >= XMIN, ix(XMIN)), (lambda q: q[0] <= XMAX, ix(XMAX)),
                          (lambda q: q[1] >= ZMIN, iz(ZMIN)), (lambda q: q[1] <= ZMAX, iz(ZMAX))):
        if not p: break
        p = cut(p, inside, inter)
    return p
def area(p): return abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2
def centroid(p): return (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))
def pip(pt, poly):
    x, z = pt; c = False; j = len(poly) - 1
    for i in range(len(poly)):
        xi, zi = poly[i]; xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi: c = not c
        j = i
    return c

# --- land: the box, cut along the coastline where the coast passes through it.
# OpenStreetMap coastlines keep the land on their left (seen north up, as x east / z south is drawn).
# Each piece of coast is clipped to the box and turned round so the land is on its right, then the
# pieces are joined by walking the box edge clockwise (east along the north edge, then south...).
def chains_of(ws):
    ch = [list(w) for w in ws]; merged = True
    while merged:
        merged = False
        for i in range(len(ch)):
            for j in range(len(ch)):
                if i != j and ch[i][-1] == ch[j][0]: ch[i] = ch[i] + ch[j][1:]; del ch[j]; merged = True; break
            if merged: break
    return ch
def inb(q): return XMIN <= q[0] <= XMAX and ZMIN <= q[1] <= ZMAX
def cross_pt(a, b):
    best = None
    for t in [(XMIN - a[0]) / (b[0] - a[0]) if b[0] != a[0] else None, (XMAX - a[0]) / (b[0] - a[0]) if b[0] != a[0] else None,
              (ZMIN - a[1]) / (b[1] - a[1]) if b[1] != a[1] else None, (ZMAX - a[1]) / (b[1] - a[1]) if b[1] != a[1] else None]:
        if t is None or not 0 <= t <= 1: continue
        q = (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        if XMIN - 0.01 <= q[0] <= XMAX + 0.01 and ZMIN - 0.01 <= q[1] <= ZMAX + 0.01:
            if inb(a): best = q if best is None or t < best_t else best
            else: best = q if best is None or t > best_t else best
            if best is q: best_t = t
    return best
def perim(q):                     # position along the box edge, clockwise on screen from the north-west corner
    x, z = q; w, h = XMAX - XMIN, ZMAX - ZMIN
    if abs(z - ZMIN) < 0.05: return x - XMIN
    if abs(x - XMAX) < 0.05: return w + z - ZMIN
    if abs(z - ZMAX) < 0.05: return w + h + XMAX - x
    return 2 * w + h + ZMAX - z
CORNERS = [(0, (XMIN, ZMIN))]
coast = [w[0] for w in ways.values() if w[1].get('natural') == 'coastline']
pieces, rings = [], []
for ch in chains_of(coast):
    p = pts(ch)[::-1]
    if len(p) > 3 and p[0] == p[-1] and all(inb(q) for q in p): rings.append(p[:-1]); continue
    cur = None
    for i in range(1, len(p)):
        a, b = p[i - 1], p[i]
        if inb(a) and cur is None and i == 1: cur = [a]
        if inb(a) != inb(b):
            q = cross_pt(a, b)
            if inb(b): cur = [q, b]
            else:
                if cur: cur.append(q); pieces.append(cur)
                cur = None
        elif inb(b) and cur is not None: cur.append(b)
land = []
if pieces:
    w, h = XMAX - XMIN, ZMAX - ZMIN; L = 2 * (w + h)
    corner = [(0, (XMIN, ZMIN)), (w, (XMAX, ZMIN)), (w + h, (XMAX, ZMAX)), (2 * w + h, (XMIN, ZMAX))]
    unused = list(pieces)
    while unused:
        ring = list(unused.pop(0)); guard = 0
        while guard < 100:
            guard += 1
            s = perim(ring[-1])
            # the next piece whose start comes first going clockwise from here (land on the right)
            nxt = min(unused + [ring], key=lambda pc: (perim(pc[0]) - s) % L or L)
            d = (perim(nxt[0]) - s) % L
            for c, q in sorted(corner, key=lambda cq: (cq[0] - s) % L):
                if 0 < (c - s) % L < d: ring.append(q)
            if nxt is ring: break
            ring += nxt; unused.remove(nxt)
        land.append(flat(ring))
    land += [flat(r) for r in rings]
else:
    land = [flat([(XMIN, ZMIN), (XMAX, ZMIN), (XMAX, ZMAX), (XMIN, ZMAX)])]

# --- roads
roads = [road_of(t, pts(nds)) for nds, t in ways.values() if t.get('highway') in WIDTH and len(pts(nds)) >= 2 and inside_box(pts(nds))]

# --- areas, including rivers drawn as multipolygons
def area_kind(t):
    if ID == 'denarau' and t.get('natural') in ('beach', 'sand'): return 'beach'
    if ID == 'denarau' and (t.get('name') == 'Denarau Golf Course' or t.get('leisure') == 'golf_course' or t.get('golf') in ('green', 'fairway', 'driving_range')): return 'grass'
    if t.get('natural') == 'water' or t.get('water') or t.get('waterway') == 'riverbank': return 'water'
    if t.get('natural') == 'reef': return 'reef'
    if t.get('natural') in ('wood', 'scrub') or t.get('landuse') in ('forest', 'orchard', 'plantation'): return 'wood'
    if t.get('natural') == 'wetland' or t.get('wetland'): return 'wetland'
    if t.get('leisure') in ('park', 'garden', 'recreation_ground') or t.get('landuse') == 'recreation_ground': return 'park'
    if t.get('leisure') in ('pitch', 'sports_centre', 'stadium'): return 'pitch'
    if t.get('leisure') == 'swimming_pool': return 'pool'
    if t.get('landuse') in ('grass', 'cemetery', 'village_green', 'meadow', 'farmland', 'farmyard'): return 'grass'
    if t.get('amenity') == 'marketplace': return 'market'
    if t.get('amenity') == 'bus_station': return 'busyard'
    if t.get('amenity') == 'parking': return 'parking'
    if t.get('amenity') in ('school', 'university', 'college', 'kindergarten', 'hospital'): return 'campus'
    if t.get('landuse') in ('residential', 'commercial', 'retail', 'industrial', 'port'): return t['landuse'].replace('retail', 'commercial').replace('port', 'industrial')
    return None
areas = []
def add_area(k, p, t):
    p = clip(p)
    if len(p) < 3 or area(p) < 4: return
    a = {'k': k, 'p': flat(p)}
    if t.get('name') and k in ('park', 'pitch', 'market', 'campus', 'water'): a['n'] = t['name']
    areas.append(a)
for nds, t in ways.values():
    if 'building' in t or 'highway' in t or len(nds) < 4 or nds[0] != nds[-1]: continue
    k = area_kind(t)
    if k: add_area(k, pts(nds)[:-1], t)
for members, t in rels.values():
    if t.get('type') != 'multipolygon': continue
    k = area_kind(t)
    if not k: continue
    outer = [ways[ref][0] for typ, ref, role in members if typ == 'way' and role in ('outer', '') and ref in ways]
    for ch in chains_of(outer):
        if ch[0] == ch[-1] and all(n in nodes for n in ch): add_area(k, pts(ch)[:-1], t)
zones = [(a['k'], list(zip(a['p'][::2], a['p'][1::2]))) for a in areas if a['k'] in ('commercial', 'industrial', 'residential', 'market', 'campus')]

# --- buildings
KIND = {'house': 'h', 'detached': 'h', 'residential': 'h', 'stilt_house': 'h', 'apartments': 'a', 'commercial': 'c', 'retail': 'c',
        'supermarket': 'c', 'office': 'o', 'government': 'g', 'public': 'g', 'school': 's', 'university': 's', 'hospital': 's',
        'hotel': 't', 'industrial': 'i', 'warehouse': 'i', 'manufacture': 'i', 'garage': 'x', 'roof': 'x'}
ZONE = {'commercial': 'c', 'industrial': 'i', 'residential': 'r', 'market': 'm', 'campus': 's'}
buildings = []
for nds, t in ways.values():
    if 'building' not in t or len(nds) < 4: continue
    p = pts(nds)
    if p[0] == p[-1]: p = p[:-1]
    if len(p) < 3 or not all(XMIN <= x <= XMAX and ZMIN <= z <= ZMAX for x, z in p): continue
    b = {'p': flat(p)}
    lv = t.get('building:levels', '')
    if lv.isdigit() and int(lv) > 0: b['l'] = min(int(lv), 20)
    k = KIND.get(t['building'])
    if k: b['k'] = k
    if t.get('amenity') == 'bus_station' or 'bus station' in t.get('name', '').lower(): b['k'] = 'b'; b['n'] = t.get('name', 'Bus station')
    c = centroid(p)
    for zk, zp in zones:
        if pip(c, zp): b['z'] = ZONE[zk]; break
    buildings.append(b)

piers = [flat(pts(nds)) for nds, t in ways.values() if t.get('man_made') == 'pier' and inside_box(pts(nds))]
trees = flat([xy(*n[:2]) for n in nodes.values() if n[2].get('natural') == 'tree' and inb(xy(*n[:2]))])
# named places in the town (for "Go to…")
places = []
for nds, t in ways.values():
    if t.get('name') and (t.get('amenity') in ('marketplace', 'bus_station', 'hospital', 'townhall') or t.get('leisure') in ('park', 'stadium')):
        p = pts(nds)
        if p and inside_box(p): c = centroid(p); places.append({'n': t['name'], 'x': round(c[0], 1), 'z': round(c[1], 1)})


# the town centre: its place node (city or town) when mapped, else the town hall, the market, the box middle
centre = None
for rank in (('place', ('city', 'town')), ('amenity', ('townhall',)), ('amenity', ('marketplace',))):
    for la, lo, t in nodes.values():
        q = xy(la, lo)
        if t.get(rank[0]) in rank[1] and inb(q) and (rank[0] != 'place' or NAME.split()[0].lower() in t.get('name', '').lower()): centre = q; break
    if centre: break
    for nds, t in ways.values():
        p = pts(nds)
        if t.get(rank[0]) in rank[1] and p and inside_box(p): centre = centroid(p); break
    if centre: break
if not centre: centre = ((XMIN + XMAX) / 2, (ZMIN + ZMAX) / 2)

# Denarau's mapped resorts and marina are its Go to landmarks.
if ID == 'denarau':
    aliases = {
        "The PALMS": "The Palms Denarau",
        "Sofitel Resort": "Sofitel Fiji Resort & Spa",
        "Sheraton Fiji Resort": "Sheraton Fiji Golf & Beach Resort",
        "Raddison Blu": "Radisson Blu Resort Fiji Denarau Island",
        "Wyndham Resort Denarau Island": "Club Wyndham Denarau Island",
        "Hilton Fiji Beach Resort and Spa": "Hilton Fiji Beach Resort & Spa",
        "The Westin Denarau Island Resort & Spa, Fiji": "Former Westin site (JW Marriott redevelopment)"
    }
    def landmark(t):
        name = t.get('name', '')
        return name and not name.isupper() and (
            t.get('tourism') in ('hotel', 'resort', 'apartment')
            or t.get('leisure') == 'marina'
            or name in ('Port Denarau Marina', 'Denarau Golf Course', 'The PALMS',
                        'Denarau Island Bridge', 'Sofitel Resort')
        )
    candidates = [(t, xy(la, lo)) for la, lo, t in nodes.values() if landmark(t)]
    for nds, t in ways.values():
        if landmark(t):
            p = pts(nds)
            if len(p) >= 2 and inside_box(p):
                candidates.append((t, centroid(p[:-1] if p[0] == p[-1] else p)))
    seen = {p['n'].casefold() for p in places}
    featured = []
    for t, (x, z) in candidates:
        name = aliases.get(t['name'], t['name'])
        if inb((x, z)) and name.casefold() not in seen:
            seen.add(name.casefold())
            featured.append({'n': name, 'x': round(x, 1), 'z': round(z, 1)})
            if name == 'Port Denarau Marina':
                centre = (x, z)
    # Visitor waypoint at the apartment complex next to the marina; approximate entrance.
    if 'the terraces apartments denarau' not in seen:
        x, z = xy(-17.773679, 177.379686)
        featured.append({'n': 'The Terraces Apartments Denarau', 'x': x, 'z': z})
    places = featured + places

# traffic lights and pedestrian crossings mapped as points on the roads
signals, crossings = [], []
for la, lo, t in nodes.values():
    h = t.get('highway'); q = xy(la, lo)
    if not inb(q): continue
    if h == 'traffic_signals': signals.append(list(q))
    elif h == 'crossing' or t.get('crossing'):
        c = {'x': q[0], 'z': q[1]}
        k = t.get('crossing') or t.get('crossing_ref') or ''
        if k in ('traffic_signals',) or t.get('crossing:signals') == 'yes': c['s'] = 1
        if k in ('zebra', 'marked', 'traffic_signals') or t.get('crossing_ref') == 'zebra' or t.get('crossing:markings') not in (None, 'no'): c['m'] = 1
        crossings.append(c)

out = {'id': ID, 'name': NAME, 'kind': 'town', 'source': 'OpenStreetMap, ' + NAME + (', downloaded 28 Nov 2026' if ID == 'denarau' else ', downloaded 26 Nov 2026'),
       'attribution': 'Map data © OpenStreetMap contributors, ODbL', 'origin': [LAT0, LON0],
       'bounds': [XMIN, ZMIN, XMAX, ZMAX], 'land': land, 'roads': roads, 'areas': areas, 'buildings': buildings,
       'piers': piers, 'trees': trees, 'busStops': [], 'places': places, 'centre': {'x': round(centre[0], 1), 'z': round(centre[1], 1)}, 'signals': signals, 'crossings': crossings}
os.makedirs(os.path.dirname(OUT) or '.', exist_ok=True)
with open(OUT, 'w') as output:
    json.dump(out, output, separators=(',', ':'))
print(ID, 'roads', len(roads), 'named', sum(1 for r in roads if 'n' in r), 'buildings', len(buildings), 'areas', len(areas),
      'water', sum(1 for a in areas if a['k'] == 'water'), 'land rings', len(land), 'coast pieces', len(pieces), 'places', [p['n'] for p in places], 'bytes', os.path.getsize(OUT))
