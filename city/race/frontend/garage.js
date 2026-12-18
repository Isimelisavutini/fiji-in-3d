/*
  The garage: its own small 3D room drawn into the menu's canvas (not the city's), so it opens instantly.
  You walk in under a rising roller door, and the car you pick turns slowly on a lit turntable.

  createGarage(canvas) -> { open(), show(carId), close(), dispose() }
*/
import * as THREE from '../../shared/three.js';
import { findGarageCar } from '../cars.js';

const MODELS = import.meta.url;   // models load from city/vehicles/, relative to this file

export function createGarage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070d);
  scene.fog = new THREE.Fog(0x05070d, 14, 34);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);

  /* ---------- the room ---------- */
  const W = 14, D = 16, H = 5.2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D + 10),
    new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: 0.32, metalness: 0.4 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 3; floor.receiveShadow = true; scene.add(floor);
  // painted bay lines
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (const x of [-3.4, 3.4]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 9), lineMat);
    l.rotation.x = -Math.PI / 2; l.position.set(x, 0.005, 0.5); scene.add(l);
  }
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x232833, roughness: 0.85 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat); back.position.set(0, H / 2, -D / 2 + 3); scene.add(back);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
    side.rotation.y = -s * Math.PI / 2; side.position.set(s * W / 2, H / 2, 3); scene.add(side);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: 0x111318 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, 3); scene.add(ceil);
  // neon strips on the walls
  const neon = (c, w, h, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
  };
  neon(0x0ea5e9, W - 1, 0.07, 0, 3.9, -D / 2 + 3.01);
  neon(0xa855f7, W - 1, 0.05, 0, 0.5, -D / 2 + 3.01);
  for (const s of [-1, 1]) neon(0x0ea5e9, D - 2, 0.06, s * (W / 2 - 0.01), 3.9, 3, -s * Math.PI / 2);
  // a sign on the back wall
  const sign = document.createElement('canvas'); sign.width = 1024; sign.height = 192;
  const sg = sign.getContext('2d');
  sg.fillStyle = '#e2e8f0'; sg.font = 'italic 900 112px Inter, system-ui, sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle';
  sg.shadowColor = '#38bdf8'; sg.shadowBlur = 28; sg.fillText('VITI GARAGE', 512, 100);
  const signTex = new THREE.CanvasTexture(sign); signTex.colorSpace = THREE.SRGBColorSpace;
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.2), new THREE.MeshBasicMaterial({ map: signTex, transparent: true, toneMapped: false }));
  signMesh.position.set(0, 3.1, -D / 2 + 3.02); scene.add(signMesh);
  // tool cabinets and tyre stacks along the walls, for the feel of a working garage
  const cab = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4, metalness: 0.3 });
  for (const x of [-5.6, -4.4, 4.4, 5.6]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.6), cab); c.position.set(x, 0.55, -D / 2 + 3.4); c.castShadow = true; scene.add(c);
  }
  const tyre = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.9 });
  for (const [x, z] of [[-6.1, 0.5], [6.1, 1.5]]) for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.15, 10, 24), tyre);
    t.rotation.x = Math.PI / 2; t.position.set(x, 0.16 + i * 0.3, z); t.castShadow = true; scene.add(t);
  }

  // the turntable
  const table = new THREE.Group(); scene.add(table);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.2, 0.12, 64),
    new THREE.MeshStandardMaterial({ color: 0x2b313c, roughness: 0.25, metalness: 0.7 }));
  disc.position.y = 0.06; disc.receiveShadow = true; table.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.18, 0.035, 8, 96), new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.13; scene.add(rim);
  const holder = new THREE.Group(); holder.position.y = 0.12; table.add(holder);

  // the roller door you walk in under
  const door = new THREE.Mesh(new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.6, metalness: 0.5, side: THREE.DoubleSide }));
  door.position.set(0, H / 2, 11); scene.add(door);
  for (let i = 0; i < 14; i++) {                // slats
    const s = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.03), new THREE.MeshBasicMaterial({ color: 0x374151, side: THREE.DoubleSide }));
    s.position.set(0, -H / 2 + 0.35 * i + 0.2, 0.01); door.add(s);
  }

  /* ---------- light ---------- */
  scene.add(new THREE.HemisphereLight(0x9cc8ff, 0x1a1208, 1.1));
  const key = new THREE.SpotLight(0xffffff, 260, 22, 0.6, 0.45, 1.4);
  key.position.set(0, H - 0.2, 1.5); key.target.position.set(0, 0, 0); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); scene.add(key, key.target);
  for (const s of [-1, 1]) {
    const f = new THREE.SpotLight(s < 0 ? 0x7dd3fc : 0xd8b4fe, 60, 18, 0.6, 0.6, 1.5);
    f.position.set(s * 5, 3.6, 5); f.target.position.set(0, 0.6, 0); scene.add(f, f.target);
  }

  /* ---------- the car ---------- */
  let carId = null, loading = 0;
  async function show(id) {
    if (id === carId) return;
    carId = id;
    const my = ++loading, car = findGarageCar(id);
    const mod = await import(new URL('../../' + car.model, MODELS).href);
    if (my !== loading) return;
    const body = mod.build({ seed: car.seed || 1 });
    body.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const box = new THREE.Box3().setFromObject(body), len = box.max.z - box.min.z;
    body.position.z = -(box.max.z + box.min.z) / 2;
    holder.clear(); holder.add(body);
    holder.scale.setScalar(len > 5.2 ? 4.6 / len : 1);
    holder.userData.pop = 0;
  }

  /* ---------- moving ---------- */
  let raf = 0, t = 0, walk = 0, last = 0, running = false, opened = 0;
  const aim = new THREE.Vector3();
  const from = new THREE.Vector3(0, 1.7, 19), to = new THREE.Vector3(0, 1.55, 7.4);
  function size() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 0.9 ? 58 : 42;              // phones held upright: see the whole car
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', size);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
    // the walk in: door rolls up, you step in (a little head bob), then the camera drifts round the car
    walk = Math.max(walk, Math.min(1, (now - opened) / 2600));     // real time, so it's 2.6 s even on a slow phone
    const e = walk < 0.5 ? 2 * walk * walk : 1 - Math.pow(-2 * walk + 2, 2) / 2;
    door.position.y = H / 2 + Math.min(1, walk * 2.2) * (H - 0.4);
    door.visible = walk < 0.6;
    camera.position.lerpVectors(from, to, e);
    camera.position.y += Math.sin(walk * Math.PI * 9) * 0.05 * (1 - e);
    const orbit = walk >= 1 ? Math.sin(t * 0.25) * 0.35 : 0;
    camera.position.x = Math.sin(orbit) * 7.4 * e;
    // wide screens: the car sits right of the info panel; phones (upright): above it
    const wide = camera.aspect > 1;
    aim.set(wide ? -2.6 * e : 0, wide ? 0.8 : -0.6 * e + 0.8, 0);
    camera.lookAt(aim);
    table.rotation.y += dt * 0.35;
    if (holder.userData.pop < 1) { holder.userData.pop = Math.min(1, holder.userData.pop + dt * 3); holder.position.y = 0.12 + (1 - holder.userData.pop) * 0.6; }
    renderer.render(scene, camera);
  }

  return {
    open(id) {
      size(); walk = 0; last = 0; opened = performance.now();
      show(id);
      if (!running) { running = true; raf = requestAnimationFrame(frame); }
    },
    show,
    skipWalk() { walk = 1; },
    close() { running = false; cancelAnimationFrame(raf); },
    dispose() { running = false; cancelAnimationFrame(raf); renderer.dispose(); },
  };
}
