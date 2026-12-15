#!/usr/bin/env python3
"""
Refresh only the road layer of the Suva map (Divisions/central/city/suva/map.json) from current
OpenStreetMap data: roads (with their width and lane tags), traffic signals, pedestrian crossings,
stop and give-way signs. Buildings, businesses, areas and everything else in the file are kept as they are.

Map data (c) OpenStreetMap contributors, available under the Open Database Licence (ODbL).

1. Download the same four tiles as tools/build-suva-map.py (t1.osm .. t4.osm) into a folder.
2. python3 tools/refresh-suva-roads.py path/to/tiles Divisions/central/city/suva/map.json

What it keeps per road (compact keys, read by city/map/road-width.js and city/map/roads.js):
  t type, n name, o one way, p points,
  l     lanes (from lanes, or lanes:forward + lanes:backward)
  width measured carriageway width in metres (OSM width / width:carriageway / est_width, or a street override)
  ws    where the width came from: 'osm' or 'override' (absent = estimated from lanes or road class)
  cw    1 on a clearway street (street override "clearway": true): dashed yellow kerbside lines
  um    1 when OSM says the road has no painted lines (lane_markings=no)
Signs: stops / giveWays are [{x, z, dx, dz}], the sign's spot and the direction traffic travels
towards the junction it controls.
Street overrides: Divisions/central/city/suva/roads/street-overrides.json, e.g.
  { "Victoria Parade": { "width": 14 }, "Rewa Street": { "clearway": true } }   (width in metres, kerb to kerb)
A measured width there wins over everything for every piece of that street.
"""
import sys, glob, json, math, os, re
import xml.etree.ElementTree as ET

SRC, OUT = sys.argv[1], sys.argv[2]
OVERRIDES = os.path.join(os.path.dirname(os.path.abspath(OUT)), 'roads', 'street-overrides.json')
LAT0, LON0 = -18.140, 178.435
S, N, W, E = -18.160, -18.120, 178.410, 178.460
KX = 111320 * math.cos(math.radians(LAT0)); KZ = 110574
def xy(lat, lon): return (round((lon - LON0) * KX, 1), round((LAT0 - lat) * KZ, 1))
XMIN, ZMAX = xy(S, W); XMAX, ZMIN = xy(N, E)
def inbox(q): return XMIN <= q[0] <= XMAX and ZMIN <= q[1] <= ZMAX

nodes, ways = {}, {}
for f in sorted(glob.glob(os.path.join(SRC, 't*.osm'))):
    for ev, el in ET.iterparse(f):
        if el.tag == 'node':
            nodes[el.get('id')] = (float(el.get('lat')), float(el.get('lon')), {t.get('k'): t.get('v') for t in el.findall('tag')})
        elif el.tag == 'way':
            ways[el.get('id')] = ([n.get('ref') for n in el.findall('nd')], {t.get('k'): t.get('v') for t in el.findall('tag')})
        if el.tag in ('node', 'way', 'relation'): el.clear()

def metres(v):
    m = re.match(r"^\s*(\d+(?:\.\d+)?)\s*(m|metres?|meters?|ft|feet|')?\s*$", v or '', re.I)
    if not m: return None
    n = float(m.group(1)) * (0.3048 if (m.group(2) or '').lower() in ('ft', 'feet', "'") else 1)
    return round(n, 2) if 2 <= n <= 40 else None
def count(v): return int(v) if (v or '').isdigit() and 0 < int(v) <= 8 else None

overrides = {k: v for k, v in (json.load(open(OVERRIDES)) if os.path.exists(OVERRIDES) else {}).items() if not k.startswith('_')}

WIDTH = {'trunk': 10, 'trunk_link': 9, 'primary': 9.5, 'primary_link': 9, 'secondary': 8, 'secondary_link': 7.5, 'tertiary': 7, 'tertiary_link': 7,
         'unclassified': 6, 'residential': 5.5, 'living_street': 5.5, 'service': 3.5, 'busway': 6.4,
         'track': 3.5, 'footway': 2.5, 'footpath': 2.5, 'path': 2.5, 'pedestrian': 3.5, 'cycleway': 2.5, 'steps': 2.5, 'corridor': 2.5}
