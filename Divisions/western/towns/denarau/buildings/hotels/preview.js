import * as THREE from '../../../../../../city/shared/three.js';
import { OrbitControls } from '../../../../../../city/vendor/OrbitControls.js';
import { box } from '../../../../../../city/shared/parts.js';
import { build } from './radisson-blu-resort-fiji-denarau-island/model.js';

const host = document.querySelector('main');
const status = document.querySelector('[role="status"]');

try {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#b8dded');
  scene.add(new THREE.HemisphereLight('#e6f5ff', '#897951', 1.6));
  const sun = new THREE.DirectionalLight('#fff2d8', 2.4);
  sun.position.set(-110, 140, 75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -160;
  sun.shadow.camera.right = 160;
  sun.shadow.camera.top = 140;
  sun.shadow.camera.bottom = -140;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 420;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  box(scene, 720, 1, 720, '#258d9b', -40, -1.25, 0);
  scene.add(build({ preview: true }));

  const camera = new THREE.PerspectiveCamera(44, 1, 0.5, 1000);
  camera.position.set(170, 145, 145);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(-18, 2, 0);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minDistance = 30;
  controls.maxDistance = 460;
  controls.update();

  function resize() {
    renderer.setSize(host.clientWidth, host.clientHeight);
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
  }

  for (const button of document.querySelectorAll('[data-turn]')) {
    button.addEventListener('click', () => {
      const delta = Number(button.dataset.turn);
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), delta);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    });
    button.disabled = false;
  }

  new ResizeObserver(resize).observe(host);
  resize();

  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
  status.textContent = '';
} catch (error) {
  status.textContent = 'Could not start the 3D preview. A browser with WebGL is required.';
  console.error(error);
}
