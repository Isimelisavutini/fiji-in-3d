#!/usr/bin/env python3
"""
Turn OpenStreetMap extracts of central Suva into the compact map file the city loads
(Divisions/central/city/suva/map.json).

Map data (c) OpenStreetMap contributors, available under the Open Database Licence (ODbL):
https://www.openstreetmap.org/copyright . The city credits this on screen.

1. Download the box in tiles (Suva with Nabua, about 5.7 x 4.9 km) from the OpenStreetMap API, e.g.
     curl -A "virtual-city-map-builder/1.0" \
       "https://api.openstreetmap.org/api/0.6/map?bbox=178.410,-18.160,178.435,-18.140" -o t1.osm
   and the same for bbox 178.435,-18.160,178.4645,-18.140 / 178.410,-18.140,178.435,-18.1155 /
   178.435,-18.140,178.450,-18.1155 / 178.450,-18.140,178.4645,-18.1155 (t2 to t5).
   The live map.json has had hand-placed changes since, and building numbers are used in the code: write to a
   scratch file and bring in new ground with tools/extend-suva-map.py instead of overwriting it.
2. python3 tools/build-suva-map.py path/to/folder-with-t1-t4.osm Divisions/central/city/suva/map.json

Coordinates in the output are metres from the origin: x east, z south (so north is -z, as in three.js).
"""
import sys, glob, json, math, os
import xml.etree.ElementTree as ET

SRC, OUT = sys.argv[1], sys.argv[2]
LAT0, LON0 = -18.140, 178.435                     # origin: centre of the box, near Albert Park
S, N, W, E = -18.160, -18.116, 178.410, 178.464   # the box (widened 22 Dec 2026 to take in all of Nabua)
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110574

def xy(lat, lon): return (round((lon - LON0) * KX, 1), round((LAT0 - lat) * KZ, 1))
XMIN, ZMAX = xy(S, W); XMAX, ZMIN = xy(N, E)

nodes, ways, rels = {}, {}, {}
for f in sorted(glob.glob(os.path.join(SRC, 't*.osm'))):
    for ev, el in ET.iterparse(f):
        if el.tag == 'node':
            nodes[el.get('id')] = (float(el.get('lat')), float(el.get('lon')), {t.get('k'): t.get('v') for t in el.findall('tag')})
        elif el.tag == 'way':
            ways[el.get('id')] = ([n.get('ref') for n in el.findall('nd')], {t.get('k'): t.get('v') for t in el.findall('tag')})
        elif el.tag == 'relation':
            rels[el.get('id')] = ([(m.get('role'), m.get('ref')) for m in el.findall('member') if m.get('type') == 'way'], {t.get('k'): t.get('v') for t in el.findall('tag')})
        if el.tag in ('node', 'way', 'relation'): el.clear()

def pts(nds): return [xy(*nodes[n][:2]) for n in nds if n in nodes]
def flat(p): return [v for q in p for v in q]
def inside_box(p): return any(XMIN <= x <= XMAX and ZMIN <= z <= ZMAX for x, z in p)

def clip(poly):
    """Sutherland-Hodgman clip of a polygon to the box."""
    def cut(p, inside, inter):
        out = []
        for i in range(len(p)):
            a, b = p[i - 1], p[i]
            if inside(b):
                if not inside(a): out.append(inter(a, b))
                out.append(b)
            elif inside(a): out.append(inter(a, b))
        return out
    def ix(xv):
        return lambda a, b: (xv, round(a[1] + (b[1] - a[1]) * (xv - a[0]) / (b[0] - a[0]), 1))
    def iz(zv):
        return lambda a, b: (round(a[0] + (b[0] - a[0]) * (zv - a[1]) / (b[1] - a[1]), 1), zv)
    p = poly
    for inside, inter in ((lambda q: q[0] >= XMIN, ix(XMIN)), (lambda q: q[0] <= XMAX, ix(XMAX)),
                          (lambda q: q[1] >= ZMIN, iz(ZMIN)), (lambda q: q[1] <= ZMAX, iz(ZMAX))):
        if not p: break
        p = cut(p, inside, inter)
    return p

