/*
  The route in the 3D world (issue #44). The trip panel (trip/panel.js) sends 'trip-route' when a route is picked
  (detail: { route, routes, from, to, mode }) and 'trip-clear' when the trip closes; this file draws it:
    - the picked route as a bright blue band with a white edge, the other routes in grey underneath;
      walking routes are dotted
    - the band lies on the ground (terrain heights every 8 m, so it follows the hills between road corners)
      and is drawn just above the road surface
    - its width and lift grow with the camera distance, so it reads as a line from high up and as a band
      on the road when close, without sinking into the hills or the road
    - the camera flies to fit the route; a trip too long to see at once starts at its beginning
  The line is the route finder's own points (left-hand driving, one-ways and turn bans are the router's job);
  nothing here guesses a route.
*/
import * as THREE from '../shared/three.js';
import { densify, ribbonArrays, routeBounds, fitView } from './route-geometry.js';

const NARROW = matchMedia('(max-width: 600px)');
const STYLE = {
  chosen: { core: '#1a73e8', edge: '#ffffff', width: 1, order: 30 },
  other: { core: '#8a94a6', edge: '#4b5563', width: 0.8, order: 20 },
};

const vertexShader = /* glsl */`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec2 side;
  attribute float along;
  uniform float halfWidth, minHalf, maxHalf, lift;
  varying float vAlong;
  varying float vScale;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    float d = distance(cameraPosition, world.xyz);
    float h = clamp(d * halfWidth, minHalf, maxHalf);
    world.xz += side * h;
    world.y += lift + d * 0.004;              // above the road (roads sit 0.06 m up) and clear of the hills between samples
    vAlong = along;
    vScale = h;
    gl_Position = projectionMatrix * viewMatrix * world;
    #include <logdepthbuf_vertex>
  }`;
const fragmentShader = /* glsl */`
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform vec3 color;
  uniform float opacity, dotted;
  varying float vAlong;
  varying float vScale;
  void main() {
    #include <logdepthbuf_fragment>
    if (dotted > 0.5 && fract(vAlong / (vScale * 5.0)) > 0.55) discard;
    gl_FragColor = vec4(color, opacity);
    #include <colorspace_fragment>
  }`;

function band(arrays, { color, halfWidth, minHalf, maxHalf, lift, order, dotted, opacity = 1 }) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(arrays.position, 3));
  geo.setAttribute('side', new THREE.BufferAttribute(arrays.side, 2));
  geo.setAttribute('along', new THREE.BufferAttribute(arrays.along, 1));
  geo.setIndex(new THREE.BufferAttribute(arrays.index, 1));
  geo.computeBoundingSphere();
  geo.boundingSphere.radius += 400;          // the band widens on the graphics card
  const mat = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, transparent: opacity < 1, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      color: { value: new THREE.Color(color) }, opacity: { value: opacity }, dotted: { value: dotted ? 1 : 0 },
      halfWidth: { value: halfWidth }, minHalf: { value: minHalf }, maxHalf: { value: maxHalf }, lift: { value: lift },
    },
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = order; mesh.frustumCulled = true; mesh.name = 'trip-route-band';
  return mesh;
}

function routeMesh(route, chosen, mode, ground) {
  const pts = densify(route.points || [], 8);
  if (pts.length < 2) return null;
  const arrays = ribbonArrays(pts, ground);
  const s = chosen ? STYLE.chosen : STYLE.other, walk = mode === 'walk';
  const base = (walk ? 1.4 : 2.2) * s.width;       // metres either side of the centre when close
  const g = new THREE.Group(); g.name = chosen ? 'trip-route' : 'trip-route-alt';
  g.add(band(arrays, { color: s.edge, halfWidth: 0.0062 * s.width, minHalf: base + 0.7, maxHalf: 90, lift: chosen ? 0.35 : 0.25, order: s.order, dotted: walk }));
  g.add(band(arrays, { color: s.core, halfWidth: 0.0042 * s.width, minHalf: base, maxHalf: 60, lift: chosen ? 0.4 : 0.3, order: s.order + 1, dotted: walk }));
  g.userData = { length: arrays.length, points: pts.length };
  return g;
}

/* ---------- following the panel ---------- */
const layer = new THREE.Group(); layer.name = 'trip-routes';
let added = false;

function clear() {
  for (const g of [...layer.children]) {
    layer.remove(g);
    g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }
}

let lastKey = '';
function show({ route, routes = [route], mode, from }) {
  const c = window.__city; if (!c || !route?.points?.length) return;
  if (!added) { c.scene.add(layer); added = true; }
  clear();
  const ground = (x, z) => c.ground(x, z);
  for (const r of routes) if (r !== route) { const m = routeMesh(r, false, mode, ground); if (m) layer.add(m); }
  const main = routeMesh(route, true, mode, ground); if (main) layer.add(main);
  // fit the camera once per trip (not again when only the picked route changes, so the view doesn't jump)
  const key = routes.map(r => `${r.distance_m}|${r.points.length}`).join(',') + mode;
  if (key !== lastKey) {
    lastKey = key;
    const all = routes.flatMap(r => r.points);
    const view = fitView(routeBounds(all), { narrow: NARROW.matches, start: from || route.points[0] });
    if (view && c.flyTo) c.flyTo(view.target, view.dist);
  }
  window.__tripRoute = { routes: layer.children.length, length: main?.userData.length || 0 };   // for tests
}

addEventListener('trip-route', e => show(e.detail || {}));
addEventListener('trip-clear', () => { clear(); lastKey = ''; window.__tripRoute = null; });
