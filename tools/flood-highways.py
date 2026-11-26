#!/usr/bin/env python3
"""Download the OpenStreetMap tiles (0.02 degrees) that Viti Levu's trunk and primary roads pass
through, by spreading out from a start tile along those roads, inside a box.
Usage: python3 tools/flood-highways.py out-folder START_LON START_LAT W,S,E,N
e.g.  python3 tools/flood-highways.py corridor 178.44 -18.13 177.25,-18.35,178.75,-17.25   (all of Viti Levu)
Tiles already in the folder are reused. Map data (c) OpenStreetMap contributors, ODbL."""
import subprocess, sys, os, time, math, xml.etree.ElementTree as ET
OUT = sys.argv[1]; sx, sy = float(sys.argv[2]), float(sys.argv[3]); W, S_, E, N = map(float, sys.argv[4].split(',')); S = 0.02
def tile(lon, lat): return (math.floor(lon / S), math.floor(lat / S))
def fetch(t):
    f = f'{OUT}/{t[0]}_{t[1]}.osm'
    for attempt in range(4):
        if os.path.exists(f) and os.path.getsize(f) > 200: return f
        b = f'{t[0]*S:.4f},{t[1]*S:.4f},{(t[0]+1)*S:.4f},{(t[1]+1)*S:.4f}'
        subprocess.run(['curl', '-s', '-m', '120', '-A', 'virtual-city-map-builder/1.0', '-o', f, f'https://api.openstreetmap.org/api/0.6/map?bbox={b}'])
        time.sleep(1 + attempt * 3)
    return f
lo, hi = tile(W, S_), tile(E, N)
todo, seen = [tile(sx, sy)], set()
while todo:
    cur = todo.pop(0)
    if cur in seen: continue
    seen.add(cur); f = fetch(cur)
    try: root = ET.parse(f).getroot()
    except ET.ParseError: print('bad tile', cur, flush=True); continue
    nodes = {n.get('id'): (float(n.get('lon')), float(n.get('lat'))) for n in root.iter('node')}
    for w in root.iter('way'):
        t = {x.get('k'): x.get('v') for x in w.findall('tag')}
        if t.get('highway') not in ('trunk', 'primary'): continue
        for nd in w.findall('nd'):
            p = nodes.get(nd.get('ref'))
            if not p: continue
            tt = tile(*p)
            if tt not in seen and tt not in todo and abs(tt[0] - cur[0]) <= 1 and abs(tt[1] - cur[1]) <= 1 and lo[0] <= tt[0] <= hi[0] and lo[1] <= tt[1] <= hi[1]: todo.append(tt)
    print('tile', cur, os.path.getsize(f), 'queue', len(todo), 'done', len(seen), flush=True)
print('finished', len(seen), 'tiles')