def area(p): return abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2
def centroid(p):
    return (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))
def pip(pt, poly):
    x, z = pt; c = False; j = len(poly) - 1
    for i in range(len(poly)):
        xi, zi = poly[i]; xj, zj = poly[j]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi + 1e-12) + xi: c = not c
        j = i
    return c

# --- coastline: join the pieces into one chain, close it on the land side (land is on the left), clip
coast = [w for w in ways.values() if w[1].get('natural') == 'coastline']
chains = [list(w[0]) for w in coast]
merged = True
while merged and len(chains) > 1:
    merged = False
    for i in range(len(chains)):
        for j in range(len(chains)):
            if i != j and chains[i][-1] == chains[j][0]:
                chains[i] = chains[i] + chains[j][1:]; del chains[j]; merged = True; break
        if merged: break
land = []
for ch in chains:
    p = pts(ch)
    (sx, sz), (ex, ez) = p[0], p[-1]
    # Suva: the chain starts north of the box (Walu Bay) and ends east of it (Laucala Bay);
    # the land lies to the north-east, so close the ring round the north-east, outside the box.
    far = 5000
    ring = p + [(ex + far, ez), (ex + far, ZMIN - far), (sx, ZMIN - far)]
    c = clip(ring)
    if len(c) > 2: land.append(flat(c))

# --- roads
WIDTH = {'trunk': 10, 'trunk_link': 9, 'primary': 9.5, 'primary_link': 9, 'secondary': 8, 'secondary_link': 7.5, 'tertiary': 7, 'tertiary_link': 7,
         'unclassified': 6, 'residential': 5.5, 'living_street': 5.5, 'service': 3.5, 'busway': 6.4,
         'track': 3.5, 'footway': 2.5, 'footpath': 2.5, 'path': 2.5, 'pedestrian': 3.5, 'cycleway': 2.5, 'steps': 2.5, 'corridor': 2.5}
roads = []
for nds, t in ways.values():
    h = t.get('highway')
    if h not in WIDTH: continue
    p = pts(nds)
    if len(p) < 2 or not inside_box(p): continue
    r = {'t': h, 'w': WIDTH[h], 'p': flat(p)}
    if t.get('name'): r['n'] = t['name']
    if t.get('oneway') == 'yes': r['o'] = 1
    if t.get('lanes', '').isdigit(): r['l'] = int(t['lanes'])
    if t.get('width'): r['width'] = t['width']  # explicit OSM width, not legacy default
    roads.append(r)

# --- areas (ground colours and planting zones)
def area_kind(t):
    if t.get('amenity') == 'bus_station': return 'busyard'
    if t.get('natural') == 'water' or t.get('water'): return 'water'
    if t.get('natural') == 'reef': return 'reef'
    if t.get('natural') in ('wood', 'scrub') or t.get('landuse') == 'forest': return 'wood'
    if t.get('natural') == 'wetland': return 'wetland'
    if t.get('leisure') in ('park', 'garden', 'recreation_ground') or t.get('landuse') == 'recreation_ground': return 'park'
    if t.get('leisure') in ('pitch', 'sports_centre', 'stadium'): return 'pitch'
    if t.get('leisure') == 'swimming_pool': return 'pool'
    if t.get('landuse') in ('grass', 'cemetery', 'village_green', 'meadow'): return 'grass'
    if t.get('amenity') == 'marketplace': return 'market'
    if t.get('amenity') == 'parking': return 'parking'
    if t.get('amenity') in ('school', 'university', 'college', 'kindergarten', 'hospital'): return 'campus'
    if t.get('landuse') in ('residential', 'commercial', 'retail', 'industrial', 'port'): return t['landuse'].replace('retail', 'commercial').replace('port', 'industrial')
    return None

