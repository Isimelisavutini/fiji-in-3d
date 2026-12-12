/*
  The road network the route finder reads (issue #40), and the one place that knows the file format (#39 builds the files).

  Files: city/map/data/global/routing/manifest.json  { "format": "vc-routing-1", "files": ["tile-....json", ...], "source", "timestamp" }
  Each file (tiles may share nodes; a node id is the same in every file):
    {
      "nodes": [[id, x, z], ...],                      game metres (map/projection.js toXZ), 0.1 m
      "ways":  [[from, to, cls, name, flags, maxspeed, way, [x, z, x, z, ...]], ...]
                 from / to   node ids at the two ends (every junction is a node)
                 cls         OSM highway value: "trunk", "residential", "footway", "steps", ...
                 name        street name or "" (the ref, e.g. "Queens Road" / "A1", may be added after a " · ")
                 flags       bits: 1 one-way for cars from -> to (OSM -1 ways are stored reversed),
                                   2 no cars (motor_vehicle=no, footway, path, steps ...),
                                   4 no walking (foot=no, motorways), 8 roundabout, 16 inside a town (50 km/h default)
                 maxspeed    km/h from OSM, 0 when not tagged
                 way         OSM way id (turn restrictions name ways)
                 shape       the bends between the ends, flat [x, z, ...], may be empty
      "restrictions": [[via node, from way, to way, "no" | "only"], ...]
    }
  compileGraph(files) merges the files into packed arrays the router walks.
*/

export const ONEWAY = 1, NO_CAR = 2, NO_FOOT = 4, ROUNDABOUT = 8, URBAN = 16;

/* Fiji defaults (km/h) when OSM has no maxspeed: towns 50, open road 80 */
export const SPEED = {
  motorway: 80, trunk: 80, primary: 70, secondary: 60, tertiary: 50, unclassified: 40, residential: 30,
  living_street: 15, service: 15, track: 20, road: 30,
  motorway_link: 40, trunk_link: 40, primary_link: 40, secondary_link: 40, tertiary_link: 40,
};
export const TOWN_CAP = 50;

