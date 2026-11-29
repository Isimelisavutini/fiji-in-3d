import * as THREE from '../../../../shared/three.js';

const SHOWCASE = new URL('./showcase.html', import.meta.url);
const MAX_TAP_DISTANCE = 6;
const MAX_VIEW_DISTANCE = 350;

export function connectTappooShowcase({ dialog, canvas, camera, site }) {
  const close = dialog.querySelector('button');
  const frameHost = dialog.querySelector('.tappoo-showcase-frame');
  let trigger = null;
  let press = null;

  function open(from) {
    if (dialog.open) return;
    trigger = from;
    const frame = document.createElement('iframe');
    frame.title = 'TappooCity Suva interactive architecture';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.src = SHOWCASE.href;
    frameHost.replaceChildren(frame);
    dialog.showModal();
    close.focus();
  }

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    frameHost.replaceChildren(); // Releases the showcase's separate WebGL context.
    trigger?.focus();
    trigger = null;
  });

  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  canvas.addEventListener('pointerdown', event => {
    press = event.isPrimary && event.button === 0 ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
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
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    ray.setFromCamera(pointer, camera);
    if (ray.intersectObject(site.group, true).length) open(canvas);
  });
  return open;
}
