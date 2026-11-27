/*
  Street name signs floating over Suva's real streets, from the names in OpenStreetMap. One label per
  stretch of road (repeated about every 300 m on long roads), shown only near the camera.
*/
import { terrain } from '../world/terrain/heights.js';
import * as THREE from '../shared/three.js';

function labelTexture(text, main) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = '600 44px Poppins, system-ui, sans-serif';
  x.font = font; const w = Math.ceil(x.measureText(text).width) + 48;
  c.width = w; c.height = 72;
  x.font = font;
  x.fillStyle = main ? '#0c5394' : '#2e6b3a'; x.beginPath(); x.roundRect(2, 2, w - 4, 68, 14); x.fill();
  x.strokeStyle = '#ffffff'; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#ffffff'; x.textBaseline = 'middle'; x.fillText(text, 24, 38);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return { t, aspect: w / 72 };
}

const _v = new THREE.Vector3();

export function buildStreetNames(scene, roads) {
  const group = new THREE.Group(); group.name = 'street-names'; scene.add(group);
  const textures = new Map(), labels = [], placed = [];
  for (const road of roads.network) {
    if (!road.name || road.len < 40) continue;
    const main = ['trunk', 'primary', 'secondary'].includes(road.type);
    const every = 300, count = Math.max(1, Math.floor(road.len / every));
    for (let n = 0; n < count; n++) {
      const at = road.len * (n + 0.5) / count, p = pointAt(road.P, at);
      if (placed.some(q => q.name === road.name && Math.hypot(q.x - p.x, q.z - p.z) < 180)) continue;
      placed.push({ name: road.name, x: p.x, z: p.z });
      let tex = textures.get(road.name + main); if (!tex) textures.set(road.name + main, tex = labelTexture(road.name, main));
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.t, depthTest: true, fog: false }));
      const h = main ? 5 : 4; s.scale.set(h * tex.aspect, h, 1); s.userData = { h, aspect: tex.aspect };
      s.position.set(p.x, (main ? 16 : 12) + terrain.ground(p.x, p.z), p.z); s.renderOrder = 10; s.name = road.name;
      group.add(s); labels.push(s);
    }
  }
  return {
    group, labels,
    update(camera, target) {                           // show labels near what the camera looks at
      const far = Math.max(450, camera.position.distanceTo(target) * 1.4);
      const W = innerWidth, H = innerHeight;
      // Pixels per metre at 1 m away; a sign is never drawn taller than MAX_PX on screen
      const pxPerM = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
      const MAX_PX = 30;
      const hud = typeof document !== 'undefined' && document.getElementById('hud');
      const safe = hud ? hud.getBoundingClientRect() : null;
      for (const s of labels) {
        s.visible = group.visible && Math.hypot(s.position.x - target.x, s.position.z - target.z) < far;
        if (!s.visible) continue;
        const d = camera.position.distanceTo(s.position);
        const h = Math.min(s.userData.h, MAX_PX * d / pxPerM);
        s.scale.set(h * s.userData.aspect, h, 1);
        if (!safe) continue;
        // Hide a sign while any part of it would be under the top-left panel
        _v.copy(s.position).project(camera);
        if (_v.z > 1) continue;
        const sx = (_v.x + 1) / 2 * W, sy = (1 - _v.y) / 2 * H;
        const halfW = h * s.userData.aspect * pxPerM / d / 2, halfH = h * pxPerM / d / 2;
        if (sx + halfW > safe.left - 8 && sx - halfW < safe.right + 8 && sy + halfH > safe.top - 8 && sy - halfH < safe.bottom + 8) s.visible = false;
      }
    }
  };
}

export function pointAt(P, at) {
  for (let i = 1; i < P.length; i++) {
    const L = Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
    if (at <= L) { const t = L ? at / L : 0; return { x: P[i - 1].x + (P[i].x - P[i - 1].x) * t, z: P[i - 1].z + (P[i].z - P[i - 1].z) * t, i }; }
    at -= L;
  }
  const p = P[P.length - 1]; return { x: p.x, z: p.z, i: P.length - 1 };
}
