#!/usr/bin/env python3
"""
Draws a race route as a map image, from the same map files the game uses.

  python3 tools/draw-route-map.py [track-id] [out.png]     (default: suva-nausori -> city/race/tracks/suva-nausori.png)

Coastline, rivers, roads and buildings come from the game's OpenStreetMap files; the route and its checkpoints
from city/race/tracks/<id>.json. Needs cairocffi (pip install cairocffi).
"""
import glob, json, math, os, sys
import cairocffi as cairo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRACK = sys.argv[1] if len(sys.argv) > 1 else 'suva-nausori'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, f'city/race/tracks/{TRACK}.png')
W, H = 2400, 2600
PANEL = 330                     # the title band at the top

ORIGIN = (-18.140, 178.435)
KX = 111320 * math.cos(math.radians(ORIGIN[0])); KZ = 110574
def to_xz(lon, lat): return ((lon - ORIGIN[1]) * KX, (ORIGIN[0] - lat) * KZ)

track = json.load(open(os.path.join(ROOT, f'city/race/tracks/{TRACK}.json')))
line = [(track['line'][i], track['line'][i + 1]) for i in range(0, len(track['line']), 2)]
xs = [p[0] for p in line]; zs = [p[1] for p in line]
pad = 900
x0, x1, z0, z1 = min(xs) - pad - 1400, max(xs) + pad + 1600, min(zs) - pad - 300, max(zs) + pad + 500
S = min(W / (x1 - x0), (H - PANEL) / (z1 - z0))
cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
def P(x, z): return (W / 2 + (x - cx) * S, PANEL + (H - PANEL) / 2 + (z - cz) * S)
def visible(flat):
    for i in range(0, len(flat), 2):
        if x0 - 3000 < flat[i] < x1 + 3000 and z0 - 3000 < flat[i + 1] < z1 + 3000: return True
    return False

surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
g = cairo.Context(surf)
g.set_line_join(cairo.LINE_JOIN_ROUND); g.set_line_cap(cairo.LINE_CAP_ROUND)
def rgb(h, a=1): h = h.lstrip('#'); g.set_source_rgba(int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255, a)
def path(flat, close=False, jump=None):
    g.move_to(*P(flat[0], flat[1]))
    for i in range(2, len(flat), 2):
        if jump and math.hypot(flat[i] - flat[i - 2], flat[i + 1] - flat[i - 1]) > jump: g.move_to(*P(flat[i], flat[i + 1]))
        else: g.line_to(*P(flat[i], flat[i + 1]))
    if close: g.close_path()

# sea and land
rgb('#9fd0e6'); g.paint()
island = json.load(open(os.path.join(ROOT, 'city/map/data/global/island.json')))
rgb('#eef1e4')
for ring in island['land']: path(ring, True)
g.fill()

# rivers and lakes
wb = json.load(open(os.path.join(ROOT, 'city/map/data/global/water/water-bodies.geojson')))
rgb('#9fd0e6')
for f in wb['features']:
    geo = f['geometry']; polys = geo['coordinates'] if geo['type'] == 'MultiPolygon' else [geo['coordinates']]
    for poly in polys:
        for ring in poly[:1]:
            flat = [v for lon, lat in ring for v in to_xz(lon, lat)]
            if visible(flat): path(flat, True); g.fill()
ww = json.load(open(os.path.join(ROOT, 'city/map/data/global/water/waterways.geojson')))
for f in ww['features']:
    geo = f['geometry']
    if geo['type'] != 'LineString': continue
    flat = [v for lon, lat in geo['coordinates'] for v in to_xz(lon, lat)]
    if not visible(flat): continue
    kind = f['properties'].get('waterway')
    g.set_line_width({'river': 5, 'stream': 2}.get(kind, 1.4)); rgb('#8cc4dc'); path(flat); g.stroke()

# map files: buildings and roads
maps = [json.load(open(os.path.join(ROOT, p))) for p in
        ['Divisions/central/city/suva/map.json', 'Divisions/central/towns/nausori/map.json']]
hw = [json.load(open(f)) for f in sorted(glob.glob(os.path.join(ROOT, 'city/map/data/global/highways/*.json')))]
rgb('#d9d4c7')
for m in maps:
    for b in m.get('buildings', []):
        if visible(b['p']): path(b['p'], True); g.fill()
