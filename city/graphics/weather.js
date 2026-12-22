/*
  Weather for the whole game: Dry, Wet (after rain: dark, shiny roads that mirror the lights) or Rain
  (wet roads, grey sky, closer haze, falling rain). Kept on the device, like the time of day.
  graphics/atmosphere.js and graphics/sky.js draw it; hud.js has the buttons.
*/
export const WEATHER = Object.freeze([
  { id: 'dry', label: 'Dry', wet: 0, rain: 0, overcast: 0 },
  { id: 'wet', label: 'Wet roads', wet: 1, rain: 0, overcast: 0.35 },
  { id: 'rain', label: 'Rain', wet: 1, rain: 1, overcast: 0.8 },
]);
const KEY = 'vc-weather';
const store = (() => { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; } })();
let current = (() => { try { const v = store && store.getItem(KEY); return WEATHER.some(w => w.id === v) ? v : 'dry'; } catch { return 'dry'; } })();
const listeners = new Set();

export const weatherById = id => WEATHER.find(w => w.id === id) || WEATHER[0];
export const getWeather = () => weatherById(current);
export function setWeather(id) {
  if (!WEATHER.some(w => w.id === id) || id === current) return;
  current = id;
  try { store && store.setItem(KEY, id); } catch { /* fine */ }
  for (const fn of listeners) fn(getWeather());
}
export function onWeatherChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
