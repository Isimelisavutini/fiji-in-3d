/*
  Business names on Suva's buildings, from OpenStreetMap (every named shop, restaurant, bank, hotel,
  office, fuel station and so on in the map box; tools/build-suva-map.py matches each one to its
  building).

  - A business inside or beside a footprint gets a fascia board on its building's wall on the side
    where it is mapped, facing out.
  - A business that is its own building (or an area such as the hospital grounds) gets its board on
    the building's front, the side facing the nearest road.
  - A business with no building mapped gets a board on a post where OpenStreetMap puts it.
  - Big places people find their way by (hospitals, hotels, the market, malls, bus stations) also get
    a floating label, like the street names. Venues with their own signs hide it when you are close.
  Damodar City, the stadium and CWM Hospital put up their own signs, so their businesses are left to them.
*/
import * as THREE from '../shared/three.js';
import { points } from './projection.js';
import { signBoard } from '../shared/sign.js';
import { terrain } from '../world/terrain/heights.js';
import { box } from '../shared/parts.js';

const COLOURS = {                          // board colour by kind of business: [background, text]
  shop: ['#ffffff', '#1b2a3a'], amenity: ['#1b2a3a', '#ffffff'], tourism: ['#0b3d7a', '#ffffff'],
  office: ['#e9edf0', '#22313f'], craft: ['#7a4a1f', '#ffffff'], healthcare: ['#ffffff', '#b3261e'], leisure: ['#2e6b3a', '#ffffff']
};
const colours = k => k === 'amenity:hospital' || k === 'amenity:pharmacy' || k === 'amenity:clinic' ? ['#ffffff', '#b3261e']
  : k === 'amenity:bank' ? ['#0c5394', '#ffffff'] : k === 'amenity:fuel' ? ['#f0c419', '#1b2a3a'] : COLOURS[k.split(':')[0]] || COLOURS.shop;
const LANDMARK = new Set(['amenity:hospital', 'amenity:marketplace', 'tourism:hotel', 'shop:mall', 'shop:department_store', 'amenity:bus_station', 'leisure:sports_centre', 'amenity:cinema']);

function labelTexture(text, bg) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = '700 44px Poppins, system-ui, sans-serif';
  x.font = font; const w = Math.ceil(x.measureText(text).width) + 48;
  c.width = w; c.height = 72; x.font = font;
  x.fillStyle = bg; x.beginPath(); x.roundRect(2, 2, w - 4, 68, 14); x.fill();
  x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#ffffff'; x.textBaseline = 'middle'; x.fillText(text, 24, 38);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return { t, aspect: w / 72 };
}

/* the wall of the building's model (the box it is built in) on the side where the business is mapped,
   so the board always sits on a wall you can see, even where the model is smaller than the footprint */
function modelWall(item, x, z) {
  const f = { x: Math.sin(item.yaw), z: Math.cos(item.yaw) }, r = { x: f.z, z: -f.x }, dx = x - item.x, dz = z - item.z;
  const faces = [[f, item.d / 2, item.w], [{ x: -f.x, z: -f.z }, item.d / 2, item.w], [r, item.w / 2, item.d], [{ x: -r.x, z: -r.z }, item.w / 2, item.d]];
  let best = null;
  for (const [o, half, L] of faces) {
    const score = (o.x * dx + o.z * dz) / (half || 1);
    if (!best || score > best.score) best = { score, o, half, L };
  }
  const { o, half, L } = best;
  return { x: item.x + o.x * half, z: item.z + o.z * half, L, ox: o.x, oz: o.z };   // boards start from the middle of the wall
}