areas = []
for nds, t in ways.values():
    if 'building' in t or 'highway' in t or len(nds) < 4 or nds[0] != nds[-1]: continue
    k = area_kind(t)
    if not k: continue
    p = clip(pts(nds)[:-1])
    if len(p) < 3: continue
    a = {'k': k, 'p': flat(p)}
    if t.get('name') and k in ('park', 'pitch', 'market', 'campus'): a['n'] = t['name']
    if t.get('leisure') == 'stadium' and t.get('wikidata') == 'Q998980': a['n'] = 'HFC Bank Stadium'   # renamed in 2022; OSM still has the old name
    areas.append(a)
zones = [(a['k'], list(zip(a['p'][::2], a['p'][1::2]))) for a in areas if a['k'] in ('commercial', 'industrial', 'residential', 'market', 'campus')]

# --- buildings: footprint, levels, kind and the zone it stands in
KIND = {'house': 'h', 'detached': 'h', 'residential': 'h', 'stilt_house': 'h', 'apartments': 'a', 'commercial': 'c', 'retail': 'c',
        'supermarket': 'c', 'office': 'o', 'government': 'g', 'public': 'g', 'school': 's', 'university': 's', 'hospital': 's',
        'hotel': 't', 'industrial': 'i', 'warehouse': 'i', 'manufacture': 'i', 'garage': 'x', 'roof': 'x'}
ZONE = {'commercial': 'c', 'industrial': 'i', 'residential': 'r', 'market': 'm', 'campus': 's'}
def is_bus_shelter(t):
    return t.get('amenity') == 'bus_station' or 'bus station' in t.get('name', '').lower()
def is_damodar(t): return 'building' in t and t.get('name', '').lower() == 'damodar city'
def is_gph(t): return 'building' in t and t.get('name') == 'Grand Pacific Hotel'   # the Grand Pacific Hotel building
def is_holiday_inn(t): return 'building' in t and t.get('brand:wikidata') == 'Q2717882'   # the Holiday Inn Suva building
def is_stadium(t): return t.get('leisure') == 'stadium' and (t.get('wikidata') == 'Q998980' or 'National Stadium' in t.get('name', '') or 'HFC' in t.get('name', ''))
# CWM Hospital: OSM has no levels for its two named blocks; these are best guesses from photos in news reports
CWM_LEVELS = {'505953624': 4, '505953621': 3}
STADIUM = next((pts(nds)[:-1] for nds, t in ways.values() if is_stadium(t)), None)
buildings, bway = [], {}
for wid, (nds, t) in ways.items():
    if 'building' not in t or len(nds) < 4: continue
    p = pts(nds)
    if p[0] == p[-1]: p = p[:-1]
    if len(p) < 3 or not all(XMIN <= x <= XMAX and ZMIN <= z <= ZMAX for x, z in p): continue
    b = {'p': flat(p)}
    lv = t.get('building:levels', '')
    if lv.isdigit() and int(lv) > 0: b['l'] = min(int(lv), 20)
    k = KIND.get(t['building'])
    if k: b['k'] = k
    if is_bus_shelter(t): b['k'] = 'b'; b['n'] = t['name']
    if is_damodar(t): b['v'] = 'damodar'; b['n'] = t['name']
    elif STADIUM and t['building'] in ('stadium', 'grandstand') and pip(centroid(p), STADIUM): b['v'] = 'stadium'
    if is_holiday_inn(t): b['v'] = 'holiday-inn'; b['n'] = 'Holiday Inn Suva'
    if is_gph(t): b['v'] = 'gph'; b['n'] = 'Grand Pacific Hotel'
    if wid in CWM_LEVELS: b['l'] = CWM_LEVELS[wid]; b['n'] = t['name']; b['v'] = 'cwm'
    bway[wid] = len(buildings)
    c = centroid(p)
    for zk, zp in zones:
        if pip(c, zp): b['z'] = ZONE[zk]; break
    buildings.append(b)

piers = [flat(pts(nds)) for nds, t in ways.values() if t.get('man_made') == 'pier' and inside_box(pts(nds))]
waterways = [{'k': t['waterway'], 'p': flat(pts(nds))} for nds, t in ways.values() if t.get('waterway') in ('river', 'stream', 'canal', 'drain') and inside_box(pts(nds))]
trees = flat([xy(*n[:2]) for n in nodes.values() if n[2].get('natural') == 'tree' and XMIN <= xy(*n[:2])[0] <= XMAX and ZMIN <= xy(*n[:2])[1] <= ZMAX])

