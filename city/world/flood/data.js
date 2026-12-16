/*
  Real Fiji flood data loader and live telemetry client (zero made-up rainfall-to-rise constants).

  Authoritative sources combined:
    1. Fiji Meteorological & Hydrological Services (FMS) — 25+ Viti Levu river gauges with
       official Alert & Warning thresholds + live telemetry via /api/fiji-rivers (with verified
       static snapshot city/map/data/global/flood/fms-stations.json as fallback).
    2. Copernicus Emergency Management Service GloFAS v4 — live & historical river discharge
       (m³/s) via Open-Meteo Flood API (CORS-enabled, no key).
    3. Open-Meteo Weather API — live 24-hour precipitation (mm) at camera coordinates (CORS-enabled).
    4. Satellite-observed SAR flood masks (Pacific Data Hub 10 m Sentinel-1 TC Cody Jan 2022 in Ba;
       UNITAR/UNOSAT RADARSAT-2 TC Winston Feb 2016 in Rewa/Nausori/Waimanu).
    5. Verified historical Fiji flood event records (FMS Special Weather Bulletins, JICA Nadi River
       Flood Alleviation Project 2016, SOPAC Report 426, Yeo 2015).
*/
import { toLatLon } from '../../map/projection.js';

const GLOFAS_URL = 'https://flood-api.open-meteo.com/v1/flood';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';

/* Decode a zlib-compressed, MSB-first packed bitmask (from tools/fetch-fiji-flood-data.py) */
export async function decodeSarBitmask(record) {
  const binStr = typeof atob === 'function'
    ? atob(record.data)
    : Buffer.from(record.data, 'base64').toString('binary');
  const compressed = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) compressed[i] = binStr.charCodeAt(i);

  let raw;
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate');
    const writer = ds.writable.getWriter();
    writer.write(compressed);
    writer.close();
    raw = new Uint8Array(await new Response(ds.readable).arrayBuffer());
  } else {
    const { inflateSync } = await import('node:zlib');
    raw = new Uint8Array(inflateSync(compressed));
  }

  const total = record.w * record.h;
  const mask = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    mask[i] = (raw[i >> 3] >> (7 - (i & 7))) & 1;
  }
  return { ...record, mask };
}

/* Sample a decoded SAR flood mask at world coordinate (x, z): returns 1 if radar-observed wet, 0 otherwise */
export function sampleSarMask(sar, x, z) {
  if (!sar || !sar.mask) return 0;
  const [x0, z0, x1, z1] = sar.bounds;
  if (x < x0 || x >= x1 || z < z0 || z >= z1) return 0;
  const c = Math.floor((x - x0) / (x1 - x0) * sar.w);
  const r = Math.floor((z - z0) / (z1 - z0) * sar.h);
  if (c < 0 || c >= sar.w || r < 0 || r >= sar.h) return 0;
  return sar.mask[r * sar.w + c];
}

/* Load static authoritative Fiji flood catalog (stations + verified events) */
export async function loadFloodCatalog(floodDataBase) {
  const [stationsRes, eventsRes] = await Promise.all([
    fetch(new URL('fms-stations.json', floodDataBase)),
    fetch(new URL('events.json', floodDataBase)),
  ]);
  if (!stationsRes.ok) throw new Error('fms-stations.json HTTP ' + stationsRes.status);
  if (!eventsRes.ok) throw new Error('events.json HTTP ' + eventsRes.status);
  const stationDoc = await stationsRes.json();
  const eventDoc = await eventsRes.json();
  return {
    stations: stationDoc.stations || [],
    stationsMeta: stationDoc,
    events: eventDoc.events || [],
    sarCache: new Map(),
    floodDataBase,
  };
}

/* Lazy-load and decode a real SAR satellite flood extent file */
export async function loadSarLayer(catalog, sarFile) {
  if (!sarFile) return null;
  if (catalog.sarCache.has(sarFile)) return catalog.sarCache.get(sarFile);
  const task = (async () => {
    const res = await fetch(new URL(sarFile, catalog.floodDataBase));
    if (!res.ok) throw new Error(sarFile + ' HTTP ' + res.status);
    return decodeSarBitmask(await res.json());
  })();
  catalog.sarCache.set(sarFile, task);
  return task;
}

/* Fetch LIVE Fiji Meteorological Service readings via /api/fiji-rivers (graceful fallback if static host) */
export async function fetchLiveFmsReadings(stations, apiPath = '/api/fiji-rivers') {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(apiPath, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return { live: false, stations };
    const doc = await res.json();
    if (!doc || !Array.isArray(doc.stations) || !doc.stations.length) return { live: false, stations };
    const byId = new Map(doc.stations.map(s => [s.id, s]));
    const merged = stations.map(st => {
      const live = byId.get(st.id);
      if (!live) return st;
      return {
        ...st,
        alertM: live.alertM ?? st.alertM,
        warningM: live.warningM ?? st.warningM,
        latestM: live.latestM ?? st.latestM,
        latestAt: live.latestAt ?? st.latestAt,
        rainMm: live.rainMm ?? st.rainMm,
        status: live.status || st.status,
      };
    });
    return { live: true, fetchedAt: doc.fetchedAt, liveCount: doc.liveCount, stations: merged };
  } catch {
    return { live: false, stations };
  }
}

