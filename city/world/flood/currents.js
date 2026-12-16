/*
  Hydrodynamic river currents & drifting flood debris riding on the sloped water surface WSE(x, z).
    - Streamline chevron arrows coloured by velocity hazard:
        <0.5 m/s pale blue -> 0.5–1.5 m/s cyan -> 1.5–2.5 m/s amber -> >2.5 m/s danger red
    - Drifting debris (timber/branches) bobbing & carried downstream wherever depth > 0.35 m
*/
import * as THREE from '../../shared/three.js';

const ARROW_COUNT = 1350, ARROW_LIFE = 12;
const DEBRIS_COUNT = 360, DEBRIS_LIFE = 18;

const C_SLOW = new THREE.Color('#bae6fd');
const C_MOD  = new THREE.Color('#38bdf8');
const C_FAST = new THREE.Color('#f59e0b');
const C_EXT  = new THREE.Color('#ef4444');

function speedColor(speed, out) {
  if (speed < 0.6) return out.copy(C_SLOW).lerp(C_MOD, speed / 0.6);
  if (speed < 1.8) return out.copy(C_MOD).lerp(C_FAST, (speed - 0.6) / 1.2);
  return out.copy(C_FAST).lerp(C_EXT, Math.min(1, (speed - 1.8) / 1.4));
}

