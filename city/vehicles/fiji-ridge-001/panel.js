/*
  Fiji Ridge 001: the car's own buttons, shown while you drive it (bottom left, above the map
  controls). Keys do the same on a keyboard:
    V  driver's seat view        L  LED mode (Auto, Trail MAX, Full + Rock)
    H  air suspension lift       M  motor sound
*/
const CSS = `
#ridge-panel { position: fixed; z-index: 60; left: max(12px, env(safe-area-inset-left)); bottom: max(96px, calc(env(safe-area-inset-bottom) + 96px)); display: flex; flex-wrap: wrap; gap: 6px; max-width: calc(100vw - 24px); }
#ridge-panel button { font: 600 12.5px/1.2 system-ui, sans-serif; min-height: 38px; padding: 8px 12px; border-radius: 10px; cursor: pointer; color: #e0f2fe; background: rgba(15, 23, 42, .82); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(125, 224, 238, .28); }
#ridge-panel button[aria-pressed="true"] { background: rgba(14, 116, 144, .9); border-color: #67e8f9; color: #fff; }
#ridge-panel button:focus-visible { outline: 2px solid #7dd3fc; outline-offset: 2px; }
#ridge-panel kbd { font: inherit; opacity: .65; margin-left: 4px; }
@media (hover: none) { #ridge-panel kbd { display: none; } }
`;

export function mountPanel(ridge, view) {
  if (!document.getElementById('ridge-panel-css')) {
    const s = document.createElement('style'); s.id = 'ridge-panel-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  const box = document.createElement('div');
  box.id = 'ridge-panel'; box.setAttribute('role', 'toolbar'); box.setAttribute('aria-label', 'Fiji Ridge 001');
  box.innerHTML = `
    <button type="button" data-act="view" aria-pressed="false">Driver view<kbd>V</kbd></button>
    <button type="button" data-act="lights" aria-pressed="false">LEDs: Auto<kbd>L</kbd></button>
    <button type="button" data-act="lift" aria-pressed="false">Ride: Trail<kbd>H</kbd></button>
    <button type="button" data-act="sound" aria-pressed="false">Sound off<kbd>M</kbd></button>`;
  document.body.appendChild(box);
  const btn = act => box.querySelector(`[data-act="${act}"]`);
  const label = (b, text, pressed) => { b.firstChild.textContent = text; b.setAttribute('aria-pressed', String(pressed)); };

  const acts = {
    view() { const on = view.toggle(); label(btn('view'), on ? 'Map view' : 'Driver view', on); },
    lights() { const t = ridge.cycleLights(); label(btn('lights'), t, t !== 'LEDs: Auto'); },
    lift() { const up = ridge.toggleLift(); label(btn('lift'), up ? 'Ride: Crawl +14cm' : 'Ride: Trail', up); },
    sound() { const on = ridge.toggleSound(); label(btn('sound'), on ? 'Sound on' : 'Sound off', on); },
  };
  const KEYS = { v: 'view', l: 'lights', h: 'lift', m: 'sound' };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { acts[b.dataset.act](); b.blur(); } });
  const onKey = e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    const act = KEYS[e.key.toLowerCase()]; if (act) acts[act]();
  };
  addEventListener('keydown', onKey);

  return { dispose() { removeEventListener('keydown', onKey); box.remove(); } };
}
