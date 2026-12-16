/*
  The Flooding panel in the HUD (index.html #flood-control): switch the flood on, set the day's
  rain, show or hide the currents, and jump to Nadi. Reads back the water level and how much
  ground is under water in the square round the camera.
*/
export const NADI = { x: -107640, z: -37300 };     // Nadi town centre, by the market and the bus station

const PRESETS = { light: 0, heavy: 100, warning: 250, major: 400 };

export function bindFloodPanel(flood, { flyTo, loadArea }) {
  const $ = id => document.getElementById(id);
  const on = $('flood-on'), slider = $('flood-rain'), out = $('flood-value'), info = $('flood-info'), cur = $('flood-currents');
  if (!on || !slider) return;

  const describe = () => {
    const mm = +slider.value;
    out.textContent = on.checked ? mm + ' mm of rain' : 'Off';
    for (const b of document.querySelectorAll('[data-flood-preset]')) b.setAttribute('aria-pressed', String(PRESETS[b.dataset.floodPreset] === mm));
  };
  const showInfo = s => {
    if (!on.checked) { info.textContent = ''; return; }
    if (!s.rainMm) { info.textContent = 'Move the slider to bring the rain.'; return; }
    info.textContent = 'Water about ' + (s.level - s.base).toFixed(1) + ' m above the normal river level (' + s.level.toFixed(1) +
      ' m above sea) · ' + s.wetKm2.toFixed(1) + ' km² under water in the 6 km round you';
  };
  flood.onChange(showInfo);

  on.onchange = () => { flood.setOn(on.checked); describe(); showInfo(flood.state); };
  slider.oninput = () => { if (!on.checked) { on.checked = true; flood.setOn(true); } flood.setRain(+slider.value); describe(); };
  if (cur) cur.onchange = () => flood.setCurrents(cur.checked);
  for (const b of document.querySelectorAll('[data-flood-preset]')) b.onclick = () => {
    slider.value = PRESETS[b.dataset.floodPreset]; slider.oninput();
  };
  const nadi = $('flood-nadi');
  if (nadi) nadi.onclick = () => {
    flyTo(NADI, 520);
    Promise.resolve(loadArea('nadi')).catch(() => {});
    if (!on.checked) { on.checked = true; flood.setOn(true); }
    if (+slider.value === 0) { slider.value = PRESETS.warning; slider.oninput(); }
    describe();
  };
  describe();
}
