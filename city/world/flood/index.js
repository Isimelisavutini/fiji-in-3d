/*
  Detailed real-data 3D flood layer for Virtual City: Viti Levu.

  Modules:
    data.js      Authoritative Fiji Meteorological Service (25 Viti Levu river gauges, Alert &
                 Warning levels, live /api/fiji-rivers telemetry), Copernicus GloFAS v4 discharge,
                 Open-Meteo live rain, Sentinel-1 (TC Cody) & UNOSAT RADARSAT-2 (TC Winston) SAR
                 flood masks, and verified historical Fiji flood records.
    grid.js      Sloped HAND + multi-gauge IDW hydrology on a fine 15 m grid (256 × 256 = 3.84 km²
                 window), SAR fusion, Manning velocities, and ARR H1–H6 hazard classification.
    gauges.js    3D FMS hydrological gauge pylons & floating live/event telemetry badges.
    currents.js  Velocity-coloured streamline arrows & drifting timber debris on sloped WSE(x, z).
    rain.js      Falling rain around the camera driven by live or recorded event rainfall (mm).
    ui.js        Detailed Flood HUD, event selector, live gauge table, impact counters, and
                 click-to-inspect depth & hazard probe.
*/
import * as THREE from '../../shared/three.js';
import { terrain } from '../terrain/heights.js';
import { loadWater } from '../water/load.js';
import {
  loadFloodCatalog,
  loadSarLayer,
  fetchLiveFmsReadings,
  fetchLiveHydroContext,
  resolveStationStages,
  sampleSarMask,
  nearestStation,
} from './data.js';
import {
  sampleGround,
  seedCells,
  computeFloodGrid,
  currents,
  hazardClass,
  packWaterTexture,
} from './grid.js';
import { createRain } from './rain.js';
import { createCurrents } from './currents.js';
import { createGaugeMarkers } from './gauges.js';

export const CELL = 15;             // 15 m hydrological grid (2.8x finer than v1's 25 m grid)
export const N = 256;               // 256 x 256 cells = 3.84 km x 3.84 km around the camera
export const SIZE = CELL * N;       // 3840 m
const MESH_SEG = 128;               // 128 x 128 subdivided mesh for smooth sloped 3D water surface
const MOVE = 950;                   // recompute when camera moves > 950 m from window centre