WIDTH = {'motorway': 9, 'trunk': 9, 'primary': 8, 'secondary': 6.5, 'tertiary': 5, 'unclassified': 3.6, 'residential': 3, 'living_street': 2.4,
         'service': 1.6, 'trunk_link': 5, 'primary_link': 5, 'secondary_link': 4, 'tertiary_link': 3.5}
roads = [r for m in maps + hw for r in m.get('roads', []) if r.get('t') in WIDTH and len(r.get('p', [])) >= 4 and visible(r['p'])]
roads.sort(key=lambda r: WIDTH[r['t']])
for casing in (True, False):
    for r in roads:
        w = WIDTH[r['t']]
        g.set_line_width(w + 2.2 if casing else w)
        if casing: rgb('#b9b3a3')
        else: rgb('#fbe7a1' if r['t'] in ('motorway', 'trunk', 'primary') else '#ffffff')
        path(r['p'], jump=1200); g.stroke()

# the route: glow, line, direction chevrons
for w, col, a in ((40, '#0ea5e9', 0.18), (26, '#0ea5e9', 0.28), (15, '#0b4a8f', 1), (10, '#22b8f0', 1)):
    g.set_line_width(w); rgb(col, a)
    g.move_to(*P(*line[0]))
    for p in line[1:]: g.line_to(*P(*p))
    g.stroke()
at = [0]
for i in range(1, len(line)): at.append(at[-1] + math.dist(line[i], line[i - 1]))
def point_at(d):
    for i in range(1, len(at)):
        if at[i] >= d:
            f = (d - at[i - 1]) / ((at[i] - at[i - 1]) or 1)
            a, b = line[i - 1], line[i]
            return (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f), math.atan2(b[1] - a[1], b[0] - a[0])
    return line[-1], 0
d = 400
while d < at[-1] - 300:
    (x, z), ang = point_at(d)
    px, py = P(x, z)
    g.save(); g.translate(px, py); g.rotate(ang)
    g.move_to(-5, -6); g.line_to(3, 0); g.line_to(-5, 6)
    g.set_line_width(3); g.set_source_rgb(1, 1, 1); g.stroke(); g.restore()
    d += 650

LABELS = []
def free(x, y, w, h):
    for (a, b, c, d) in LABELS:
        if x < c and x + w > a and y < d and y + h > b: return False
    return True
def text(s, x, y, size, col='#0f172a', weight=cairo.FONT_WEIGHT_BOLD, align='l', halo=True, italic=False):
    g.select_font_face('DejaVu Sans', cairo.FONT_SLANT_ITALIC if italic else cairo.FONT_SLANT_NORMAL, weight)
    g.set_font_size(size)
    xb, yb, ew, eh, xa, ya = g.text_extents(s)
    tx = x - (ew / 2 if align == 'c' else ew if align == 'r' else 0) - xb
    if halo:
        g.move_to(tx, y); g.text_path(s); g.set_line_width(size / 4.2); g.set_source_rgba(1, 1, 1, 0.92); g.stroke()
    g.move_to(tx, y); rgb(col); g.show_text(s); g.new_path()
    return ew

# checkpoints
for k, d in enumerate(range(800, int(at[-1]) - 299, 800), start=1):
    (x, z), _ = point_at(d)
    px, py = P(x, z)
    g.new_path(); g.arc(px, py, 15, 0, 2 * math.pi); rgb('#0b4a8f'); g.fill_preserve(); g.set_line_width(3); g.set_source_rgb(1, 1, 1); g.stroke()
    text(str(k), px, py + 6, 16, '#ffffff', align='c', halo=False)

# road names along the route, from the track's own list, placed at the middle of each stretch
total_via = sum(v['m'] for v in track['via']) or 1
run = 0
for i, v in enumerate(track['via']):
    mid = (run + v['m'] / 2) / total_via * at[-1]; run += v['m']
    (x, z), _ = point_at(mid)
    px, py = P(x, z)
    side = 1 if i % 2 == 0 else -1
    lx = px + side * 34
    g.move_to(px, py); g.line_to(lx, py - 26); g.set_line_width(2); rgb('#0b4a8f'); g.stroke()
    g.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); g.set_font_size(30)
    tw = g.text_extents(v['name'])[2]
    ty = py - 30
    while True:
        bx = lx + 6 if side > 0 else lx - 6 - tw
        if free(bx - 6, ty - 30, tw + 12, 40): break
        ty -= 44
    LABELS.append((bx - 6, ty - 30, bx + tw + 6, ty + 10))
    g.move_to(px, py); g.line_to(lx, ty + 4); g.set_line_width(2); rgb('#0b4a8f'); g.stroke()
    text(v['name'], lx + (6 if side > 0 else -6), ty, 30, '#0b4a8f', align='l' if side > 0 else 'r')

