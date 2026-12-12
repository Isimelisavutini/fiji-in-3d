/*
  Interactive Viti Levu Main-Road Bridges Explorer.
  Loads city/map/data/global/main-road-bridges.json, island.json, and areas.json,
  renders an interactive pan/zoom Viti Levu corridor map, and provides instant filtering
  and copyable GitHub checklist items for contributors.
*/
const $ = id => document.getElementById(id);

const canvas = $('island-map');
const ctx = canvas.getContext('2d');
const tooltip = $('map-tooltip');
const listEl = $('bridge-list');
const countEl = $('result-count');
const clearBtn = $('clear-filters');
const drawer = $('detail-drawer');

const state = {
  data: null,
  island: null,
  towns: [],
  filtered: [],
  selectedId: null,
  hoveredId: null,
  zoom: 1,
  panX: 0,
  panY: 0,
  dragging: false,
  dragStart: null,
};

function colorFor(bridge) {
  if (bridge.status === 'planned') return '#b88212';
  if (bridge.status === 'modelled') return '#1e7e4f';
  if (bridge.scope === 'town') return '#16538d';
  if (bridge.corridor === 'Queens Road') return '#0d7a8c';
  if (bridge.corridor === "King's Highway") return '#c85d19';
  return '#5e6d3b';
}

function getBounds() {
  if (state.island && state.island.bounds) return state.island.bounds;
  return [-140000, -100000, 30000, 20000];
}

function worldToScreen(x, z) {
  const [x0, z0, x1, z1] = getBounds();
  const pad = 42;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const baseScale = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (z1 - z0));
  const scale = baseScale * state.zoom;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  return [
    w / 2 + (x - cx) * scale + state.panX,
    h / 2 + (z - cz) * scale + state.panY,
  ];
}

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}

