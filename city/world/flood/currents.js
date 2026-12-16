/*
  The current, shown as small arrows drifting on the floodwater. Each arrow sits on a wet cell,
  points and moves the way the water runs (grid.js currents()), and is coloured from pale blue
  (slow) to amber (fast, over about 2 m/s, where wading would be dangerous). Arrows that drift
  out of the water, stall, or grow old start again on another wet cell.
*/
import * as THREE from '../../shared/three.js';

const COUNT = 900, LIFE = 14;
const SLOW = new THREE.Color('#bfe3ff'), FAST = new THREE.Color('#ffb347');

export function createCurrents(parent) {
  const shape = new THREE.Shape([new THREE.Vector2(0, 3.2), new THREE.Vector2(1.3, -1.2), new THREE.Vector2(0, -0.4), new THREE.Vector2(-1.3, -1.2)]);
  const geo = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);     // flat on the water, pointing along -z
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), COUNT);
  mesh.name = 'flood-currents'; mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 3;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(mesh);

  const P = new Float32Array(COUNT * 3);      // x, z, age
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), col = new THREE.Color();
  let field = null, n = 0, cell = 1, level = 0, wetList = null;

  const velAt = (x, z) => {
    const i = Math.floor((x - field.x0) / cell), j = Math.floor((z - field.z0) / cell);
    if (i < 0 || j < 0 || i >= n || j >= n) return null;
    const k = j * n + i; if (!field.wet[k]) return null;
    return [field.vx[k], field.vz[k]];
  };
  function respawn(a) {
    const k = wetList[Math.floor(Math.random() * wetList.length)], i = k % n, j = (k - i) / n;
    P[a * 3] = field.x0 + (i + Math.random()) * cell; P[a * 3 + 1] = field.z0 + (j + Math.random()) * cell; P[a * 3 + 2] = Math.random() * LIFE;
  }

  return {
    mesh,
    setField(f, size, cellSize, waterLevel) {
      field = f; n = size; cell = cellSize; level = waterLevel;
      // only cells with a current worth showing (over 5 cm/s)
      const list = [];
      for (let k = 0; k < n * n; k++) if (f.wet[k] && Math.hypot(f.vx[k], f.vz[k]) > 0.05) list.push(k);
      wetList = list;
      mesh.count = list.length ? COUNT : 0;
      if (list.length) for (let a = 0; a < COUNT; a++) respawn(a);
    },
    update(dt) {
      if (!field || !wetList.length) return;
      for (let a = 0; a < COUNT; a++) {
        const v = velAt(P[a * 3], P[a * 3 + 1]);
        P[a * 3 + 2] += dt;
        if (!v || Math.hypot(v[0], v[1]) < 0.05 || P[a * 3 + 2] > LIFE) { respawn(a); continue; }
        const speed = Math.hypot(v[0], v[1]), drift = 6;       // shown 6x faster than real so it reads from above
        P[a * 3] += v[0] * dt * drift; P[a * 3 + 1] += v[1] * dt * drift;
        q.setFromAxisAngle(up, Math.atan2(v[0], v[1]) + Math.PI);   // the arrow points along -z before turning
        const size = 1.4 + Math.min(2, speed) * 0.8;
        m.compose(p.set(P[a * 3], level + 0.15, P[a * 3 + 1]), q, s.set(size, 1, size));
        mesh.setMatrixAt(a, m);
        mesh.setColorAt(a, col.copy(SLOW).lerp(FAST, Math.min(1, speed / 2)));
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  };
}
