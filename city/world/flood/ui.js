/*
  Detailed Flooding panel (city/index.html #flood-control) and interactive 3D click-to-inspect probe.
  Connects directly to real Fiji Meteorological Service gauges, Copernicus GloFAS v4 live discharge,
  Sentinel-1 / UNOSAT RADARSAT-2 satellite flood extents, and verified historical Fiji flood records.
*/
import * as THREE from '../../shared/three.js';
import { terrain } from '../terrain/heights.js';

export const FLOOD_TOWNS = {
  nadi:     { id: 'nadi',     label: 'Nadi',     x: -107601, z: -37676, dist: 540 },
  ba:       { id: 'ba',       label: 'Ba',       x: -79439,  z: -65713, dist: 560 },
  nausori:  { id: 'nausori',  label: 'Nausori',  x: 9958,    z: -12514, dist: 620 },
  sigatoka: { id: 'sigatoka', label: 'Sigatoka', x: -98088,  z: -203,   dist: 520 },
  rakiraki: { id: 'rakiraki', label: 'Rakiraki', x: -29821,  z: -84249, dist: 500 },
};
export const NADI = FLOOD_TOWNS.nadi;

const CATEGORY_LABELS = {
  live: 'Live Telemetry (Real-Time)',
  threshold: 'Official FMS Warning Thresholds',
  satellite: 'Satellite Radar Observed (SAR)',
  historical: 'Recorded Historical Floods',
};

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function bindFloodPanel(flood, { flyTo, loadArea, camera, canvas }) {
  const $ = id => document.getElementById(id);
  const on = $('flood-on');
  const eventSel = $('flood-event');
  const out = $('flood-value');
  const tideSlider = $('flood-tide');
  const tideVal = $('flood-tide-val');
  const offsetSlider = $('flood-offset');
  const offsetVal = $('flood-offset-val');
  const curToggle = $('flood-currents');
  const gaugeToggle = $('flood-gauges');
  const rainToggle = $('flood-rain-on');
  const summaryEl = $('flood-summary');
  const statsEl = $('flood-stats');
  const gaugesEl = $('flood-gauge-list');
  const probeEl = $('flood-probe');
  const sourceEl = $('flood-source');
  const legendEl = $('flood-legend');

  if (!on || !eventSel) return;

  // Populate event selector once catalog loads
  flood.ready.then(() => {
    const cat = flood.getCatalog();
    if (!cat?.events?.length) return;
    eventSel.innerHTML = '';
    const groups = new Map();
    for (const ev of cat.events) {
      const k = ev.category || 'historical';
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(ev);
    }
    for (const [k, list] of groups) {
      const og = document.createElement('optgroup');
      og.label = CATEGORY_LABELS[k] || k;
      for (const ev of list) {
        const opt = document.createElement('option');
        opt.value = ev.id;
        opt.textContent = ev.name;
        if (ev.id === flood.state.eventId) opt.selected = true;
        og.appendChild(opt);
      }
      eventSel.appendChild(og);
    }
    render(flood.state);
  });

  function render(s) {
    const ev = s.event;
    out.textContent = on.checked ? (ev ? ev.name.split(' · ')[0] : 'Active') : 'Off';

    if (tideSlider) {
      tideSlider.value = String(s.tideM.toFixed(2));
      if (tideVal) tideVal.textContent = `${s.tideM.toFixed(2)} m MSL`;
    }
    if (offsetSlider) {
      offsetSlider.value = String(s.stageOffsetM.toFixed(1));
      if (offsetVal) {
        const sign = s.stageOffsetM > 0 ? '+' : '';
        offsetVal.textContent = `${sign}${s.stageOffsetM.toFixed(1)} m`;
      }
    }

    for (const b of document.querySelectorAll('[data-flood-style]')) {
      b.setAttribute('aria-pressed', String(b.dataset.floodStyle === s.style));
    }
    if (legendEl) legendEl.hidden = !on.checked || s.style !== 'hazard';

    if (!on.checked) {
      if (summaryEl) summaryEl.textContent = 'Select a real Fiji flood dataset or live telemetry above.';
      if (statsEl) statsEl.innerHTML = '';
      if (gaugesEl) gaugesEl.innerHTML = '';
      if (probeEl) probeEl.innerHTML = '';
      if (sourceEl) sourceEl.innerHTML = '';
      return;
    }

    // Event summary + live GloFAS / SAR badge
    if (summaryEl) {
      const parts = [];
      if (ev?.summary) parts.push(esc(ev.summary));
      if (s.sarActive && s.sarInfo) {
        parts.push(`<span class="flood-badge flood-badge-sar">SAR ACTIVE · ${esc(s.sarInfo.sensor)}</span>`);
      }
      if (ev?.kind === 'live') {
        const fmsTag = s.liveFmsConnected ? 'FMS live API' : 'FMS verified snapshot';
        const glofasTag = s.liveHydro?.dischargeM3s != null
          ? `GloFAS discharge ${s.liveHydro.dischargeM3s.toFixed(1)} m³/s`
          : 'GloFAS loading…';
        const rainTag = s.liveHydro?.rain24hMm != null
          ? `24 h rain ${s.liveHydro.rain24hMm.toFixed(1)} mm`
          : '';
        parts.push(`<span class="flood-badge flood-badge-live">${esc([fmsTag, glofasTag, rainTag].filter(Boolean).join(' · '))}</span>`);
      }
      summaryEl.innerHTML = parts.join('<br>');
    }

    // Detailed impact stats
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="flood-stat"><span>Inundated</span><strong>${s.wetKm2.toFixed(2)} km²</strong></div>
        <div class="flood-stat"><span>Max depth</span><strong>${s.maxDepthM.toFixed(1)} m</strong></div>
        <div class="flood-stat"><span>Buildings</span><strong>${s.affectedBuildings.toLocaleString()}${s.severeBuildings ? ` (${s.severeBuildings} >1m)` : ''}</strong></div>
        <div class="flood-stat"><span>Roads wet</span><strong>${s.floodedRoadKm.toFixed(1)} km</strong></div>
      `;
    }

    // Nearby real FMS gauges
    if (gaugesEl && s.nearbyStations?.length) {
      const rows = s.nearbyStations.slice(0, 4).map(st => {
        const cls = st.stateLabel === 'WARNING' ? 'warn' : st.stateLabel === 'ALERT' ? 'alert' : 'ok';
        return `<button type="button" class="flood-gauge-row" data-gauge-x="${st.x}" data-gauge-z="${st.z}" title="Fly to ${esc(st.name)} gauge">
          <span class="flood-g-name">${esc(st.name)} <small>(${st.distKm.toFixed(1)} km)</small></span>
          <span class="flood-g-val flood-g-${cls}">${st.stageM.toFixed(2)} m · ${st.stateLabel}</span>
        </button>`;
      }).join('');
      gaugesEl.innerHTML = `<div class="flood-subhead">Nearest FMS River Gauges (click to fly)</div>${rows}`;
      for (const btn of gaugesEl.querySelectorAll('.flood-gauge-row')) {
        btn.onclick = () => flyTo({ x: Number(btn.dataset.gaugeX), z: Number(btn.dataset.gaugeZ) }, 240);
      }
    }

    // Click-to-inspect depth probe readout
    if (probeEl) {
      if (s.probe) {
        const p = s.probe;
        const gLine = p.nearestGauge
          ? `Nearest FMS gauge: <strong>${esc(p.nearestGauge.name)}</strong> (${p.nearestGauge.distKm.toFixed(1)} km) · ${p.nearestGauge.stageM.toFixed(2)} m`
          : '';
        probeEl.innerHTML = `
          <div class="flood-probe-card">
            <div class="flood-probe-head">
              <span class="flood-haz-pill" style="background:${p.hazard.color};color:#0f172a">${esc(p.hazard.code)}</span>
              <strong>${p.wet ? `${p.depthM.toFixed(2)} m deep` : 'Dry ground'}</strong>
              <button type="button" id="flood-probe-close" aria-label="Clear depth probe">×</button>
            </div>
            <div class="flood-probe-meta">${esc(p.hazard.label)}</div>
            <div class="flood-probe-grid">
              <span>Ground: ${p.groundM.toFixed(1)} m MSL</span>
              <span>Water: ${p.wseM.toFixed(1)} m MSL</span>
              <span>Current: ${p.speedMs.toFixed(2)} m/s</span>
              <span>${p.observedBySar ? 'Source: Satellite SAR' : 'Source: FMS + HAND'}</span>
            </div>
            ${gLine ? `<div class="flood-probe-gauge">${gLine}</div>` : ''}
          </div>
        `;
        const closeBtn = $('flood-probe-close');
        if (closeBtn) closeBtn.onclick = () => flood.clearProbe();
      } else {
        probeEl.innerHTML = '<div class="flood-probe-hint">Click any flooded street or building on the 3D map to inspect depth, velocity & ARR hazard class.</div>';
      }
    }

    // Explicit data citation
    if (sourceEl && ev) {
      sourceEl.innerHTML = `Data: <a href="${esc(ev.sourceUrl || '#')}" target="_blank" rel="noopener">${esc(ev.source)}</a> · Terrain: Copernicus DEM GLO-30 (15 m HAND grid).`;
    }
  }

  flood.onChange(render);

  on.onchange = () => { flood.setOn(on.checked); };
  eventSel.onchange = () => {
    if (!on.checked) { on.checked = true; flood.setOn(true); }
    flood.setEvent(eventSel.value);
    const cat = flood.getCatalog();
    const ev = cat?.events?.find(e => e.id === eventSel.value);
    // If selecting a regional SAR layer (Ba for TC Cody, Nausori for TC Winston), jump there!
    if (ev?.kind === 'satellite' && ev.defaultTown && FLOOD_TOWNS[ev.defaultTown]) {
      const t = FLOOD_TOWNS[ev.defaultTown];
      flyTo(t, t.dist);
      Promise.resolve(loadArea(t.id)).catch(() => {});
    }
  };

  if (tideSlider) tideSlider.oninput = () => {
    if (!on.checked) { on.checked = true; flood.setOn(true); }
    flood.setTide(Number(tideSlider.value));
  };
  if (offsetSlider) offsetSlider.oninput = () => {
    if (!on.checked) { on.checked = true; flood.setOn(true); }
    flood.setStageOffset(Number(offsetSlider.value));
  };
  if (curToggle) curToggle.onchange = () => flood.setCurrents(curToggle.checked);
  if (gaugeToggle) gaugeToggle.onchange = () => flood.setGauges(gaugeToggle.checked);
  if (rainToggle) rainToggle.onchange = () => flood.setRainEnabled(rainToggle.checked);

  for (const b of document.querySelectorAll('[data-flood-style]')) {
    b.onclick = () => {
      if (!on.checked) { on.checked = true; flood.setOn(true); }
      flood.setStyle(b.dataset.floodStyle);
    };
  }

  // Basin quick-jump buttons (Nadi, Ba, Nausori, Sigatoka, Rakiraki)
  for (const b of document.querySelectorAll('[data-flood-town]')) {
    b.onclick = () => {
      const t = FLOOD_TOWNS[b.dataset.floodTown];
      if (!t) return;
      flyTo(t, t.dist);
      Promise.resolve(loadArea(t.id)).catch(() => {});
      if (!on.checked) { on.checked = true; flood.setOn(true); }
      // If user clicks Ba or Nausori while on default event, offer their real SAR observation if desired; keep user's choice otherwise
    };
  }

  // Interactive click-to-inspect depth probe on the 3D canvas (ignores camera drags)
  if (canvas && camera) {
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let downX = 0, downY = 0;

    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      downX = e.clientX; downY = e.clientY;
    });
    canvas.addEventListener('pointerup', e => {
      if (e.button !== 0 || !flood.state.on) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return; // dragged camera
      const rect = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const floodWater = flood.group.getObjectByName('flood-water');
      const hits = floodWater && floodWater.visible ? raycaster.intersectObject(floodWater, false) : [];
      if (hits.length) {
        const pt = hits[0].point;
        flood.inspectAt(pt.x, pt.z);
        return;
      }
      // Fallback: ray-march gently onto terrain ground plane
      const ro = raycaster.ray.origin, rd = raycaster.ray.direction;
      if (rd.y < -0.02) {
        let tHit = Math.max(0, (5 - ro.y) / rd.y);
        for (let iter = 0; iter < 6; iter++) {
          const px = ro.x + rd.x * tHit, pz = ro.z + rd.z * tHit;
          const gy = terrain.ground(px, pz);
          const py = ro.y + rd.y * tHit;
          tHit += (gy - py) / rd.y;
        }
        if (tHit > 0 && tHit < 6000) {
          flood.inspectAt(ro.x + rd.x * tHit, ro.z + rd.z * tHit);
        }
      }
    });
  }

  render(flood.state);
}