DRIVE = {k for k in WIDTH if k not in ('track', 'footway', 'footpath', 'path', 'pedestrian', 'cycleway', 'steps', 'corridor')}
roads, node_ways = [], {}
stats = {'osmWidth': 0, 'override': 0, 'clearway': 0, 'lanes': 0, 'unmarked': 0}
for wid, (nds, t) in ways.items():
    h = t.get('highway')
    if h not in WIDTH: continue
    p = [xy(*nodes[n][:2]) for n in nds if n in nodes]
    if len(p) < 2 or not any(inbox(q) for q in p): continue
    r = {'t': h, 'w': WIDTH[h], 'p': [v for q in p for v in q]}
    if t.get('name'): r['n'] = t['name']
    if t.get('oneway') == 'yes': r['o'] = 1
    lanes = count(t.get('lanes'))
    if lanes is None and (count(t.get('lanes:forward')) or count(t.get('lanes:backward'))):
        lanes = (count(t.get('lanes:forward')) or 0) + (count(t.get('lanes:backward')) or 0)
    if lanes: r['l'] = lanes; stats['lanes'] += h in DRIVE
    width = metres(t.get('width:carriageway')) or metres(t.get('width')) or metres(t.get('est_width'))
    if width and h in DRIVE and width < 2.8: width = None   # too narrow for a car: a mistagged lane or footway width
    if width: r['width'] = width; r['ws'] = 'osm'; stats['osmWidth'] += 1
    o = overrides.get(t.get('name') or '')
    if o and metres(str(o.get('width', ''))): r['width'] = metres(str(o['width'])); r['ws'] = 'override'; stats['override'] += 1
    if o and o.get('clearway') and h in DRIVE: r['cw'] = 1; stats['clearway'] += 1
    if t.get('lane_markings') == 'no' and h in DRIVE: r['um'] = 1; stats['unmarked'] += 1
    roads.append(r)
    if h in DRIVE:
        for i, n in enumerate(nds): node_ways.setdefault(n, []).append((nds, i))

# how many drivable ways meet at each node: a junction is a node on 2+ ways (or a way's middle and another's end)
def is_junction(n): return len(node_ways.get(n, [])) > 1

def sign_dir(nid, t):
    """direction of travel towards the junction this sign controls: (dx, dz) unit, or None"""
    if is_junction(nid): return None             # a sign drawn on the junction itself: no way to tell which arm
    best = None
    for nds, i in node_ways.get(nid, []):
        dirs = []
        tag = t.get('direction') or t.get('traffic_sign:direction') or ''
        if tag != 'backward': dirs.append(1)       # travel in the way's own order
        if tag != 'forward': dirs.append(-1)
        for s in dirs:
            # walk along the way to the first junction
            j, dist, prev = i, 0.0, nodes[nds[i]]
            while 0 <= j + s < len(nds) and nds[j + s] in nodes:
                j += s; cur = nodes[nds[j]]
                dist += math.hypot((cur[1] - prev[1]) * KX, (cur[0] - prev[0]) * KZ); prev = cur
                if is_junction(nds[j]): break
            else: continue
            if dist > 60: continue
            a, b = xy(*nodes[nid][:2]), xy(*nodes[nds[min(len(nds) - 1, max(0, i + s))]][:2])
            L = math.hypot(b[0] - a[0], b[1] - a[1])
            if L < 0.1: continue
            if not best or dist < best[0]: best = (dist, round((b[0] - a[0]) / L, 3), round((b[1] - a[1]) / L, 3))
    return best[1:] if best else None

signals, crossings, stops, give_ways = [], [], [], []
for nid, (la, lo, t) in nodes.items():
    h = t.get('highway'); q = xy(la, lo)
    if not inbox(q): continue
    if h == 'traffic_signals': signals.append(list(q))
    elif h == 'crossing' or t.get('crossing'):
        c = {'x': q[0], 'z': q[1]}
        k = t.get('crossing') or t.get('crossing_ref') or ''
        if k in ('traffic_signals',) or t.get('crossing:signals') == 'yes': c['s'] = 1
        if k in ('zebra', 'marked', 'traffic_signals') or t.get('crossing_ref') == 'zebra' or t.get('crossing:markings') not in (None, 'no'): c['m'] = 1
        crossings.append(c)
    if h in ('stop', 'give_way'):
        d = sign_dir(nid, t)
        if d: (stops if h == 'stop' else give_ways).append({'x': q[0], 'z': q[1], 'dx': d[0], 'dz': d[1]})

m = json.load(open(OUT))
m['roads'], m['signals'], m['crossings'], m['stops'], m['giveWays'] = roads, signals, crossings, stops, give_ways
m['roadsSource'] = 'OpenStreetMap roads, signals, crossings and signs, central Suva, downloaded 15 Dec 2026'
with open(OUT, 'w') as f: json.dump(m, f, separators=(',', ':'))
print(json.dumps({'roads': len(roads), **stats, 'signals': len(signals), 'crossings': len(crossings),
                  'stops': len(stops), 'giveWays': len(give_ways), 'overrides': len(overrides)}))
