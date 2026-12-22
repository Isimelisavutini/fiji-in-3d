import { getWeather, setWeather, onWeatherChange } from './graphics/weather.js';
import { DEFAULT_TIME_MINUTES, TIME_PRESETS, formatTime, getTimeOfDay, onTimeOfDayChange, presetForTime, setTimeOfDay } from './graphics/time-of-day.js';
/*
  The top-left panel and the credit line (styles in styles/global.css).
  The panel folds down to its title bar on any screen (remembered on this device); on a phone it also
  folds after you pick a place. On a phone the credit line keeps the map and height credits showing
  while the other links sit behind "⋯", and its height is shared as --credit-h so cards above it never cover it.
*/
const NARROW = matchMedia('(max-width: 600px)');
const KEY = 'vc-hud-folded';
const hud = document.getElementById('hud');
const toggle = document.getElementById('hud-toggle');

function read() { try { return localStorage.getItem(KEY); } catch { return null; } }
function save(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* storage may be off */ } }

export function setFolded(folded) {
  hud.classList.toggle('folded', folded);
  toggle.setAttribute('aria-expanded', String(!folded));
  toggle.setAttribute('aria-label', folded ? 'Show controls' : 'Hide controls');
}

setFolded(read() === '1');
toggle.addEventListener('click', () => { const f = !hud.classList.contains('folded'); setFolded(f); save(f); });

const timeValue = document.getElementById('time-value');
const timeSlider = document.getElementById('time-slider');
const timeReset = document.getElementById('time-reset');
const timeButtons = [...document.querySelectorAll('[data-time-preset]')];
function renderTime(minutes) {
  const preset = presetForTime(minutes);
  timeValue.value = preset ? `${preset.label} · ${formatTime(minutes)}` : `Custom · ${formatTime(minutes)}`;
  timeValue.textContent = timeValue.value;
  timeSlider.value = String(minutes);
  for (const button of timeButtons) {
    const active = preset?.id === button.dataset.timePreset;
    button.setAttribute('aria-pressed', String(!!active));
  }
}
renderTime(getTimeOfDay());
onTimeOfDayChange(renderTime);
timeSlider.addEventListener('input', () => setTimeOfDay(timeSlider.value));
for (const button of timeButtons) {
  button.addEventListener('click', () => {
    const preset = TIME_PRESETS.find(item => item.id === button.dataset.timePreset);
    if (preset) setTimeOfDay(preset.minutes);
  });
}
timeReset.addEventListener('click', () => setTimeOfDay(DEFAULT_TIME_MINUTES));

// Picking a place on a phone folds the panel so the view opens up.
document.getElementById('goto').addEventListener('change', e => { if (NARROW.matches && e.target.value) setFolded(true); });

const credit = document.getElementById('credit');
const creditToggle = document.getElementById('credit-toggle');
creditToggle.addEventListener('click', () => {
  const open = !credit.classList.contains('open');
  credit.classList.toggle('open', open);
  creditToggle.setAttribute('aria-expanded', String(open));
});

// Share the credit line's height so the guest card (account/account.css) sits above it, open or closed.
const setCreditH = () => document.documentElement.style.setProperty('--credit-h', credit.offsetHeight + 'px');
if ('ResizeObserver' in window) new ResizeObserver(setCreditH).observe(credit);
setCreditH();

/* weather: Dry, Wet roads, Rain (graphics/weather.js) */
const weatherValue = document.getElementById('weather-value');
const weatherButtons = [...document.querySelectorAll('[data-weather]')];
function renderWeather(w) {
  if (weatherValue) { weatherValue.value = w.label; weatherValue.textContent = w.label; }
  for (const b of weatherButtons) b.setAttribute('aria-pressed', String(b.dataset.weather === w.id));
}
renderWeather(getWeather());
onWeatherChange(renderWeather);
for (const b of weatherButtons) b.addEventListener('click', () => setWeather(b.dataset.weather));
