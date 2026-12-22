#!/usr/bin/env python3
"""
Builds a race track that follows real roads, from the game's own OpenStreetMap road files.

  python3 tools/build-race-track.py            -> city/race/tracks/suva-nausori.json

The full Viti Levu routing network is not built yet (issue #39), so this joins the road maps it needs
(Suva, the highway squares, Nausori) into one network and finds the quickest car route between two points,
like a driver would: main roads are faster than back streets, and one-way streets are not used the wrong way.
The result is the line the race follows, with checkpoints about every 800 m.
"""
import glob, heapq, json, math, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAR = {  # km/h by road class (routing-graph.js SPEED, Fiji defaults)
    'motorway': 80, 'trunk': 80, 'primary': 70, 'secondary': 60, 'tertiary': 50, 'unclassified': 40,
    'residential': 35, 'living_street': 15, 'service': 15,
    'trunk_link': 50, 'primary_link': 50, 'secondary_link': 40, 'tertiary_link': 40,
}
JOIN = 4.0          # metres: road ends this close are the same junction (maps cut at different places)

TRACKS = [{
    'id': 'suva-nausori',
    'name': 'Suva Bus Stand to Nausori Bus Stand',
    'short': 'Suva → Nausori',
    'from': {'name': 'Suva Bus Station', 'x': -1059.3, 'z': -523.0},
    'to': {'name': 'Nausori Bus Station', 'x': 9905.0, 'z': -12447.0},
    'files': ['Divisions/central/city/suva/map.json', 'Divisions/central/towns/nausori/map.json',
              'city/map/data/global/highways/*.json'],
}]


def load_roads(patterns):
    roads = []
    for pat in patterns:
        for f in sorted(glob.glob(os.path.join(ROOT, pat))):
            for r in json.load(open(f)).get('roads', []):
                if r.get('t') in CAR and len(r.get('p', [])) >= 4:
                    roads.append(r)
    return roads


def build_graph(roads):
    ids, pts, adj = {}, [], {}
    grid = {}

    def node(x, z):
        k = (round(x, 1), round(z, 1))
        if k in ids:
            return ids[k]
        gx, gz = int(x // JOIN), int(z // JOIN)
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for i in grid.get((gx + dx, gz + dz), ()):
                    if math.hypot(pts[i][0] - x, pts[i][1] - z) <= JOIN:
                        ids[k] = i
                        return i
        i = len(pts)
        pts.append((x, z)); ids[k] = i
        grid.setdefault((gx, gz), []).append(i)
        return i

    for r in roads:
        p, speed = r['p'], CAR[r['t']] / 3.6
        one = r.get('o') or r.get('oneway')
        prev = node(p[0], p[1])
        for j in range(2, len(p), 2):
            cur = node(p[j], p[j + 1])
            if cur == prev:
                continue
            d = math.hypot(pts[cur][0] - pts[prev][0], pts[cur][1] - pts[prev][1])
            name = r.get('n', '')
            adj.setdefault(prev, []).append((cur, d / speed, d, name))
            if not one:
                adj.setdefault(cur, []).append((prev, d / speed, d, name))
            prev = cur
    return pts, adj


def nearest(pts, adj, x, z):
    return min(adj, key=lambda i: (pts[i][0] - x) ** 2 + (pts[i][1] - z) ** 2)


def quickest(pts, adj, a, b):
    best, came = {a: 0.0}, {}
    q = [(0.0, 0.0, a)]
    bx, bz = pts[b]
    while q:
        _, g, u = heapq.heappop(q)
        if u == b:
            break
        if g > best.get(u, 1e18) + 1e-9:
            continue
        for v, s, d, n in adj.get(u, ()):
            nt = best[u] + s
            if nt < best.get(v, 1e18):
                best[v] = nt; came[v] = (u, d, n)
                h = math.hypot(pts[v][0] - bx, pts[v][1] - bz) / (80 / 3.6)
                heapq.heappush(q, (nt + h, nt, v))
    if b not in came:
        return None
    path, names = [b], []
    while path[-1] != a:
        u, d, n = came[path[-1]]
        names.append((n, d)); path.append(u)
    return path[::-1], names[::-1], best[b]


def simplify(line, tol=1.5):
    if len(line) < 3:
        return line
    (ax, az), (bx, bz) = line[0], line[-1]
    L = math.hypot(bx - ax, bz - az) or 1e-9
    far, idx = 0, 0
    for i in range(1, len(line) - 1):
        x, z = line[i]
        d = abs((bx - ax) * (az - z) - (ax - x) * (bz - az)) / L
        if d > far:
            far, idx = d, i
    if far <= tol:
        return [line[0], line[-1]]
    return simplify(line[:idx + 1], tol)[:-1] + simplify(line[idx:], tol)


def main():
    out_dir = os.path.join(ROOT, 'city/race/tracks')
    os.makedirs(out_dir, exist_ok=True)
    for tr in TRACKS:
        pts, adj = build_graph(load_roads(tr['files']))
        a = nearest(pts, adj, tr['from']['x'], tr['from']['z'])
        b = nearest(pts, adj, tr['to']['x'], tr['to']['z'])
        found = quickest(pts, adj, a, b)
        if not found:
            sys.exit(f"No road route found for {tr['id']}")
        path, names, secs = found
        line = simplify([pts[i] for i in path])
        length = sum(math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1]) for i in range(len(line) - 1))
        # the roads it uses, in order, with distance
        via = []
        for n, d in names:
            n = n or 'unnamed road'
            if via and via[-1][0] == n:
                via[-1][1] += d
            else:
                via.append([n, d])
        kept = []
        for n, d in via:
            if d < 150 or n == 'unnamed road':
                continue
            if kept and kept[-1][0] == n:
                kept[-1][1] += d
            else:
                kept.append([n, d])
        via = [{'name': n, 'm': round(d)} for n, d in kept]
        # checkpoints about every 800 m along the line, the last one the finish
        cps, run, step = [], 0.0, 800.0
        nxt = step
        for i in range(len(line) - 1):
            (x0, z0), (x1, z1) = line[i], line[i + 1]
            seg = math.hypot(x1 - x0, z1 - z0)
            while run + seg >= nxt and nxt < length - 300:
                f = (nxt - run) / seg
                cps.append([round(x0 + (x1 - x0) * f, 1), round(z0 + (z1 - z0) * f, 1)])
                nxt += step
            run += seg
        cps.append([round(line[-1][0], 1), round(line[-1][1], 1)])
        track = {
            'id': tr['id'], 'name': tr['name'], 'short': tr['short'],
            'from': tr['from']['name'], 'to': tr['to']['name'],
            'length_m': round(length), 'drive_s': round(secs),
            'via': via,
            'line': [v for p in line for v in (round(p[0], 1), round(p[1], 1))],
            'checkpoints': cps,
            'source': 'Roads from OpenStreetMap (game map files), route by tools/build-race-track.py',
            'attribution': 'Map data © OpenStreetMap contributors, ODbL',
        }
        f = os.path.join(out_dir, tr['id'] + '.json')
        json.dump(track, open(f, 'w'), separators=(',', ':'))
        print(f"{tr['id']}: {length / 1000:.1f} km, about {secs / 60:.0f} min at the speed limits, "
              f"{len(line)} points, {len(cps)} checkpoints")
        for v in via:
            print(f"   {v['name']}: {v['m'] / 1000:.1f} km")


if __name__ == '__main__':
    main()
