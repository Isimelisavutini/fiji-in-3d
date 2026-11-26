#!/usr/bin/env python3
"""Download OpenStreetMap tiles (0.02 degrees) that follow a highway from a start point to a target.
Usage: python3 tools/follow-highway.py out-folder START_LON START_LAT TARGET_LON TARGET_LAT
Used for Queens Road (Navua 178.172,-18.215 to Lami 178.405,-18.112) and the King's Highway
(Suva 178.452,-18.118 to Nausori 178.535,-18.032). Map data (c) OpenStreetMap contributors, ODbL."""
import subprocess, sys, os, time, math, xml.etree.ElementTree as ET
OUT = sys.argv[1]; sx, sy, tx, ty = map(float, sys.argv[2:6]); S = 0.02
def tile(lon, lat): return (math.floor(lon / S), math.floor(lat / S))
def fetch(t):
    f = f'{OUT}/{t[0]}_{t[1]}.osm'
    if not os.path.exists(f):
        b = f'{t[0]*S:.4f},{t[1]*S:.4f},{(t[0]+1)*S:.4f},{(t[1]+1)*S:.4f}'
        subprocess.run(['curl', '-s', '-A', 'virtual-city-map-builder/1.0', '-o', f, f'https://api.openstreetmap.org/api/0.6/map?bbox={b}'], check=True); time.sleep(1.5)
    return f
cur = tile(sx, sy); goal = tile(tx, ty); seen = set()
while True:
    seen.add(cur); f = fetch(cur); print('tile', cur, os.path.getsize(f), flush=True)
    if cur == goal: break
    nodes = {}; exits = set()
    root = ET.parse(f).getroot()
    for n in root.iter('node'): nodes[n.get('id')] = (float(n.get('lon')), float(n.get('lat')))
    for w in root.iter('way'):
        t = {x.get('k'): x.get('v') for x in w.findall('tag')}
        if t.get('highway') not in ('trunk', 'primary'): continue
        for nd in w.findall('nd'):
            p = nodes.get(nd.get('ref'))
            if p:
                tt = tile(*p)
                if tt != cur and tt not in seen and abs(tt[0]-cur[0]) <= 1 and abs(tt[1]-cur[1]) <= 1: exits.add(tt)
    if not exits: print('stuck'); break
    cur = min(exits, key=lambda t: math.hypot(t[0]-goal[0], t[1]-goal[1]))