export function compileGraph(files) {
  const index = new Map(), xs = [], zs = [];
  const node = id => index.get(id);
  for (const f of files) for (const [id, x, z] of f.nodes || []) if (!index.has(id)) { index.set(id, xs.length); xs.push(x); zs.push(z); }
  const names = [''], nameIx = new Map([['', 0]]);
  const classes = [], classIx = new Map();
  const ways = [];
  for (const f of files) for (const w of f.ways || []) {
    const a = node(w[0]), b = node(w[1]);
    if (a === undefined || b === undefined || a === b && !(w[7] && w[7].length)) continue;
    ways.push([a, b, w]);
  }
  const E = ways.length;
  const g = {
    nodeCount: xs.length, edgeCount: E,
    x: Float64Array.from(xs), z: Float64Array.from(zs),
    from: new Int32Array(E), to: new Int32Array(E), length: new Float64Array(E), flags: new Uint8Array(E),
    speed: new Float32Array(E), cls: new Uint16Array(E), name: new Int32Array(E), way: new Float64Array(E),
    shapeStart: new Int32Array(E + 1), shape: null, names, classes,
    // directions out of each end: [a->b heading, b->a heading] for turn angles
    headOut: new Float32Array(E * 4), headIn: new Float32Array(E * 4),
    restrictions: new Map(),         // via node -> [{ fromWay, toWay, only }]
  };
  const shape = [];
  ways.forEach(([a, b, w], e) => {
    const [, , cls, name = '', flags = 0, maxspeed = 0, way = 0, bends = []] = w;
    g.from[e] = a; g.to[e] = b; g.flags[e] = flags; g.way[e] = way;
    if (!classIx.has(cls)) { classIx.set(cls, classes.length); classes.push(cls); }
    g.cls[e] = classIx.get(cls);
    if (!nameIx.has(name)) { nameIx.set(name, names.length); names.push(name); }
    g.name[e] = nameIx.get(name);
    let kmh = maxspeed > 0 ? maxspeed : (SPEED[cls] ?? 20);
    if (!(maxspeed > 0) && flags & URBAN) kmh = Math.min(kmh, TOWN_CAP);
    g.speed[e] = kmh / 3.6;
    g.shapeStart[e] = shape.length / 2;
    const pts = [g.x[a], g.z[a], ...bends, g.x[b], g.z[b]];
    let len = 0;
    for (let i = 2; i < pts.length; i += 2) len += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
    g.length[e] = len;
    for (const v of bends) shape.push(v);
    const unit = (dx, dz) => { const l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
    const n = pts.length;
    const first = unit(pts[2] - pts[0], pts[3] - pts[1]), last = unit(pts[n - 2] - pts[n - 4], pts[n - 1] - pts[n - 3]);
    // leaving a along the way, leaving b against it; arriving at b along it, arriving at a against it
    g.headOut.set([first[0], first[1], -last[0], -last[1]], e * 4);
    g.headIn.set([last[0], last[1], -first[0], -first[1]], e * 4);
  });
  g.shapeStart[E] = shape.length / 2;
  g.shape = Float64Array.from(shape);
  // adjacency: for each node, the edges touching it
  const deg = new Int32Array(g.nodeCount + 1);
  for (let e = 0; e < E; e++) { deg[g.from[e] + 1]++; if (g.to[e] !== g.from[e]) deg[g.to[e] + 1]++; }
  for (let i = 0; i < g.nodeCount; i++) deg[i + 1] += deg[i];
  g.adjStart = deg; g.adj = new Int32Array(deg[g.nodeCount]);
  const fill = deg.slice(0, g.nodeCount);
  for (let e = 0; e < E; e++) { g.adj[fill[g.from[e]]++] = e; if (g.to[e] !== g.from[e]) g.adj[fill[g.to[e]]++] = e; }
  for (const f of files) for (const [via, fromWay, toWay, kind] of f.restrictions || []) {
    const v = node(via); if (v === undefined) continue;
    if (!g.restrictions.has(v)) g.restrictions.set(v, []);
    g.restrictions.get(v).push({ fromWay, toWay, only: kind === 'only' });
  }
  g.maxSpeed = 1; for (let e = 0; e < E; e++) if (g.speed[e] > g.maxSpeed) g.maxSpeed = g.speed[e];
  g.grid = gridIndex(g);
  return g;
}

/* edge points, a -> b, flat [x, z, ...] */
export function edgePoints(g, e) {
  const out = [g.x[g.from[e]], g.z[g.from[e]]];
  for (let i = g.shapeStart[e] * 2; i < g.shapeStart[e + 1] * 2; i++) out.push(g.shape[i]);
  out.push(g.x[g.to[e]], g.z[g.to[e]]);
  return out;
}

/* a 250 m grid of edge pieces, for finding the nearest road to a point */
const CELL = 250;
function gridIndex(g) {
  const cells = new Map();
  for (let e = 0; e < g.edgeCount; e++) {
    const p = edgePoints(g, e);
    for (let i = 2; i < p.length; i += 2) {
      const x0 = Math.floor(Math.min(p[i - 2], p[i]) / CELL), x1 = Math.floor(Math.max(p[i - 2], p[i]) / CELL);
      const z0 = Math.floor(Math.min(p[i - 1], p[i + 1]) / CELL), z1 = Math.floor(Math.max(p[i - 1], p[i + 1]) / CELL);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
        const k = cx + ',' + cz; let c = cells.get(k); if (!c) cells.set(k, c = []);
        if (c[c.length - 1] !== e) c.push(e);
      }
    }
  }
  return { cells, size: CELL };
}

export async function loadGraph(base, fetchJSON = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status + ' ' + url); return r.json(); })) {
  const manifest = await fetchJSON(new URL('manifest.json', base).href);
  if (manifest.format !== 'vc-routing-1') throw new Error('unknown routing format ' + manifest.format);
  const files = await Promise.all(manifest.files.map(f => fetchJSON(new URL(f, base).href)));
  const g = compileGraph(files);
  g.meta = { source: manifest.source, timestamp: manifest.timestamp };
  return g;
}