# --- Suva Bus Station: the named stops (nodes) in and around the bus stand, and its kiosks
stops = []
for la, lo, t in nodes.values():
    if t.get('amenity') == 'bus_station' or (t.get('highway') == 'bus_stop' and 'Suva Bus Station' in t.get('name', '')) or 'Bus Stand' in t.get('name', ''):
        x, z = xy(la, lo)
        if XMIN <= x <= XMAX and ZMIN <= z <= ZMAX and t.get('name'):
            s = {'x': x, 'z': z, 'n': t['name']}
            if t.get('building') == 'roof': s['roof'] = 1
            if t.get('shop'): s['shop'] = t['shop']
            if t.get('operator'): s['op'] = t['operator']
            stops.append(s)


# traffic lights and pedestrian crossings mapped as points on the roads
signals, crossings = [], []
for la, lo, t in nodes.values():
    h = t.get('highway'); q = xy(la, lo)
    if not (XMIN <= q[0] <= XMAX and ZMIN <= q[1] <= ZMAX): continue
    if h == 'traffic_signals': signals.append(list(q))
    elif h == 'crossing' or t.get('crossing'):
        c = {'x': q[0], 'z': q[1]}
        k = t.get('crossing') or t.get('crossing_ref') or ''
        if k in ('traffic_signals',) or t.get('crossing:signals') == 'yes': c['s'] = 1
        if k in ('zebra', 'marked', 'traffic_signals') or t.get('crossing_ref') == 'zebra' or t.get('crossing:markings') not in (None, 'no'): c['m'] = 1
        crossings.append(c)


# --- businesses: every named shop, restaurant, bank, hotel, office and so on inside the box, matched to
# its building: its own building outline, else the footprint it stands in, else the nearest within 15 m.
# Mapped as areas (the hospital grounds, the market) they point at the largest building inside the area.
BIZ_AMEN = {'restaurant', 'cafe', 'fast_food', 'bank', 'pharmacy', 'fuel', 'bar', 'pub', 'cinema', 'food_court', 'nightclub',
            'car_rental', 'bureau_de_change', 'money_transfer', 'clinic', 'dentist', 'doctors', 'hospital', 'marketplace',
            'ice_cream', 'car_wash', 'internet_cafe', 'veterinary', 'driving_school', 'bus_station', 'casino', 'theatre',
            'events_venue', 'post_office', 'atm'}
NOT_BIZ_OFFICE = {'government', 'diplomatic', 'ngo', 'religion', 'political_party', 'association', 'educational_institution'}
def biz_kind(t):
    if 'shop' in t: return 'shop:' + t['shop']
    if t.get('amenity') in BIZ_AMEN: return 'amenity:' + t['amenity']
    if t.get('tourism') in ('hotel', 'guest_house', 'motel', 'hostel', 'apartment'): return 'tourism:' + t['tourism']
    if 'office' in t and t['office'] not in NOT_BIZ_OFFICE: return 'office:' + t['office']
    if 'craft' in t: return 'craft:' + t['craft']
    if 'healthcare' in t: return 'healthcare:' + t['healthcare']
    if t.get('leisure') in ('fitness_centre', 'sports_centre'): return 'leisure:' + t['leisure']
    return None
