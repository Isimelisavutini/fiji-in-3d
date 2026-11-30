import * as THREE from '../../../../../../city/shared/three.js';
import { box } from '../../../../../../city/shared/parts.js';
import { build } from './radisson-blu-resort-fiji-denarau-island/model.js';

const host = document.querySelector('main');
const status = document.querySelector('[role="status"]');

try {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b8dded');
  scene.add(new THREE.HemisphereLight('#e6f5ff', '#897951', 2));
  const sun = new THREE.DirectionalLight('#fff2d8', 2.4);
  sun.position.set(-85, 115, 55);
  scene.add(sun);
  box(scene, 600, 1, 600, '#258d9b', 0, -1.2);
  scene.add(build({ preview: true }));

  const camera = new THREE.PerspectiveCamera(44, 1, 0.1, 700);
  let angle = 1.12;
  function draw() {
    renderer.setSize(host.clientWidth, host.clientHeight);
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    camera.position.set(Math.sin(angle) * 250, 165, Math.cos(angle) * 250);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }

  for (const button of document.querySelectorAll('[data-turn]')) {
    button.addEventListener('click', () => {
      angle += Number(button.dataset.turn);
      draw();
    });
    button.disabled = false;
  }
  new ResizeObserver(draw).observe(host);
  draw();
  status.textContent = '';
} catch (error) {
  status.textContent = 'Could not start the 3D preview. A browser with WebGL is required.';
  console.error(error);
}