/* Fetch LIVE Copernicus GloFAS v4 river discharge (m³/s) + Open-Meteo 24 h rain (mm) near (x, z) */
export async function fetchLiveHydroContext(x, z) {
  const { lat, lon } = toLatLon(x, z);
  const out = { lat, lon, dischargeM3s: null, dischargeMeanM3s: null, dischargeMaxM3s: null, rain24hMm: null, rainForecast24hMm: null, fetchedAt: new Date().toISOString() };
  const [floodR, weatherR] = await Promise.allSettled([
    fetch(`${GLOFAS_URL}?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&daily=river_discharge,river_discharge_mean,river_discharge_max&past_days=2&forecast_days=3`).then(r => r.ok ? r.json() : null),
    fetch(`${WEATHER_URL}?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&daily=precipitation_sum&past_days=1&forecast_days=2&timezone=Pacific%2FFiji`).then(r => r.ok ? r.json() : null),
  ]);
  if (floodR.status === 'fulfilled' && floodR.value?.daily) {
    const d = floodR.value.daily;
    const idx = Math.min(2, (d.river_discharge?.length || 1) - 1);
    if (d.river_discharge?.[idx] != null) out.dischargeM3s = d.river_discharge[idx];
    if (d.river_discharge_mean?.[idx] != null) out.dischargeMeanM3s = d.river_discharge_mean[idx];
    if (d.river_discharge_max) {
      const nums = d.river_discharge_max.filter(v => typeof v === 'number');
      if (nums.length) out.dischargeMaxM3s = Math.max(...nums);
    }
  }
  if (weatherR.status === 'fulfilled' && weatherR.value?.daily?.precipitation_sum) {
    const p = weatherR.value.daily.precipitation_sum;
    if (typeof p[0] === 'number') out.rain24hMm = p[0];
    if (typeof p[1] === 'number') out.rainForecast24hMm = p[1];
  }
  return out;
}

/*
  Resolve the active gauge water level (metres above local FMS datum) for every Viti Levu station
  under the selected official mode or historical event, plus any optional user stage offset (metres).
  Returns array of { ...station, stageM, basis, stateLabel }
*/
export function resolveStationStages(event, stations, stageOffsetM = 0) {
  // Compute average live ratio per basin so stale/offline stations in live mode use basin status
  const basinLiveRatio = new Map();
  for (const st of stations) {
    if (st.status === 'live' && st.latestM != null && st.alertM > 0) {
      const ratio = Math.max(0.05, st.latestM / st.alertM);
      const cur = basinLiveRatio.get(st.basin) || { sum: 0, n: 0 };
      cur.sum += ratio; cur.n += 1;
      basinLiveRatio.set(st.basin, cur);
    }
  }

  return stations.map(st => {
    const alertM = st.alertM ?? 2.5;
    const warningM = st.warningM ?? 3.5;
    let stageM = 0;
    let basis = 'normal';

    if (!event || event.kind === 'live') {
      if (st.status === 'live' && st.latestM != null) {
        stageM = Math.max(0, st.latestM);
        basis = 'FMS live';
      } else {
        const b = basinLiveRatio.get(st.basin);
        const ratio = b ? b.sum / b.n : 0.22;
        stageM = Math.max(0, alertM * ratio);
        basis = st.latestM != null ? 'FMS basin est.' : 'normal baseflow';
      }
    } else if (event.kind === 'threshold') {
      stageM = event.thresholdField === 'alertM' ? alertM : warningM;
      basis = event.thresholdField === 'alertM' ? 'FMS Alert' : 'FMS Warning';
    } else {
      const rec = event.stationLevelsM?.[String(st.id)];
      if (typeof rec === 'number') {
        stageM = rec;
        basis = 'Recorded peak';
      } else {
        stageM = warningM * (event.fallbackFactor ?? 1.1);
        basis = 'Basin scaled';
      }
    }

    stageM = Math.max(0, stageM + stageOffsetM);
    const stateLabel = stageM >= warningM ? 'WARNING' : stageM >= alertM ? 'ALERT' : 'NORMAL';
    return { ...st, alertM, warningM, stageM, basis, stateLabel };
  });
}

/* Nearest FMS gauge station to world coordinate (x, z) */
export function nearestStation(stations, x, z) {
  let best = null, bestDist = Infinity;
  for (const st of stations) {
    const d = Math.hypot(st.x - x, st.z - z);
    if (d < bestDist) { bestDist = d; best = st; }
  }
  return best ? { station: best, distM: bestDist } : null;
}