export function createFlood(scene, waterBase, floodDataBase, { getAreas = () => [] } = {}) {
  const group = new THREE.Group();
  group.name = 'flood';
  group.visible = false;
  scene.add(group);

  // RGBA water field texture: R=depth/5m, G=vx, B=vz, A=soft wet mask
  const fieldTexData = new Uint8Array(N * N * 4);
  const fieldTex = new THREE.DataTexture(fieldTexData, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  fieldTex.magFilter = THREE.LinearFilter;
  fieldTex.minFilter = THREE.LinearFilter;
  fieldTex.wrapS = THREE.ClampToEdgeWrapping;
  fieldTex.wrapT = THREE.ClampToEdgeWrapping;
  fieldTex.needsUpdate = true;

  const uTime = { value: 0 };
  const uStyle = { value: 0 }; // 0 = realistic muddy tropical floodwater, 1 = JICA/ARR hazard depth map

  const material = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 1.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  material.customProgramCacheKey = () => 'flood-water-v2-detailed';
  material.onBeforeCompile = shader => {
    shader.uniforms.uTime = uTime;
    shader.uniforms.uField = { value: fieldTex };
    shader.uniforms.uStyle = uStyle;

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFloodPos;\nvarying vec2 vFloodUv;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvFloodPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvFloodUv = uv;'
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform sampler2D uField;
        uniform float uStyle;
        varying vec3 vFloodPos;
        varying vec2 vFloodUv;
        float floodHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float floodNoise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(floodHash(i), floodHash(i + vec2(1.0, 0.0)), f.x),
            mix(floodHash(i + vec2(0.0, 1.0)), floodHash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec4 fData = texture2D(uField, vFloodUv);
        float fMask = fData.a;
        if (fMask < 0.08) discard;
        float fDepth = fData.r * 5.0;
        vec2 fVel = (fData.gb - 0.5) * 8.0;
        float fSpeed = length(fVel);

        // Flow-advected multi-octave surface turbulence & silt streaks
        vec2 pW = vFloodPos.xz;
        vec2 adv = pW * 0.085 - fVel * uTime * 0.22;
        float n1 = floodNoise(adv);
        float n2 = floodNoise(adv * 2.3 + vec2(uTime * 0.18, -uTime * 0.14));
        float swirl = n1 * 0.65 + n2 * 0.35;

        // Shoreline froth & wet-edge organic breakup (no blocky cell edges)
        float edgeZone = smoothstep(0.08, 0.55, fMask) * (1.0 - smoothstep(0.55, 0.96, fMask));
        float shallowFoam = smoothstep(0.32, 0.04, fDepth) * smoothstep(0.35, 0.72, swirl);
        float fastFroth = smoothstep(1.35, 3.0, fSpeed) * smoothstep(0.45, 0.80, n2);
        float foam = clamp(edgeZone * 0.55 * swirl + shallowFoam * 0.42 + fastFroth * 0.55, 0.0, 0.85);

        vec3 waterCol;
        float waterAlpha;

        if (uStyle < 0.5) {
          // Realistic tropical river floodwater (Beer-Lambert depth turbidity ramp)
          vec3 cAnkle = vec3(0.49, 0.48, 0.39);   // shallow silty street sheetflow
          vec3 cWaist = vec3(0.35, 0.33, 0.24);   // muddy ochre-olive Nadi/Ba river water
          vec3 cDeep  = vec3(0.15, 0.22, 0.22);   // deep dark river channel
          waterCol = mix(cAnkle, cWaist, smoothstep(0.05, 0.9, fDepth));
          waterCol = mix(waterCol, cDeep, smoothstep(0.9, 3.2, fDepth));
          // Subtle silt swirls & shoreline/whitewater foam
          waterCol *= (0.90 + 0.18 * swirl);
          waterCol = mix(waterCol, vec3(0.84, 0.85, 0.82), foam);
          // Translucent in shallow streets so road lines & curbs remain visible; opaque when deep
          waterAlpha = mix(0.46, 0.94, smoothstep(0.04, 1.6, fDepth)) * smoothstep(0.08, 0.55, fMask);
        } else {
          // Official JICA / ARR Hydrological Depth Hazard Banding + 0.5 m depth contours
          vec3 c1 = vec3(0.22, 0.74, 0.97); // < 0.3 m (H1 cyan)
          vec3 c2 = vec3(0.15, 0.39, 0.92); // 0.3 - 1.0 m (H2/H3 blue)
          vec3 c3 = vec3(0.96, 0.62, 0.04); // 1.0 - 2.0 m (H4 amber)
          vec3 c4 = vec3(0.94, 0.27, 0.27); // 2.0 - 3.5 m (H5 crimson)
          vec3 c5 = vec3(0.58, 0.20, 0.92); // > 3.5 m (H6 purple)
          waterCol = c1;
          waterCol = mix(waterCol, c2, smoothstep(0.25, 0.35, fDepth));
          waterCol = mix(waterCol, c3, smoothstep(0.95, 1.05, fDepth));
          waterCol = mix(waterCol, c4, smoothstep(1.95, 2.05, fDepth));
          waterCol = mix(waterCol, c5, smoothstep(3.45, 3.55, fDepth));
          // Crisp 0.5 m depth contour lines
          float contour = 1.0 - smoothstep(0.02, 0.06, abs(fract(fDepth * 2.0) - 0.5) * 2.0);
          waterCol = mix(waterCol, vec3(1.0), contour * 0.22);
          waterAlpha = 0.82 * smoothstep(0.08, 0.55, fMask);
        }

        diffuseColor.rgb = waterCol;
        diffuseColor.a = waterAlpha;`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec4 fD2 = texture2D(uField, vFloodUv);
          vec2 vel = (fD2.gb - 0.5) * 8.0;
          vec2 p = vFloodPos.xz - vel * uTime * 0.65;
          float amp = 0.045 + min(0.06, length(vel) * 0.022);
          float nx = cos(p.x * 0.45 + uTime * 1.4) * amp + sin((p.x + p.y) * 0.95 + uTime * 2.1) * (amp * 0.55);
          float nz = sin(p.y * 0.52 - uTime * 1.2) * amp + cos((p.x - p.y) * 0.88 + uTime * 1.7) * (amp * 0.55);
          float fade = clamp(1.0 - length(vViewPosition) / 1100.0, 0.0, 1.0);
          normal = normalize(normal + (viewMatrix * vec4(nx * fade, 0.0, nz * fade, 0.0)).xyz);
        }`
      );
  };

  // Subdivided water surface mesh whose vertices deform to the sloped WSE(x, z)
  const sheetGeo = new THREE.PlaneGeometry(SIZE, SIZE, MESH_SEG, MESH_SEG).rotateX(-Math.PI / 2);
  const uvAttr = sheetGeo.attributes.uv;
  for (let k = 0; k < uvAttr.count; k++) uvAttr.setY(k, 1 - uvAttr.getY(k));
  const sheet = new THREE.Mesh(sheetGeo, material);
  sheet.name = 'flood-water';
  sheet.renderOrder = 2;
  group.add(sheet);

  // 3D depth-inspection pin placed when user clicks/taps flooded ground
  const probeGroup = new THREE.Group();
  probeGroup.name = 'flood-probe-pin';
  probeGroup.visible = false;
  const probePole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 1, 8),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' })
  );
  const probeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.45, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  probeGroup.add(probePole, probeRing);
  group.add(probeGroup);

  const rain = createRain(scene);
  const arrows = createCurrents(group);
  const gauges = createGaugeMarkers(group);

  let waterLines = null;
  let catalog = null;
  let liveFetched = false;
  let lastHydroFetchPos = null;

  const ready = Promise.all([
    loadWater(waterBase)
      .then(w => { waterLines = [...w.lines.map(l => l.P), ...w.bodies.map(b => b.P)]; })
      .catch(e => { console.warn('flood: rivers not loaded', e); waterLines = []; }),
    loadFloodCatalog(floodDataBase)
      .then(c => { catalog = c; })
      .catch(e => { console.warn('flood: catalog not loaded', e); catalog = { stations: [], events: [], sarCache: new Map() }; }),
  ]);

  const state = {
    on: false,
    eventId: 'hist-2017-feb',     // default to real recorded FMS Bulletin #27 Nadi flood when opened
    event: null,
    stageOffsetM: 0,              // optional sensitivity offset relative to real gauge/event level (m)
    tideM: 2.23,                  // real tidal / surge level (m above MSL)
    style: 'realistic',           // 'realistic' | 'hazard'
    showCurrents: true,
    showGauges: true,
    showRain: true,
    rainMm: 0,
    centre: null,
    wetKm2: 0,
    maxDepthM: 0,
    meanDepthM: 0,
    affectedBuildings: 0,
    severeBuildings: 0,
    floodedRoadKm: 0,
    sarActive: false,
    sarInfo: null,
    liveFmsConnected: false,
    liveHydro: null,
    resolvedStations: [],
    nearbyStations: [],
    probe: null,
    busy: false,
    dirty: true,
    listeners: [],
  };

  let grid = null;

  function emit() {
    for (const f of state.listeners) f(state);
  }

  function updateMeshHeights(wseField, wetField, hField) {
    const pos = sheetGeo.attributes.position;
    const cols = MESH_SEG + 1;
    const ratio = N / MESH_SEG;
    for (let vj = 0; vj <= MESH_SEG; vj++) {
      const gj = Math.min(N - 1, Math.floor(vj * ratio));
      for (let vi = 0; vi <= MESH_SEG; vi++) {
        const gi = Math.min(N - 1, Math.floor(vi * ratio));
        const k = gj * N + gi;
        // Keep dry vertices just beneath local terrain so there is never floating Z-fighting
        const y = wetField[k] ? wseField[k] : Math.min(wseField[k], hField[k] - 0.15);
        pos.setY(vj * cols + vi, y);
      }
    }
    pos.needsUpdate = true;
    sheetGeo.computeVertexNormals();
  }

  function computeTownImpact(g) {
    let affectedBuildings = 0, severeBuildings = 0, floodedRoadM = 0;
    const areas = getAreas() || [];
    const x1 = g.x0 + SIZE, z1 = g.z0 + SIZE;
    for (const a of areas) {
      const m = a.map;
      if (!m || !m.bounds) continue;
      if (m.bounds[2] < g.x0 || m.bounds[0] > x1 || m.bounds[3] < g.z0 || m.bounds[1] > z1) continue;
      // Buildings
      if (a.buildings?.plan) {
        for (const b of a.buildings.plan) {
          if (b.x < g.x0 || b.x >= x1 || b.z < g.z0 || b.z >= z1) continue;
          const i = Math.floor((b.x - g.x0) / CELL), j = Math.floor((b.z - g.z0) / CELL);
          const k = j * N + i;
          if (g.wet[k]) {
            const d = g.depth[k];
            if (d >= 0.15) affectedBuildings++;
            if (d >= 1.0) severeBuildings++;
          }
        }
      }
      // Roads
      if (a.roads?.network) {
        for (const r of a.roads.network) {
          if (!r.P || r.P.length < 2) continue;
          const mid = r.P[Math.floor(r.P.length / 2)];
          if (mid.x < g.x0 || mid.x >= x1 || mid.z < g.z0 || mid.z >= z1) continue;
          const i = Math.floor((mid.x - g.x0) / CELL), j = Math.floor((mid.z - g.z0) / CELL);
          const k = j * N + i;
          if (g.wet[k] && g.depth[k] >= 0.15) floodedRoadM += r.len || 0;
        }
      }
    }
    return { affectedBuildings, severeBuildings, floodedRoadKm: floodedRoadM / 1000 };
  }

  async function refreshLiveIfNeeded(event, target) {
    if (!event || event.kind !== 'live') return;
    if (!liveFetched && catalog?.stations?.length) {
      liveFetched = true;
      const liveRes = await fetchLiveFmsReadings(catalog.stations);
      catalog.stations = liveRes.stations;
      state.liveFmsConnected = liveRes.live;
    }
    const movedHydro = !lastHydroFetchPos || Math.hypot(target.x - lastHydroFetchPos.x, target.z - lastHydroFetchPos.z) > 4000;
    if (movedHydro) {
      lastHydroFetchPos = { x: target.x, z: target.z };
      try {
        state.liveHydro = await fetchLiveHydroContext(target.x, target.z);
      } catch {
        state.liveHydro = null;
      }
    }
  }

  async function work(target) {
    state.busy = true;
    state.dirty = false;
    const cx = Math.round(target.x / CELL) * CELL;
    const cz = Math.round(target.z / CELL) * CELL;
    const x0 = cx - SIZE / 2;
    const z0 = cz - SIZE / 2;

    try {
      await ready;
      const event = catalog.events.find(e => e.id === state.eventId) || catalog.events[0] || null;
      state.event = event;

      await refreshLiveIfNeeded(event, target);

      const resolved = resolveStationStages(event, catalog.stations, state.stageOffsetM);
      state.resolvedStations = resolved;
      state.nearbyStations = [...resolved]
        .map(s => ({ ...s, distKm: Math.hypot(s.x - cx, s.z - cz) / 1000 }))
        .sort((a, b) => a.distKm - b.distKm)
        .slice(0, 6);

      // Load real satellite SAR mask if event includes one
      let sar = null;
      if (event?.sarFile) {
        try { sar = await loadSarLayer(catalog, event.sarFile); }
        catch (e) { console.warn('flood: SAR layer failed', e); }
      }

      if (terrain.index) await terrain.ensure([x0, z0, x0 + SIZE, z0 + SIZE], 0);
      const h = sampleGround(terrain.heightAt, x0, z0, CELL, N);
      const seeds = seedCells(waterLines, x0, z0, CELL, N);

      const floodRes = computeFloodGrid({
        h,
        seeds,
        x0,
        z0,
        cell: CELL,
        n: N,
        stations: resolved,
        tideM: state.tideM,
        sarSampler: sar ? (x, z) => sampleSarMask(sar, x, z) : null,
        sarBounds: sar ? sar.bounds : null,
      });

      const flow = currents(h, floodRes.wse, floodRes.wet, floodRes.depth, N, CELL);
      packWaterTexture(floodRes.wet, floodRes.depth, flow.vx, flow.vz, floodRes.observed, N, fieldTexData);
      fieldTex.needsUpdate = true;

      sheet.position.set(cx, 0, cz);
      updateMeshHeights(floodRes.wse, floodRes.wet, h);

      grid = { x0, z0, h, ...floodRes, ...flow };
      arrows.setField(grid, N, CELL);
      gauges.setStations(resolved);

      const impact = computeTownImpact(grid);
      const rainMm = event?.kind === 'live'
        ? (state.liveHydro?.rain24hMm ?? 0)
        : (event?.rain24hMm ?? 0);

      Object.assign(state, {
        centre: { x: cx, z: cz },
        wetKm2: floodRes.wetKm2,
        maxDepthM: floodRes.maxDepth,
        meanDepthM: floodRes.meanDepth,
        affectedBuildings: impact.affectedBuildings,
        severeBuildings: impact.severeBuildings,
        floodedRoadKm: impact.floodedRoadKm,
        sarActive: floodRes.sarCoveredCount > 0,
        sarInfo: sar ? { sensor: sar.sensor, source: sar.source, region: sar.region, wetKm2: sar.wetKm2, window: sar.acquisitionWindow } : null,
        rainMm,
      });

      emit();
    } catch (e) {
      console.warn('flood update error:', e);
    }
    state.busy = false;
  }

  function inspectAt(x, z) {
    if (!grid || !state.on) return null;
    const i = Math.floor((x - grid.x0) / CELL);
    const j = Math.floor((z - grid.z0) / CELL);
    if (i < 0 || j < 0 || i >= N || j >= N) return null;
    const k = j * N + i;
    const wet = !!grid.wet[k];
    const groundM = terrain.ground(x, z);
    const depthM = wet ? grid.depth[k] : 0;
    const wseM = wet ? grid.wse[k] : groundM;
    const speedMs = wet ? Math.hypot(grid.vx[k], grid.vz[k]) : 0;
    const hazard = hazardClass(depthM, speedMs);
    const obsSar = !!grid.observed[k];
    const near = nearestStation(state.resolvedStations, x, z);

    // Move 3D inspection pin to clicked location
    probeGroup.visible = true;
    const poleH = Math.max(0.8, depthM + 0.6);
    probePole.scale.set(1, poleH, 1);
    probePole.position.set(x, groundM + poleH / 2, z);
    probeRing.position.set(x, (wet ? wseM : groundM) + 0.16, z);

    state.probe = {
      x, z, wet, groundM, depthM, wseM,
      handM: grid.hand[k],
      speedMs,
      hazard,
      observedBySar: obsSar,
      nearestGauge: near ? { ...near.station, distKm: near.distM / 1000 } : null,
      sourceLabel: obsSar && state.sarInfo
        ? state.sarInfo.sensor
        : (state.event?.source || 'FMS Gauges + Copernicus DEM HAND'),
    };
    emit();
    return state.probe;
  }

  return {
    group,
    state,
    ready,
    getCatalog: () => catalog,
    onChange(f) { state.listeners.push(f); },
    setOn(on) {
      state.on = on;
      group.visible = on;
      state.dirty = true;
      if (!on) { rain.set(0); probeGroup.visible = false; state.probe = null; }
      emit();
    },
    setEvent(eventId) {
      state.eventId = eventId;
      state.stageOffsetM = 0;
      const ev = catalog?.events?.find(e => e.id === eventId);
      if (ev && typeof ev.tideM === 'number') state.tideM = ev.tideM;
      state.dirty = true;
      emit();
    },
    setStageOffset(offsetM) {
      state.stageOffsetM = offsetM;
      state.dirty = true;
      emit();
    },
    setTide(tideM) {
      state.tideM = tideM;
      state.dirty = true;
      emit();
    },
    setStyle(style) {
      state.style = style === 'hazard' ? 'hazard' : 'realistic';
      uStyle.value = state.style === 'hazard' ? 1.0 : 0.0;
      emit();
    },
    setCurrents(on) { state.showCurrents = on; emit(); },
    setGauges(on) { state.showGauges = on; gauges.group.visible = on; emit(); },
    setRainEnabled(on) { state.showRain = on; if (!on) rain.set(0); emit(); },
    clearProbe() { probeGroup.visible = false; state.probe = null; emit(); },
    inspectAt,
    depthAt(x, z) {
      if (!grid || !state.on) return 0;
      const i = Math.floor((x - grid.x0) / CELL), j = Math.floor((z - grid.z0) / CELL);
      if (i < 0 || j < 0 || i >= N || j >= N) return 0;
      return grid.wet[j * N + i] ? grid.depth[j * N + i] : 0;
    },
    update(dt, t, camera, target) {
      uTime.value = t;
      if (!state.on) return;
      rain.set(state.showRain ? state.rainMm : 0);
      rain.update(dt, camera);
      const moved = !state.centre || Math.hypot(target.x - state.centre.x, target.z - state.centre.z) > MOVE;
      if ((state.dirty || moved) && !state.busy) work(target);
      const hasWater = state.wetKm2 > 0.001 || (grid && grid.count > 0);
      sheet.visible = !!hasWater;
      arrows.mesh.visible = state.showCurrents && !!hasWater;
      arrows.debrisMesh.visible = state.showCurrents && state.style === 'realistic' && !!hasWater;
      if (arrows.mesh.visible || arrows.debrisMesh.visible) arrows.update(dt, t);
      gauges.group.visible = state.showGauges;
      if (state.showGauges) gauges.update(t, camera);
    },
  };
}