BP = [list(zip(b['p'][::2], b['p'][1::2])) for b in buildings]
bgrid = {}
for i, P in enumerate(BP):
    xs = [q[0] for q in P]; zs = [q[1] for q in P]
    for gx in range(int(min(xs) // 50), int(max(xs) // 50) + 1):
        for gz in range(int(min(zs) // 50), int(max(zs) // 50) + 1): bgrid.setdefault((gx, gz), []).append(i)
def dseg(x, z, P):
    best = 1e9
    for i in range(len(P)):
        (ax, az), (bx, bz) = P[i - 1], P[i]; dx, dz = bx - ax, bz - az; L = dx * dx + dz * dz or 1
        u = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / L)); best = min(best, math.hypot(x - ax - dx * u, z - az - dz * u))
    return best
def match(x, z):
    cand = {i for gx in range(int(x // 50) - 1, int(x // 50) + 2) for gz in range(int(z // 50) - 1, int(z // 50) + 2) for i in bgrid.get((gx, gz), [])}
    for i in sorted(cand):
        if pip((x, z), BP[i]): return i, 'in'
    near = min(((dseg(x, z, BP[i]), i) for i in cand), default=(1e9, -1))
    return (near[1], 'near') if near[0] < 15 else (-1, 'none')
businesses = []
inb = lambda q: XMIN <= q[0] <= XMAX and ZMIN <= q[1] <= ZMAX
for la, lo, t in nodes.values():
    k = biz_kind(t); q = xy(la, lo)
    if not k or not t.get('name') or not inb(q): continue
    i, m = match(*q)
    businesses.append({'n': t['name'], 'k': k, 'x': q[0], 'z': q[1], 'b': i, 'm': m})
for wid, (nds, t) in ways.items():
    k = biz_kind(t)
    if not k or not t.get('name'): continue
    p = pts(nds)
    if not p or not all(inb(q) for q in p): continue
    if p[0] == p[-1] and len(p) > 1: p = p[:-1]
    c = (round(sum(q[0] for q in p) / len(p), 1), round(sum(q[1] for q in p) / len(p), 1))
    if wid in bway: i, m = bway[wid], 'own'
    elif 'building' not in t and len(p) > 2:
        inside = [j for j, P in enumerate(BP) if pip(centroid(P), p)]
        named = [j for j in inside if buildings[j].get('n') == t['name']] or [j for j in inside if buildings[j].get('n')]
        i, m = (max(named or inside, key=lambda j: area(BP[j])), 'area') if inside else (-1, 'area')
        if i < 0: i, m = match(*c)[0], 'area'
    else: i, m = match(*c)
    businesses.append({'n': t['name'], 'k': k, 'x': c[0], 'z': c[1], 'b': i, 'm': m})
businesses.sort(key=lambda b: (b['n'].lower(), b['m'] != 'own', b['x']))
# the same place mapped twice (a point and an outline, or two points) is kept once
kept = []
for b in businesses:
    if any(k['n'].lower() == b['n'].lower() and ((b['b'] >= 0 and k['b'] == b['b']) or math.hypot(k['x'] - b['x'], k['z'] - b['z']) < 40) for k in kept): continue
    kept.append(b)
businesses = kept
# USP's Laucala campus is left out (the user's rule): nothing inside its grounds, nothing named after it
USP = [pts(nds)[:-1] for nds, t in ways.values() if t.get('amenity') == 'university' and 'south pacific' in t.get('name', '').lower()]
businesses = [b for b in businesses if not b['n'].upper().startswith('USP ') and not any(pip((b['x'], b['z']), P) for P in USP)]
# a building a business trades from is a commercial building (hotel, office, clinic) when the map gives no use
USE = lambda k: 't' if k.startswith('tourism:') else 'o' if k.startswith('office:') else 's' if k in ('amenity:hospital', 'amenity:clinic') else 'c'
for b in businesses:
    if b['b'] >= 0 and b['m'] in ('in', 'own') and buildings[b['b']].get('k', 'h') == 'h': buildings[b['b']]['k'] = USE(b['k'])

# --- venues: HFC Bank Stadium (the old ANZ National Stadium, Buckhurst Park) and Damodar City
venues = {}
if STADIUM:
    st = next(t for nds, t in ways.values() if is_stadium(t))
    inn = lambda p: pip(centroid(p), STADIUM)
    v = {'n': 'HFC Bank Stadium', 'osm': st.get('name'), 'p': flat(STADIUM), 'stands': [], 'pitch': None, 'track': None, 'booths': []}
    for nds, t in ways.values():
        p = pts(nds)
        if len(p) < 4 or not inn(p): continue
        if p[0] == p[-1]: p = p[:-1]
        if t.get('building') in ('stadium', 'grandstand'): v['stands'].append(flat(p))
        elif 'building' in t and 'booth' in t.get('name', '').lower(): v['booths'].append(flat(p))
        elif t.get('leisure') == 'pitch' and (v['pitch'] is None or area(p) > area(list(zip(v['pitch'][::2], v['pitch'][1::2])))): v['pitch'] = flat(p)
    for mem, t in rels.values():                       # the running track: a ring (outer and inner way)
        if t.get('leisure') != 'track': continue
        ring = {r: pts(ways[ref][0])[:-1] for r, ref in mem if ref in ways}
        if 'outer' in ring and 'inner' in ring and inn(ring['outer']): v['track'] = {'outer': flat(ring['outer']), 'inner': flat(ring['inner'])}
    venues['stadium'] = v
dm = next(((nds, t) for nds, t in ways.values() if is_damodar(t)), None)
if dm:
    v = {'n': 'Damodar City', 'p': flat(pts(dm[0])[:-1]), 'carpark': None, 'cinema': None, 'shops': []}
    for nds, t in ways.values():
        if t.get('amenity') == 'parking' and 'damodar' in t.get('name', '').lower(): v['carpark'] = flat(pts(nds)[:-1])
    for la, lo, t in nodes.values():
        if t.get('amenity') == 'cinema' and 'damodar city' in t.get('name', '').lower(): v['cinema'] = list(xy(la, lo))
        elif 'damodar city' in t.get('branch', '').lower() and t.get('name'): v['shops'].append({'n': t['name'], 'x': xy(la, lo)[0], 'z': xy(la, lo)[1]})
    venues['damodar'] = v
# Holiday Inn Suva: its grounds (the tourism=hotel area); the building is tagged above
hi = next((nds for nds, t in ways.values() if t.get('tourism') == 'hotel' and t.get('name') == 'Holiday Inn Suva' and 'building' not in t), None)
if hi: venues['holiday-inn'] = {'n': 'Holiday Inn Suva', 'p': flat(pts(hi)[:-1])}

# Government Buildings (Parliament and the High Court), Victoria Parade: OSM has the outline as an unnamed
# government building, so take the largest government building whose box holds the complex's centre
GOV_CENTRE = xy(-18.14586, 178.42442)
def box_holds(b, q):
    xs, zs = b['p'][0::2], b['p'][1::2]
    return min(xs) <= q[0] <= max(xs) and min(zs) <= q[1] <= max(zs)
def box_area(b):
    xs, zs = b['p'][0::2], b['p'][1::2]
    return (max(xs) - min(xs)) * (max(zs) - min(zs))
gov = [b for b in buildings if b.get('k') == 'g' and not b.get('v') and box_holds(b, GOV_CENTRE)]
if gov:
    g = max(gov, key=box_area); g['v'] = 'government-buildings'; g['n'] = 'Government Buildings'

out = {
    'source': 'OpenStreetMap, central Suva, downloaded 26 Nov 2026',
    'attribution': 'Map data © OpenStreetMap contributors, ODbL',
    'origin': [LAT0, LON0], 'bounds': [XMIN, ZMIN, XMAX, ZMAX],
    'land': land, 'roads': roads, 'areas': areas, 'buildings': buildings,
    'piers': piers, 'waterways': waterways, 'trees': trees, 'busStops': stops,
    'signals': signals, 'crossings': crossings, 'venues': venues, 'businesses': businesses
}
os.makedirs(os.path.dirname(OUT) or '.', exist_ok=True)
with open(OUT, 'w') as f: json.dump(out, f, separators=(',', ':'))
print('roads', len(roads), 'named', sum(1 for r in roads if 'n' in r), 'buildings', len(buildings), 'areas', len(areas),
      'land rings', len(land), 'businesses', len(businesses), 'no building', sum(1 for b in businesses if b['b'] < 0), 'trees', len(trees) // 2, 'bytes', os.path.getsize(OUT))
