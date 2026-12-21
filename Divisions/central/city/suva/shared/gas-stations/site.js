/*
  Builds Suva's bespoke 3D gas station models (Station 1: TotalEnergies Hibiscus,
  Station 2: Mobil Service Station — Victoria Parade) AND points all 11 verified Suva gas stations
  on the 3D Virtual Map with colour-coded fuel map pins & floating badges.
  Uses zero real Three.js lights so rendering stays fast on phones.
*/
import * as THREE from '../../../../../../city/shared/three.js';
import { terrain } from '../../../../../../city/world/terrain/heights.js';
import { SUVA_GAS_STATIONS, OPERATOR_COLOURS } from './index.js';
import { buildTotalEnergiesHibiscus, STATION_1_SITE } from './totalenergies-hibiscus.js';
import { buildMobilVictoriaParade, STATION_2_SITE } from './mobil-victoria-parade.js';

export const REPLACED_GAS_FOOTPRINTS = new Set([
  ...STATION_1_SITE.replacedFootprints,
  ...STATION_2_SITE.replacedFootprints,
]);

function makeBadgeTexture(station, accent) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const titleFont = '700 32px system-ui, -apple-system, "Segoe UI", sans-serif';
  const subFont = '600 20px system-ui, -apple-system, "Segoe UI", sans-serif';
  const title = station.shortName;
  const sub = `${station.street} · ${station.suburb}`;

  ctx.font = titleFont;
  const tw = ctx.measureText(title).width;
  ctx.font = subFont;
  const sw = ctx.measureText(sub).width;
  const w = Math.ceil(Math.max(tw, sw)) + 124;
  const h = 92;
  c.width = w;
  c.height = h;

  ctx.fillStyle = 'rgba(11, 18, 32, 0.92)';
  ctx.beginPath();
  ctx.roundRect(4, 4, w - 8, h - 8, 20);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.stroke();

  const cx = 48, cy = h / 2;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - 12, cy - 14, 18, 28, 3);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(cx - 8, cy - 10, 10, 9);
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx + 6, cy - 8);
  ctx.lineTo(cx + 12, cy - 4);
  ctx.lineTo(cx + 12, cy + 9);
  ctx.arc(cx + 9, cy + 9, 3, 0, Math.PI, false);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8fafc';
  ctx.font = titleFont;
  ctx.fillText(title, 90, 34);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = subFont;
  ctx.fillText(sub, 90, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { tex, aspect: w / h };
}