export function createCurrents(parent) {
  // Sleek hydrodynamic chevron arrow
  const shape = new THREE.Shape([
    new THREE.Vector2(0, 3.6),
    new THREE.Vector2(1.45, -1.0),
    new THREE.Vector2(0.45, -0.3),
    new THREE.Vector2(0, -1.7),
    new THREE.Vector2(-0.45, -0.3),
    new THREE.Vector2(-1.45, -1.0),
  ]);
  const geo = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(
    geo,
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }),
    ARROW_COUNT
  );
  mesh.name = 'flood-currents';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 4;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(mesh);

  // Floating timber/branch debris carried by deeper floodwater
  const debrisGeo = new THREE.CylinderGeometry(0.11, 0.15, 2.2, 5).rotateZ(Math.PI / 2);
  const debrisMesh = new THREE.InstancedMesh(
    debrisGeo,
    new THREE.MeshStandardMaterial({ color: '#5c4328', roughness: 0.9, metalness: 0.0 }),
    DEBRIS_COUNT
  );
  debrisMesh.name = 'flood-debris';
  debrisMesh.frustumCulled = false;
  debrisMesh.visible = false;
  debrisMesh.renderOrder = 3;
  debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(debrisMesh);

  const PA = new Float32Array(ARROW_COUNT * 3);   // x, z, age
  const PD = new Float32Array(DEBRIS_COUNT * 4);  // x, z, age, spinPhase
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), col = new THREE.Color();

  let field = null, n = 0, cell = 1, flowList = null, deepList = null;

  function sampleAt(x, z) {
    const fx = (x - field.x0) / cell - 0.5;
    const fz = (z - field.z0) / cell - 0.5;
    const i = Math.floor(fx), j = Math.floor(fz);
    if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return null;
    const k00 = j * n + i;
    if (!field.wet[k00]) return null;
    const tx = Math.max(0, Math.min(1, fx - i));
    const tz = Math.max(0, Math.min(1, fz - j));
    const k10 = k00 + 1, k01 = k00 + n, k11 = k01 + 1;
    const wse = (field.wse[k00] * (1 - tx) + field.wse[k10] * tx) * (1 - tz)
              + (field.wse[k01] * (1 - tx) + field.wse[k11] * tx) * tz;
    return { vx: field.vx[k00], vz: field.vz[k00], depth: field.depth[k00], wse };
  }

  function respawnArrow(a) {
    const k = flowList[Math.floor(Math.random() * flowList.length)];
    const i = k % n, j = (k - i) / n;
    PA[a * 3] = field.x0 + (i + Math.random()) * cell;
    PA[a * 3 + 1] = field.z0 + (j + Math.random()) * cell;
    PA[a * 3 + 2] = Math.random() * ARROW_LIFE;
  }

  function respawnDebris(a) {
    const k = deepList[Math.floor(Math.random() * deepList.length)];
    const i = k % n, j = (k - i) / n;
    PD[a * 4] = field.x0 + (i + Math.random()) * cell;
    PD[a * 4 + 1] = field.z0 + (j + Math.random()) * cell;
    PD[a * 4 + 2] = Math.random() * DEBRIS_LIFE;
    PD[a * 4 + 3] = Math.random() * Math.PI * 2;
  }

  return {
    mesh,
    debrisMesh,
    setField(f, size, cellSize) {
      field = f; n = size; cell = cellSize;
      const fl = [], dl = [];
      for (let k = 0; k < n * n; k++) {
        if (!f.wet[k]) continue;
        const sp = Math.hypot(f.vx[k], f.vz[k]);
        if (sp > 0.06) fl.push(k);
        if (sp > 0.22 && f.depth[k] > 0.35) dl.push(k);
      }
      flowList = fl;
      deepList = dl;
      mesh.count = fl.length ? ARROW_COUNT : 0;
      debrisMesh.count = dl.length ? DEBRIS_COUNT : 0;
      if (fl.length) for (let a = 0; a < ARROW_COUNT; a++) respawnArrow(a);
      if (dl.length) for (let a = 0; a < DEBRIS_COUNT; a++) respawnDebris(a);
    },
    update(dt, t = 0) {
      if (!field) return;
      if (mesh.visible && flowList && flowList.length) {
        for (let a = 0; a < ARROW_COUNT; a++) {
          const st = sampleAt(PA[a * 3], PA[a * 3 + 1]);
          PA[a * 3 + 2] += dt;
          const speed = st ? Math.hypot(st.vx, st.vz) : 0;
          if (!st || speed < 0.05 || PA[a * 3 + 2] > ARROW_LIFE) {
            respawnArrow(a);
            continue;
          }
          const drift = 5.5;
          PA[a * 3] += st.vx * dt * drift;
          PA[a * 3 + 1] += st.vz * dt * drift;
          q.setFromAxisAngle(up, Math.atan2(st.vx, st.vz) + Math.PI);
          // Fade scale gently at spawn and expiry
          const lifeT = PA[a * 3 + 2] / ARROW_LIFE;
          const fade = Math.min(1, lifeT * 5, (1 - lifeT) * 5);
          const sz = (1.1 + Math.min(2.2, speed) * 0.75) * fade;
          m.compose(p.set(PA[a * 3], st.wse + 0.14, PA[a * 3 + 1]), q, s.set(sz, 1, sz * (1 + Math.min(1, speed * 0.35))));
          mesh.setMatrixAt(a, m);
          mesh.setColorAt(a, speedColor(speed, col));
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }

      if (debrisMesh.visible && deepList && deepList.length) {
        for (let a = 0; a < DEBRIS_COUNT; a++) {
          const st = sampleAt(PD[a * 4], PD[a * 4 + 1]);
          PD[a * 4 + 2] += dt;
          const speed = st ? Math.hypot(st.vx, st.vz) : 0;
          if (!st || st.depth < 0.25 || speed < 0.08 || PD[a * 4 + 2] > DEBRIS_LIFE) {
            respawnDebris(a);
            continue;
          }
          PD[a * 4] += st.vx * dt * 2.2;
          PD[a * 4 + 1] += st.vz * dt * 2.2;
          const phase = PD[a * 4 + 3];
          const yaw = Math.atan2(st.vx, st.vz) + Math.sin(t * 0.9 + phase) * 0.25;
          const bob = Math.sin(t * 2.6 + phase) * 0.04;
          q.setFromAxisAngle(up, yaw);
          const sz = 0.65 + (phase % 0.85);
          m.compose(p.set(PD[a * 4], st.wse + bob, PD[a * 4 + 1]), q, s.set(sz, sz, sz));
          debrisMesh.setMatrixAt(a, m);
        }
        debrisMesh.instanceMatrix.needsUpdate = true;
      }
    }
  };
}