# start and finish
def pin(x, z, colour, title, sub, right=True, chequer=False):
    px, py = P(x, z)
    g.new_path(); g.arc(px, py, 26, 0, 2 * math.pi); rgb(colour); g.fill_preserve(); g.set_line_width(6); g.set_source_rgb(1, 1, 1); g.stroke()
    if chequer:
        for a in range(4):
            for b in range(4):
                if (a + b) % 2 == 0:
                    g.rectangle(px - 12 + a * 6, py - 12 + b * 6, 6, 6); g.set_source_rgb(1, 1, 1); g.fill()
    else:
        g.move_to(px - 8, py - 12); g.line_to(px + 12, py); g.line_to(px - 8, py + 12); g.close_path(); g.set_source_rgb(1, 1, 1); g.fill()
    tx, ty = (px + 44, py - 4) if right else (px - 10, py + 74)
    text(title, tx, ty, 40, colour, align='l')
    text(sub, tx, ty + 38, 28, '#334155', weight=cairo.FONT_WEIGHT_NORMAL, align='l')
    LABELS.append((tx - 10, ty - 42, tx + 520, ty + 50))

pin(*line[0], '#16a34a', 'START', track['from'], right=False)
pin(*line[-1], '#e11d48', 'FINISH', track['to'], right=True, chequer=True)

# place names (from the map: Suva and Nausori town centres) and the water
for name, x, z, size in (('SUVA', -2300, -150, 60), ('NAUSORI', 11500, -11250, 54)):
    if x0 < x < x1 and z0 < z < z1:
        px, py = P(x, z); text(name, px, py, size, '#475569', align='c')
for name, (lon, lat) in (('Laucala Bay', (178.475, -18.12)), ('Rewa River', (178.575, -18.06))):
    px, py = P(*to_xz(lon, lat))
    if PANEL < py < H: text(name, px, py, 34, '#2b7ea8', weight=cairo.FONT_WEIGHT_NORMAL, align='c', italic=True)

# title band
grad = cairo.LinearGradient(0, 0, W, 0); grad.add_color_stop_rgb(0, 0.01, 0.03, 0.09); grad.add_color_stop_rgb(1, 0.06, 0.09, 0.2)
g.rectangle(0, 0, W, PANEL); g.set_source(grad); g.fill()
g.rectangle(0, PANEL - 8, W, 8); rgb('#22b8f0'); g.fill()
text('VIRTUAL CITY  ·  STREET RACING', 70, 92, 38, '#fde047', halo=False, italic=True)
text(f"{track['from'].replace(' Station', ' Stand')}  →  {track['to'].replace(' Station', ' Stand')}", 70, 182, 70, '#ffffff', halo=False, italic=True)
n_cp = len(range(800, int(at[-1]) - 299, 800)) + 1
text(f"{at[-1] / 1000:.1f} km  ·  {n_cp} checkpoints  ·  " + '  →  '.join(v['name'] for v in track['via']), 70, 262, 36, '#cbd5e1', weight=cairo.FONT_WEIGHT_NORMAL, halo=False)

# scale bar and north arrow
km = 2000 * S
bx, by = W - 80 - km, H - 120
g.rectangle(bx - 20, by - 60, km + 80, 100); g.set_source_rgba(1, 1, 1, 0.85); g.fill()
for i in range(2):
    g.rectangle(bx + i * km / 2, by, km / 2, 14); rgb('#0f172a' if i == 0 else '#94a3b8'); g.fill()
text('0', bx, by - 12, 24, halo=False, align='c'); text('1', bx + km / 2, by - 12, 24, halo=False, align='c'); text('2 km', bx + km, by - 12, 24, halo=False, align='c')
nx, ny = 110, PANEL + 120
g.move_to(nx, ny - 50); g.line_to(nx + 26, ny + 30); g.line_to(nx, ny + 14); g.line_to(nx - 26, ny + 30); g.close_path(); rgb('#0f172a'); g.fill()
text('N', nx, ny - 62, 36, align='c')
text('Map data © OpenStreetMap contributors, ODbL', W - 40, H - 34, 24, '#475569', weight=cairo.FONT_WEIGHT_NORMAL, align='r')

surf.write_to_png(OUT)
print('wrote', OUT)
