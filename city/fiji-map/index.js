/*
  The Fiji map (issue #123): a small minimap in the corner, and a full map behind the Map button.
  Both are one MapLibre map (vendor/maplibre, BSD-3) with OpenFreeMap tiles (tiles.js), so it only
  loads when first shown. It outlines the built towns, marks where you are and the featured places,
  and a tap inside a built town (or on the highways between them) flies the 3D city there.
  Nothing outside those is built in 3D yet (that is issue #124), so a tap there just says so.
*/
import { builtAreas, builtAreaAt, townsGeoJSON, lngLatToWorld, worldToLngLat } from './geo.js';
import { loadStyle, useBackup, usesPlanet, ATTRIBUTION } from './tiles.js';

const WIDE = matchMedia('(min-width: 900px)');
const KEY = 'vc-minimap';
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const save = v => { try { localStorage.setItem(KEY, v); } catch { /* storage may be off */ } };
const FIJI = { center: [178.6, -17.75], zoom: 6.6 };

export function createFijiMap({ manifest, suvaBounds, getPosition, goTo, featured = [] }) {
  const areas = builtAreas(manifest, suvaBounds);
  const root = document.getElementById('fiji-map');
  const box = root.querySelector('.fiji-map-canvas');
  const note = root.querySelector('.fiji-map-note');
  const openBtn = document.getElementById('map-open');
  const miniBtn = document.getElementById('map-mini');
  const closeBtn = root.querySelector('.fiji-map-close');
  let mode = 'off', map = null, lib = null, you = null, ready = null, backup = false, tileErrors = 0, popup = null, lastFollow = '';

  const say = text => { note.textContent = text; };

  function ensureMap() {
    if (ready) return ready;
    ready = (async () => {
      say('Loading the map of Fiji…');
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = new URL('../vendor/maplibre/maplibre-gl.css', import.meta.url).href;
      document.head.appendChild(css);
      lib = await import('../vendor/maplibre/maplibre-gl.mjs');
      const loaded = await loadStyle();
      backup = loaded.backup;
      const style = loaded.style;
      map = new lib.Map({ container: box, style, ...FIJI, minZoom: 4, maxZoom: 18, attributionControl: false, dragRotate: false, pitchWithRotate: false });
      map.touchZoomRotate.disableRotation();
      map.addControl(new lib.AttributionControl({ compact: true, customAttribution: ATTRIBUTION }), 'bottom-right');
      // the credit starts folded behind its (i) button so it doesn't cover the minimap; the game's credit line names it too
      map.once('load', () => box.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'));
      map.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
      map.on('style.load', addOverlays);
      // tiles blocked after all (some blockers let the first request through): switch to the backup once
      map.on('error', e => {
        if (backup || !e.sourceId || !usesPlanet(style)) return;
        if (++tileErrors >= 3) { backup = true; map.setStyle(useBackup(style)); }
      });
      map.on('click', onClick);
      const el = document.createElement('div'); el.className = 'fiji-map-you'; el.title = 'You are here';
      you = new lib.Marker({ element: el }).setLngLat(worldToLngLat(0, 0)).addTo(map);
      for (const f of featured) {
        const m = document.createElement('button'); m.type = 'button'; m.className = 'fiji-map-star'; m.title = f.name; m.setAttribute('aria-label', 'Fly to ' + f.name);
        m.addEventListener('click', ev => { ev.stopPropagation(); fly(f, f.dist || 120, f.name); });
        new lib.Marker({ element: m }).setLngLat(worldToLngLat(f.x, f.z)).addTo(map);
      }
      setInterval(follow, 700);
      say('');
      return map;
    })().catch(err => { ready = null; say("The map couldn't load. Check your connection and try again."); console.warn('Fiji map', err); throw err; });
    return ready;
  }

  function addOverlays() {
    if (map.getSource('vc-towns')) return;
    map.addSource('vc-towns', { type: 'geojson', data: townsGeoJSON(areas) });
    map.addLayer({ id: 'vc-towns-fill', type: 'fill', source: 'vc-towns', paint: { 'fill-color': '#f59e0b', 'fill-opacity': 0.16 } });
    map.addLayer({ id: 'vc-towns-line', type: 'line', source: 'vc-towns', paint: { 'line-color': '#d97706', 'line-width': 2 } });
    map.addLayer({ id: 'vc-towns-name', type: 'symbol', source: 'vc-towns', minzoom: 7,
      layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-offset': [0, -1.2], 'text-allow-overlap': false },
      paint: { 'text-color': '#7c2d12', 'text-halo-color': '#fff', 'text-halo-width': 1.6 } });
  }

  function position() {
    const spot = window.__playerSpot;             // live location, when the player allowed it (account/index.js)
    return spot || getPosition();
  }
  function follow() {
    if (!map || mode === 'off') return;
    const p = position(), ll = worldToLngLat(p.x, p.z), k = ll.map(v => v.toFixed(5)).join();
    if (k === lastFollow) return;
    lastFollow = k; you.setLngLat(ll);
    if (mode === 'mini') map.jumpTo({ center: ll });
  }

  function fly(p, dist, name) {
    goTo(p, dist);
    say('Flying to ' + name + '…');
    clearTimeout(fly.t); fly.t = setTimeout(() => say(''), 2500);
    if (mode === 'full') setMode(miniWanted() ? 'mini' : 'off');
  }

  function onClick(e) {
    if (mode === 'mini') { setMode('full'); return; }
    const { x, z } = lngLatToWorld(e.lngLat.lng, e.lngLat.lat);
    const a = builtAreaAt(x, z, areas);
    if (popup) popup.remove();
    if (!a) {
      popup = new lib.Popup({ closeButton: false, className: 'fiji-map-pop' }).setLngLat(e.lngLat)
        .setHTML('<b>Not built yet</b><br>Tap inside an outlined town, or on Queens Road or the King\'s Highway.').addTo(map);
      return;
    }
    fly({ x, z, area: a.id === 'suva' ? null : a.id }, a.kind === 'highway' ? 260 : 200, a.name);
  }

  const miniWanted = () => { const v = read(); return v ? v === '1' : WIDE.matches; };

  function setMode(next) {
    mode = next;
    root.dataset.mode = next;
    root.hidden = next === 'off';
    openBtn.setAttribute('aria-expanded', String(next === 'full'));
    miniBtn.setAttribute('aria-pressed', String(next === 'mini'));
    miniBtn.textContent = next === 'mini' ? 'Hide' : miniWanted() ? 'Minimap on' : 'Minimap off';
    if (next === 'off') return;
    ensureMap().then(m => {
      m.resize();
      const interactive = next === 'full';
      for (const h of ['dragPan', 'scrollZoom', 'doubleClickZoom', 'touchZoomRotate', 'keyboard', 'boxZoom']) interactive ? m[h].enable() : m[h].disable();
      if (next === 'full') {
        lastFollow = '';
        const ll = worldToLngLat(position().x, position().z);
        m.jumpTo({ center: ll, zoom: Math.max(m.getZoom(), 9) });
        m.easeTo({ zoom: 8, duration: 600 });
        closeBtn.focus();
      } else { m.jumpTo({ zoom: 12 }); lastFollow = ''; follow(); }
    }).catch(() => {});
  }

  openBtn.addEventListener('click', () => setMode(mode === 'full' ? (miniWanted() ? 'mini' : 'off') : 'full'));
  miniBtn.addEventListener('click', () => {
    if (mode === 'full') { save(miniWanted() ? '0' : '1'); miniBtn.textContent = miniWanted() ? 'Minimap on' : 'Minimap off'; return; }   // a setting for when the map closes
    const on = mode !== 'mini'; save(on ? '1' : '0'); setMode(on ? 'mini' : 'off');
  });
  closeBtn.addEventListener('click', () => { setMode(miniWanted() ? 'mini' : 'off'); openBtn.focus(); });
  root.querySelector('.fiji-map-expand').addEventListener('click', () => setMode('full'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'full') { setMode(miniWanted() ? 'mini' : 'off'); openBtn.focus(); } });
  addEventListener('player-spot', () => { lastFollow = ''; follow(); });

  // the minimap waits until the city has finished its first load, so it never slows the start
  if (miniWanted()) (window.requestIdleCallback || setTimeout)(() => { if (mode === 'off') setMode('mini'); }, { timeout: 3000 });
  return { open: () => setMode('full'), close: () => setMode('off'), get mode() { return mode; }, get map() { return map; } };
}
