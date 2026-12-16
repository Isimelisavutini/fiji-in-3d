/*
  3D Fiji Meteorological & Hydrological Service (FMS) river gauge stations in the world.
  Places a real staff-gauge pylon (marked with Normal / Alert / Warning bands) and a crisp
  floating telemetry badge at each of Viti Levu's 25 official FMS river-monitoring coordinates.
*/
import * as THREE from '../../shared/three.js';
import { terrain } from '../terrain/heights.js';

const COLOR_BY_STATE = {
  NORMAL: '#22c55e',
  ALERT: '#f59e0b',
  WARNING: '#ef4444',
};

function makeBadgeTexture(st) {
  const cv = document.createElement('canvas');
  cv.width = 440; cv.height = 144;
  const ctx = cv.getContext('2d');

  // Rounded dark translucent card with status-colored accent bar
  const col = COLOR_BY_STATE[st.stateLabel] || '#38bdf8';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.beginPath();
  ctx.roundRect(4, 4, cv.width - 8, cv.height - 8, 16);
  ctx.fill();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Left accent pill
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(14, 18, 10, cv.height - 36, 5);
  ctx.fill();

  // Station title
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(`FMS · ${st.name}`, 36, 46);

  // Stage & status
  ctx.fillStyle = col;
  ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
  const stageStr = `${st.stageM.toFixed(2)} m`;
  ctx.fillText(stageStr, 36, 86);
  const wStage = ctx.measureText(stageStr).width;

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(` ${st.stateLabel}  (${st.basis})`, 42 + wStage, 84);

  // Thresholds line
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Alert ${st.alertM.toFixed(1)} m  ·  Warning ${st.warningM.toFixed(1)} m`, 36, 120);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGaugeMarkers(parent) {
  const group = new THREE.Group();
  group.name = 'flood-fms-gauges';
  parent.add(group);

  const postGeo = new THREE.CylinderGeometry(0.35, 0.45, 14, 8);
  const beaconGeo = new THREE.SphereGeometry(1.15, 12, 10);
  const bandGeo = new THREE.BoxGeometry(1.2, 1.0, 0.25);
  const postMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.45, metalness: 0.5 });
  const alertMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
  const warnMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

  const items = [];

  function clear() {
    while (group.children.length) {
      const child = group.children.pop();
      child.traverse(o => {
        if (o.material && o.material.map) o.material.map.dispose();
        if (o.material && o.material !== postMat && o.material !== alertMat && o.material !== warnMat) o.material.dispose();
      });
    }
    items.length = 0;
  }

  return {
    group,
    setStations(resolvedStations) {
      clear();
      if (!resolvedStations || !resolvedStations.length) return;
      for (const st of resolvedStations) {
        const g = new THREE.Group();
        g.name = 'fms-gauge-' + st.id;
        const gy = terrain.ground(st.x, st.z);
        g.position.set(st.x, gy, st.z);

        // Telemetry post
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.y = 7;
        g.add(post);

        // Staff-gauge Alert & Warning visual markers
        const alertBar = new THREE.Mesh(bandGeo, alertMat);
        alertBar.position.set(0, Math.min(11, Math.max(1.5, st.alertM)), 0.45);
        g.add(alertBar);
        const warnBar = new THREE.Mesh(bandGeo, warnMat);
        warnBar.position.set(0, Math.min(12.5, Math.max(2.5, st.warningM)), 0.45);
        g.add(warnBar);

        // Status beacon
        const beaconMat = new THREE.MeshBasicMaterial({ color: COLOR_BY_STATE[st.stateLabel] || '#38bdf8' });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        beacon.position.y = 14.5;
        g.add(beacon);

        // Billboard telemetry card
        const tex = makeBadgeTexture(st);
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
        sprite.position.y = 22;
        sprite.scale.set(38, 12.4, 1);
        sprite.renderOrder = 10;
        g.add(sprite);

        group.add(g);
        items.push({ st, g, beacon, sprite });
      }
    },
    update(t, camera) {
      for (const it of items) {
        const dist = camera.position.distanceTo(it.g.position);
        const visible = dist < 9500;
        it.g.visible = visible;
        if (!visible) continue;
        // Keep ground height fresh if fine DEM tile finished loading
        it.g.position.y = terrain.ground(it.st.x, it.st.z);
        // Scale badge smoothly with camera distance so it stays legible up close and from above
        const sc = Math.max(0.45, Math.min(2.8, dist / 280));
        it.sprite.scale.set(38 * sc, 12.4 * sc, 1);
        it.sprite.position.y = 16 + 10 * sc;
        // Pulse beacon when station is at ALERT or WARNING
        if (it.st.stateLabel === 'WARNING') {
          const pulse = 1 + 0.35 * Math.sin(t * 6.5);
          it.beacon.scale.setScalar(pulse);
        } else if (it.st.stateLabel === 'ALERT') {
          const pulse = 1 + 0.2 * Math.sin(t * 3.5);
          it.beacon.scale.setScalar(pulse);
        } else {
          it.beacon.scale.setScalar(1);
        }
      }
    }
  };
}