function draw() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);

  // Subtle latitude/longitude-style cartographic frame tint
  ctx.fillStyle = '#d8ecf2';
  ctx.fillRect(0, 0, w, h);

  // Viti Levu island silhouette
  if (state.island && state.island.land) {
    ctx.fillStyle = '#e9e4d3';
    ctx.strokeStyle = '#b5ad96';
    ctx.lineWidth = 1.4;
    for (const ring of state.island.land) {
      if (ring.length < 6) continue;
      ctx.beginPath();
      for (let i = 0; i < ring.length; i += 2) {
        const [sx, sy] = worldToScreen(ring[i], ring[i + 1]);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Town labels
  ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const town of state.towns) {
    const [sx, sy] = worldToScreen(town.x, town.z);
    ctx.fillStyle = 'rgba(16, 38, 58, 0.72)';
    ctx.fillText(town.name, sx, sy - 10);
  }

  // Filtered bridge markers
  for (const b of state.filtered) {
    const [sx, sy] = worldToScreen(b.x, b.z);
    const isSelected = b.id === state.selectedId;
    const isHovered = b.id === state.hoveredId;
    const r = isSelected ? 7.5 : isHovered ? 6 : b.scope === 'town' ? 5 : 4.2;

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(sx, sy, r + 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(13, 122, 140, 0.24)';
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fillStyle = colorFor(b);
    ctx.fill();
    ctx.lineWidth = isSelected ? 2.2 : 1.2;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }
}

function hitTest(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const mx = clientX - rect.left;
  const my = clientY - rect.top;
  let best = null;
  let bestD = 12;
  for (const b of state.filtered) {
    const [sx, sy] = worldToScreen(b.x, b.z);
    const d = Math.hypot(sx - mx, sy - my);
    if (d < bestD) { bestD = d; best = b; }
  }
  return best;
}

function applyFilters() {
  if (!state.data) return;
  const q = $('search-input').value.trim().toLowerCase();
  const corridor = $('filter-corridor').value;
  const division = $('filter-division').value;
  const status = $('filter-status').value;

  const hasFilters = q !== '' || corridor !== 'all' || division !== 'all' || status !== 'all';
  clearBtn.hidden = !hasFilters;

  state.filtered = state.data.bridges.filter(b => {
    if (corridor === 'town' && b.scope !== 'town') return false;
    if (corridor === 'other' && (b.scope !== 'highway' || ['Queens Road', "King's Highway", 'Princes Road'].includes(b.corridor))) return false;
    if (!['all', 'town', 'other'].includes(corridor) && b.corridor !== corridor) return false;
    if (division !== 'all' && b.division !== division) return false;
    if (status !== 'all' && b.status !== status) return false;
    if (q) {
      const hay = `${b.name} ${b.corridor} ${b.placeName} ${b.waterway} ${b.division} ${b.osmWayId || ''} ${b.id}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  countEl.textContent = `Showing ${state.filtered.length} of ${state.data.bridges.length} main-road bridges`;
  renderList();
  draw();
}

function renderList() {
  listEl.innerHTML = '';
  const frag = document.createDocumentFragment();
  for (const b of state.filtered) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bridge-item' + (b.id === state.selectedId ? ' selected' : '');
    btn.dataset.id = b.id;
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(b.id === state.selectedId));
    btn.innerHTML = `
      <div class="item-top">
        <span class="item-name">${escapeHtml(b.name)}</span>
        <span class="badge badge-${b.status}">${b.status}</span>
      </div>
      <div class="item-meta">
        <span>${escapeHtml(b.placeName)} · ${capitalize(b.division)}</span>
        <span>${b.osmWayId ? `Way ${b.osmWayId}` : b.id}</span>
      </div>
    `;
    btn.addEventListener('click', () => selectBridge(b.id, { center: true }));
    li.appendChild(btn);
    frag.appendChild(li);
  }
  listEl.appendChild(frag);
}

function selectBridge(id, { center = false } = {}) {
  state.selectedId = id;
  const b = state.data.bridges.find(x => x.id === id);
  if (!b) { drawer.hidden = true; draw(); return; }

  if (center) {
    state.zoom = Math.max(state.zoom, 2.2);
    const [x0, z0, x1, z1] = getBounds();
    const pad = 42;
    const baseScale = Math.min((canvas.clientWidth - pad * 2) / (x1 - x0), (canvas.clientHeight - pad * 2) / (z1 - z0));
    const scale = baseScale * state.zoom;
    state.panX = -((b.x - (x0 + x1) / 2) * scale);
    state.panY = -((b.z - (z0 + z1) / 2) * scale);
  }

  $('detail-badge').className = `badge badge-${b.status}`;
  $('detail-badge').textContent = `${b.status} · ${b.routeType}`;
  $('detail-name').textContent = b.name;
  $('detail-meta').innerHTML = `
    <dt>Corridor</dt><dd>${escapeHtml(b.corridor)}</dd>
    <dt>Location</dt><dd>${capitalize(b.division)} Division · ${escapeHtml(b.placeName)}</dd>
    <dt>Waterway</dt><dd>${escapeHtml(b.waterway)}</dd>
    <dt>Coordinates</dt><dd><code>${b.lat}, ${b.lon}</code> (world <code>${b.x}, ${b.z} m</code>)</dd>
    <dt>Repo Path</dt><dd><code>${escapeHtml(b.folder)}</code></dd>
  `;

  const osmLink = $('detail-osm');
  if (b.osmUrl) {
    osmLink.href = b.osmUrl;
    osmLink.hidden = false;
  } else {
    osmLink.hidden = true;
  }

  $('detail-copy').onclick = async () => {
    const check = b.status === 'modelled' ? 'x' : ' ';
    const ref = b.osmWayId ? `([Way ${b.osmWayId}](${b.osmUrl}))` : `([${b.lat}, ${b.lon}](${b.osmUrl}))`;
    const md = `- [${check}] **${b.name}** — ${capitalize(b.division)} · ${b.placeName} · \`${b.folder}\` ${ref}`;
    try {
      await navigator.clipboard.writeText(md);
      $('detail-copy').textContent = 'Copied!';
      setTimeout(() => { $('detail-copy').textContent = 'Copy Checklist Item'; }, 1400);
    } catch {
      $('detail-copy').textContent = 'Copy failed';
    }
  };

  drawer.hidden = false;
  renderList();
  draw();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function capitalize(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : '';
}

// Wire controls
for (const id of ['search-input', 'filter-corridor', 'filter-division', 'filter-status']) {
  $(id).addEventListener('input', applyFilters);
  $(id).addEventListener('change', applyFilters);
}

clearBtn.addEventListener('click', () => {
  $('search-input').value = '';
  $('filter-corridor').value = 'all';
  $('filter-division').value = 'all';
  $('filter-status').value = 'all';
  applyFilters();
});

$('detail-close').addEventListener('click', () => {
  state.selectedId = null;
  drawer.hidden = true;
  renderList();
  draw();
});

$('zoom-in').addEventListener('click', () => { state.zoom = Math.min(8, state.zoom * 1.4); draw(); });
$('zoom-out').addEventListener('click', () => { state.zoom = Math.max(0.9, state.zoom / 1.4); draw(); });
$('zoom-reset').addEventListener('click', () => { state.zoom = 1; state.panX = 0; state.panY = 0; draw(); });

canvas.addEventListener('pointerdown', e => {
  state.dragging = true;
  state.dragStart = { x: e.clientX, y: e.clientY, panX: state.panX, panY: state.panY, moved: false };
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', e => {
  if (state.dragging && state.dragStart) {
    const dx = e.clientX - state.dragStart.x;
    const dy = e.clientY - state.dragStart.y;
    if (Math.hypot(dx, dy) > 4) state.dragStart.moved = true;
    state.panX = state.dragStart.panX + dx;
    state.panY = state.dragStart.panY + dy;
    tooltip.hidden = true;
    draw();
    return;
  }
  const hit = hitTest(e.clientX, e.clientY);
  const nextId = hit ? hit.id : null;
  if (nextId !== state.hoveredId) {
    state.hoveredId = nextId;
    draw();
  }
  if (hit) {
    const rect = canvas.getBoundingClientRect();
    tooltip.textContent = `${hit.name} (${hit.status})`;
    tooltip.style.left = `${e.clientX - rect.left}px`;
    tooltip.style.top = `${e.clientY - rect.top}px`;
    tooltip.hidden = false;
  } else {
    tooltip.hidden = true;
  }
});

canvas.addEventListener('pointerup', e => {
  if (state.dragStart && !state.dragStart.moved) {
    const hit = hitTest(e.clientX, e.clientY);
    if (hit) selectBridge(hit.id);
  }
  state.dragging = false;
  state.dragStart = null;
});

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
  state.zoom = Math.max(0.9, Math.min(8, state.zoom * factor));
  draw();
}, { passive: false });

window.addEventListener('resize', resizeCanvas);

// Bootstrap data
async function init() {
  const [bridgesRes, islandRes, areasRes] = await Promise.all([
    fetch('../map/data/global/main-road-bridges.json'),
    fetch('../map/data/global/island.json'),
    fetch('../map/data/areas.json'),
  ]);
  state.data = await bridgesRes.json();
  state.island = await islandRes.json();
  const areas = await areasRes.json();
  state.towns = [
    { name: 'Suva', x: 0, z: 0 },
    ...areas.filter(a => a.kind === 'town' && a.centre).map(a => ({ name: a.name, x: a.centre.x, z: a.centre.z })),
  ];

  $('kpi-total').textContent = state.data.summary.total;
  $('kpi-town').textContent = state.data.summary.townBridges;
  $('kpi-highway').textContent = state.data.summary.highwayCrossings;
  $('kpi-planned').textContent = state.data.summary.byStatus.planned;

  resizeCanvas();
  applyFilters();
}

init().catch(err => {
  countEl.textContent = 'Could not load main-road bridge inventory.';
  console.error(err);
});
