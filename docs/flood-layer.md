# Flood Layer (Real Fiji Data & Detailed 3D Hydrology)

Code in [`city/world/flood/`](../city/world/flood/), datasets in [`city/map/data/global/flood/`](../city/map/data/global/flood/), live telemetry proxy in [`api/fiji-rivers.js`](../api/fiji-rivers.js), and reproducible data pipeline in [`tools/fetch-fiji-flood-data.py`](../tools/fetch-fiji-flood-data.py).

## Authoritative Data Sources (Zero Made-Up Formulas)

1. **Fiji Meteorological & Hydrological Services (FMS)** — `https://www.met.gov.fj/hydrological-services/rivel-level/`
   - **25 Viti Levu river-monitoring stations** (Nadi Bridge, Nadi Back Road, Votualevu, Nawaka, Mulomulo, Yavuna, FSC Ba, Toge, Balevuto, Navala, Natawa, Waimanu, Navolau, Nayavu, Nairukuruku, Nabukaluka, Sigatoka Town Bridge, Keiyasi, Rakiraki Town, Vatukacevaceva, Narara, Nasivi, Naseyani, Tuva, Emuri) with official Alert and Warning levels (m) and live telemetry via `/api/fiji-rivers` (falling back to the verified `fms-stations.json` snapshot when running without serverless functions).
2. **Copernicus Emergency Management Service GloFAS v4 & Open-Meteo**
   - Live river discharge (`m³/s`) and 24-hour rainfall (`mm`) fetched directly in the browser for **Live Conditions** mode.
3. **Copernicus Sentinel-1 SAR (10 m) — Tropical Cyclone Cody (Jan 2022, Ba)**
   - Pre-processed 10 m radar-detected flood extent from Pacific Data Hub / Livelihoods & Landscapes Project (`fiji-flood-masks`, ODC-ODbL) stored in `sar-tc-cody-2022-ba.json`.
4. **UNITAR / UNOSAT RADARSAT-2 SAR — Tropical Cyclone Winston (21 Feb 2016, Rewa / Nausori / Waimanu)**
   - Pre-processed post-flood minus pre-flood permanent water polygons (`TC20160219FJI`, CC BY-NC 3.0) stored in `sar-tc-winston-2016-rewa.json` (`14.6 km²` observed floodwater).
5. **Verified Historical Fiji Flood Records (`events.json`)**
   - **Feb 2017 (TD09F, FMS Special Weather Bulletin #27)**: Nadi Bridge `5.33 m`, Votualevu `7.36 m`, Toge `6.00 m`, Rakiraki `3.02 m`, Emuri `4.79 m`, high tide `2.23 m`, Nadi Airport 24 h rain `275.3 mm`.
   - **Mar 2024 (FMS Bulletins)**: Nadi Back Road `9.00 m`, Nadi Bridge `3.70 m`, Waimanu `5.80 m`, FSC Ba `3.26 m`.
   - **Jan 2009 (SOPAC Technical Report 426 / Holland 2009; Yeo 2015)**: Nadi Town peak `6.2 m a.m.s.l.`, Ba Rarawai Mill `7.87 m a.m.s.l.`.
   - **Mar 2012 (JICA Nadi River Flood Control Master Plan 1-in-50yr design event)**: Nadi River peak discharge `1,800 m³/s`, Nadi Town depth `1–2 m` across CBD and `3–5 m` in lowest zones.

## Detailed Hydrology & 3D Rendering

- **Sloped Water Surface (HAND + Multi-Gauge IDW)** on a **15 m grid (`256 × 256` = 3.84 km × 3.84 km)** with a **128 × 128 subdivided 3D water mesh**. Instead of a flat horizontal plane, the water surface follows each river valley's slope from upstream gauges down to the real coastal tide (`tideM`) at sea, and respects ridges via hydraulically connected flood-fill.
- **Custom Depth & Velocity GLSL Water Shader**:
  - **Realistic water**: Beer-Lambert tropical silt color ramp (translucent shallow street flow → muddy ochre-olive → deep dark channel), flow-advected ripples, animated shoreline foam, and whitewater froth in fast torrents.
  - **Hazard depth map**: JICA / ARR depth color bands (`<0.3 m`, `0.3–1 m`, `1–2 m`, `2–3.5 m`, `>3.5 m`) with `0.5 m` depth contour lines.
- **3D FMS River Gauges**: telemetry pylons with Alert/Warning staff bands, pulsing status beacons, and floating cards at all 25 Viti Levu stations.
- **Velocity Streamlines & Drifting Debris**: 1,350 sloped chevron arrows coloured by speed hazard (`<0.5 m/s` cyan → `>2.5 m/s` red) plus 360 bobbing timber debris logs in deep moving water.
- **Interactive Click-to-Inspect Depth Probe & Town Impact Metrics**: click anywhere on flooded ground to read exact depth, ground/water MSL elevations, flow speed, Australian Rainfall & Runoff (ARR) `H1`–`H6` hazard class, data source, and nearest FMS gauge; HUD displays flooded `km²`, max depth, exposed building counts, and submerged road `km`.

## Refreshing the Real Datasets

```bash
python3 tools/fetch-fiji-flood-data.py
npm test
```