export function buildGasStations(scene, map) {
  const models = new THREE.Group();
  models.name = 'suva-gas-station-models';
  const group = new THREE.Group();
  group.name = 'suva-gas-stations';
  const labels = new THREE.Group();
  labels.name = 'suva-gas-station-labels';
  scene.add(models);
  scene.add(group);
  scene.add(labels);

  // Place bespoke 3D architectural models for Station 1 & Station 2 on Victoria Parade
  const station1 = buildTotalEnergiesHibiscus();
  const s1x = STATION_1_SITE.x, s1z = STATION_1_SITE.z;
  const s1hw = STATION_1_SITE.halfW || 15, s1hd = STATION_1_SITE.halfD || 15;
  const hNW = terrain.ground(s1x - s1hw, s1z - s1hd);
  const hNE = terrain.ground(s1x + s1hw, s1z - s1hd);
  const hSW = terrain.ground(s1x - s1hw, s1z + s1hd);
  const hSE = terrain.ground(s1x + s1hw, s1z + s1hd);
  const hC = terrain.ground(s1x, s1z);
  const rz = Math.atan2(((hNE + hSE) - (hNW + hSW)) * 0.5, s1hw * 2);
  const rx = Math.atan2(((hNW + hNE) - (hSW + hSE)) * 0.5, s1hd * 2);
  const planeAvg = (hNW + hNE + hSW + hSE) * 0.25;
  // Lift minimally so neither the center nor any corner dips below terrain
  const maxResidual = Math.max(
    hC - planeAvg,
    hNW - (planeAvg - s1hw * Math.sin(rz) + s1hd * Math.sin(rx)),
    hNE - (planeAvg + s1hw * Math.sin(rz) + s1hd * Math.sin(rx)),
    hSW - (planeAvg - s1hw * Math.sin(rz) - s1hd * Math.sin(rx)),
    hSE - (planeAvg + s1hw * Math.sin(rz) - s1hd * Math.sin(rx)),
    0,
  );
  station1.position.set(s1x, planeAvg + maxResidual + 0.04, s1z);
  station1.rotation.set(rx, 0, rz);
  models.add(station1);

  const station2 = buildMobilVictoriaParade({ scale: STATION_2_SITE.scale });
  station2.position.set(STATION_2_SITE.x, terrain.ground(STATION_2_SITE.x, STATION_2_SITE.z), STATION_2_SITE.z);
  models.add(station2);

  const poleGeo = new THREE.CylinderGeometry(0.18, 0.24, 18, 8);
  const headGeo = new THREE.OctahedronGeometry(1.85, 0);
  const ringGeo = new THREE.RingGeometry(2.6, 3.8, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const coreGeo = new THREE.CircleGeometry(1.1, 20);
  coreGeo.rotateX(-Math.PI / 2);

  const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.35 });
  const headMats = new Map();
  const ringMats = new Map();
  for (const [op, hex] of Object.entries(OPERATOR_COLOURS)) {
    headMats.set(op, new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.2,
    }));
    ringMats.set(op, new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      side: THREE.DoubleSide,
    }));
  }

  const modeledIds = new Set([STATION_1_SITE.id, STATION_2_SITE.id]);
  const placed = [];
  const animated = [];

  for (let i = 0; i < SUVA_GAS_STATIONS.length; i++) {
    const s = SUVA_GAS_STATIONS[i];
    const [bx0, bz0, bx1, bz1] = map.bounds || [-1e9, -1e9, 1e9, 1e9];
    if (s.x < bx0 || s.x > bx1 || s.z < bz0 || s.z > bz1) continue;

    const accent = OPERATOR_COLOURS[s.operator] || '#f59e0b';
    const isModeled = modeledIds.has(s.id);
    const px = s.id === STATION_1_SITE.id ? STATION_1_SITE.x : (s.id === STATION_2_SITE.id ? STATION_2_SITE.x : s.x);
    const pz = s.id === STATION_1_SITE.id ? STATION_1_SITE.z : (s.id === STATION_2_SITE.id ? STATION_2_SITE.z : s.z);
    const gy = terrain.ground(px, pz);

    const pin = new THREE.Group();
    pin.name = s.id;
    pin.position.set(px, gy, pz);
    pin.userData.station = s;

    // Modeled stations sit cleanly above the bespoke canopy without a pole cutting through the pumps
    if (!isModeled) {
      const ring = new THREE.Mesh(ringGeo, ringMats.get(s.operator) || ringMats.get('Mobil'));
      ring.position.y = 0.16;
      ring.renderOrder = 3;
      pin.add(ring);

      const core = new THREE.Mesh(coreGeo, ringMats.get(s.operator) || ringMats.get('Mobil'));
      core.position.y = 0.17;
      core.renderOrder = 3;
      pin.add(core);

      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 9.0;
      pin.add(pole);

      const head = new THREE.Mesh(headGeo, headMats.get(s.operator) || headMats.get('Mobil'));
      head.position.y = 19.8;
      head.scale.set(1, 1.35, 1);
      pin.add(head);
      animated.push({ head, ring, baseY: 19.8, phase: i * 0.65 });
    } else {
      const head = new THREE.Mesh(headGeo, headMats.get(s.operator) || headMats.get('Mobil'));
      head.position.y = 11.2;
      head.scale.set(0.85, 1.15, 0.85);
      pin.add(head);
      animated.push({ head, ring: null, baseY: 11.2, phase: i * 0.65 });
    }

    group.add(pin);

    const badge = makeBadgeTexture(s, accent);
    let sprite = null;
    if (badge) {
      sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: badge.tex, fog: false, depthTest: false }));
      const hh = 6.2;
      sprite.scale.set(hh * badge.aspect, hh, 1);
      sprite.position.set(px, gy + (isModeled ? 16.8 : 26.5), pz);
      sprite.renderOrder = 12;
      sprite.name = s.name;
      sprite.userData.station = s;
      labels.add(sprite);
    }

    placed.push({ ...s, x: px, z: pz, y: gy, modeled: isModeled, pin, sprite });
  }

  const palmCrowns = station1.userData.palmCrowns || [];

  function update(camera, target, t = 0) {
    // Gentle tropical breeze swaying Station 1 coconut palm crowns
    for (const p of palmCrowns) {
      p.mesh.rotation.z = Math.sin(t * p.speed + p.phase) * 0.035;
      p.mesh.rotation.x = Math.cos(t * p.speed * 0.8 + p.phase) * 0.025;
    }
    if (!group.visible) {
      labels.visible = false;
      return;
    }
    labels.visible = true;
    const camDist = camera.position.distanceTo(target);
    for (const a of animated) {
      a.head.position.y = a.baseY + Math.sin(t * 2.2 + a.phase) * 0.45;
      a.head.rotation.y = t * 0.9 + a.phase;
      if (a.ring) {
        const pulse = 1.0 + Math.sin(t * 2.5 + a.phase) * 0.08;
        a.ring.scale.set(pulse, 1, pulse);
      }
    }
    const labelScale = Math.max(0.62, Math.min(2.4, camDist / 260));
    for (const item of placed) {
      if (!item.sprite) continue;
      const d = camera.position.distanceTo(item.sprite.position);
      // Hide pin head + badge when close (< 82 m) to bespoke modeled stations so the architecture shines unobstructed
      const closeModeled = item.modeled && d < 82;
      item.pin.visible = !closeModeled;
      item.sprite.visible = d < 4200 && !closeModeled;
      const aspect = item.sprite.material.map ? item.sprite.material.map.image.width / item.sprite.material.map.image.height : 3;
      const hh = 5.2 * labelScale;
      item.sprite.scale.set(hh * aspect, hh, 1);
    }
  }

  return { models, group, labels, stations: placed, station1, station2, update };
}