export function buildBusinessSigns(scene, map, buildings, roads) {
  const group = new THREE.Group(); group.name = 'business-signs'; scene.add(group);
  const labels = new THREE.Group(); labels.name = 'business-labels'; scene.add(labels);
  const list = map.businesses || [], byIndex = new Map(buildings.plan.map(b => [b.i, b]));
  const perWall = new Map(), signs = [];
  for (const biz of list) {
    const fp = biz.b >= 0 ? map.buildings[biz.b] : null;
    const own = (fp && fp.v) || biz.v;                              // Damodar City, the stadium, CWM and Tiko's sign their own
    const item = fp && !own ? byIndex.get(biz.b) : null, [bg, fg] = colours(biz.k);
    const w = Math.min(9, Math.max(3.2, biz.n.length * 0.36)), h = 0.9;
    let at;
    if (item && (biz.m === 'in' || biz.m === 'near')) at = modelWall(item, biz.x, biz.z);
    else if (item) {                                                // its own building: the front, facing the road
      const fx = Math.sin(item.yaw), fz = Math.cos(item.yaw);
      at = { x: item.x + fx * item.d / 2, z: item.z + fz * item.d / 2, L: item.w, ox: fx, oz: fz };
    }
    if (own || biz.top) { /* the venue's model carries its name */ }
    else if (at) {
      // several businesses on one wall stand side by side along it, then stack up
      const key = Math.round(at.x) + ',' + Math.round(at.z), n = perWall.get(key) || 0; perWall.set(key, n + 1);
      const along = { x: -at.oz, z: at.ox }, slots = Math.max(1, Math.floor(at.L / (w + 0.4)));
      const col = n % slots, row = Math.floor(n / slots), shift = slots > 1 ? (col - (slots - 1) / 2) * (w + 0.4) : 0;
      const y = Math.min(3.1 + row * 1.1, item.h - 1.1);
      const s = signBoard(group, biz.n, w, h, at.x + along.x * shift + at.ox * 0.12, Math.max(1.6, y) + (item.y || 0), at.z + along.z * shift + at.oz * 0.12, Math.atan2(at.ox, at.oz), bg, fg);
      signs.push(s); s.userData.biz = biz;
    } else {                                                        // no building mapped: a board on a post
      const r = roads && roads.network ? nearest(roads.network, biz.x, biz.z) : null;
      const yaw = r ? Math.atan2(r.x - biz.x, r.z - biz.z) : 0;
      const post = box(group, 0.14, 2.6, 0.14, '#5b6268', biz.x, terrain.ground(biz.x, biz.z), biz.z); post.userData.biz = biz; signs.push(post);
      const s = signBoard(group, biz.n, w, h, biz.x + Math.sin(yaw) * 0.1, 2.6 + terrain.ground(biz.x, biz.z), biz.z + Math.cos(yaw) * 0.1, yaw, bg, fg);
      signs.push(s); s.userData.biz = biz;
    }
    if (LANDMARK.has(biz.k) && typeof document !== 'undefined') {
      const tex = labelTexture(biz.n, biz.k === 'amenity:hospital' ? '#b3261e' : '#7a1f2b');
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.t, fog: false }));
      const c = own ? centre(points(fp.p)) : item || biz, top = own ? (fp.l || 2) * 3.6 : item ? item.h : biz.top || 4, hh = 4.5;
      sp.scale.set(hh * tex.aspect, hh, 1); sp.position.set(c.x, top + 9 + (own ? terrain.ground(c.x, c.z) : item ? item.y || 0 : terrain.ground(c.x, c.z)), c.z); sp.renderOrder = 10; sp.name = biz.n; sp.userData.own = !!own;
      labels.add(sp);
    }
  }
  return {
    group, labels, count: list.length, signs: signs.filter(s => s.userData.sign).length,
    update(camera, target) {                                        // boards near the camera, labels a little further
      const far = Math.max(300, camera.position.distanceTo(target) * 0.9);
      for (const s of group.children) s.visible = Math.abs(s.position.x - target.x) < far && Math.abs(s.position.z - target.z) < far;
      const lf = Math.max(600, camera.position.distanceTo(target) * 1.4);
      // a venue that carries its own name (Damodar City, the stadium) drops its floating label up close,
      // where its signs can be read and the label would only hide the building
      for (const s of labels.children) s.visible = Math.hypot(s.position.x - target.x, s.position.z - target.z) < lf
        && !(s.userData.own && camera.position.distanceTo(s.position) < 260);
    }
  };
}

const centre = P => ({ x: P.reduce((s, p) => s + p.x, 0) / P.length, z: P.reduce((s, p) => s + p.z, 0) / P.length });

function nearest(network, x, z) {
  let best = null;
  for (const r of network) for (const p of r.P) {
    if (Math.abs(p.x - x) > 80 || Math.abs(p.z - z) > 80) continue;
    const d = Math.hypot(p.x - x, p.z - z); if (!best || d < best.d) best = { d, x: p.x, z: p.z };
  }
  return best;
}

/* where a business is, for the Go to menu: its building's middle, else its mapped point */
export function businessPlace(map, name) {
  const biz = (map.businesses || []).find(b => b.n === name); if (!biz) return null;
  if (biz.b >= 0) { const P = points(map.buildings[biz.b].p); return { x: P.reduce((s, p) => s + p.x, 0) / P.length, z: P.reduce((s, p) => s + p.z, 0) / P.length }; }
  return { x: biz.x, z: biz.z };
}
