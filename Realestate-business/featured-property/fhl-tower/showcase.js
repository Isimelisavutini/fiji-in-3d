/*
  FHL Tower's interactive 3D Featured Property showcase (showcase.html), opened in the city's
  showcase modal when a visitor taps FHL Tower in 3D Suva or picks it in the Go to menu.
*/
import * as THREE from '../../../city/shared/three.js';
import { FHL_TOWER_SITE_CENTER, FHL_TOWER_YAW } from './architecture.js';

export const FHL_SHOWCASE_URL = new URL('./showcase.html', import.meta.url);
const MAX_TAP_DISTANCE = 6;
const MAX_VIEW_DISTANCE = 450;

export function fhlTowerSite(plan) {
  const b = plan.find(item => item.landmark === 'fhl-tower');
  if (!b) return null;
  const x = FHL_TOWER_SITE_CENTER.x;
  const z = FHL_TOWER_SITE_CENTER.z;
  const box = new THREE.Mesh(new THREE.BoxGeometry(62, b.h, 28), new THREE.MeshBasicMaterial());
  box.position.set(x, (b.y ?? 0) + b.h / 2, z);
  box.rotation.y = FHL_TOWER_YAW;
  box.updateMatrixWorld(true);
  const group = new THREE.Group();
  group.add(box);
  group.updateMatrixWorld(true);
  return { group, x, z, index: b.i };
}

export function connectFhlTowerTap({ canvas, camera, site, open }) {
  if (!site || !open) return;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let press = null;

  canvas.addEventListener('pointerdown', event => {
    press = event.isPrimary && event.button === 0
      ? { id: event.pointerId, x: event.clientX, y: event.clientY }
      : null;
  });
  canvas.addEventListener('pointermove', event => {
    if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > MAX_TAP_DISTANCE) {
      press = null;
    }
  });
  canvas.addEventListener('pointercancel', () => { press = null; });
  canvas.addEventListener('pointerup', event => {
    const start = press;
    press = null;
    if (!start || start.id !== event.pointerId || Math.hypot(event.clientX - start.x, event.clientY - start.y) > MAX_TAP_DISTANCE) return;
    if (Math.hypot(camera.position.x - site.x, camera.position.z - site.z) > MAX_VIEW_DISTANCE) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      (event.clientX - rect.left) / rect.width * 2 - 1,
      1 - (event.clientY - rect.top) / rect.height * 2,
    );
    ray.setFromCamera(pointer, camera);
    if (ray.intersectObject(site.group, true).length) {
      open(canvas, FHL_SHOWCASE_URL, 'FHL Tower Suva — Featured Real-Estate 3D Showcase');
    }
  });
}
