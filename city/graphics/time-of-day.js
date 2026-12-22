/*
  Shared manual day-part controller for the 3D city. The presets are visual approximations for
  Fiji's daylight, not a date-aware astronomical sun calculator.
*/
export const DEFAULT_TIME_MINUTES = 15 * 60;
export const MIN_TIME_MINUTES = 5 * 60;
export const MAX_TIME_MINUTES = 21 * 60;
export const TIME_STEP_MINUTES = 15;
const STORAGE_KEY = 'vc-time-of-day-minutes';

export const TIME_PRESETS = Object.freeze([
  { id: 'morning', label: 'Morning', minutes: 8 * 60 },
  { id: 'noon', label: 'Noon', minutes: 12 * 60 },
  { id: 'afternoon', label: 'Afternoon', minutes: 15 * 60 },
  { id: 'sunset', label: 'Sunset', minutes: 18 * 60 },
  { id: 'night', label: 'Night', minutes: 20 * 60 }
]);

// warmth/night tint, light multipliers, solar elevation relative to the existing city sun, and
// the sun's horizontal sweep relative to the city's afternoon direction.
const KEYFRAMES = Object.freeze([
  { minutes: 300, warmth: 0.22, night: 0.05, sun: 0.12, hemi: 0.58, exposure: 0.72, elevation: 0.03, yaw: 2.0 },
  { minutes: 420, warmth: 0.44, night: 0.00, sun: 0.62, hemi: 0.82, exposure: 0.91, elevation: 0.43, yaw: 1.28 },
  { minutes: 720, warmth: 0.02, night: 0.00, sun: 1.08, hemi: 1.00, exposure: 1.04, elevation: 0.98, yaw: 0.48 },
  { minutes: 900, warmth: 0.08, night: 0.00, sun: 1.00, hemi: 1.00, exposure: 1.00, elevation: 0.777, yaw: 0.00 },
  { minutes: 1080, warmth: 0.58, night: 0.08, sun: 0.38, hemi: 0.75, exposure: 0.78, elevation: 0.12, yaw: -0.72 },
  { minutes: 1200, warmth: 0.06, night: 0.9, sun: 0.02, hemi: 0.26, exposure: 0.5, elevation: -0.30, yaw: -1.25 },   // darker nights: the city's own lights carry it (atmosphere.js)
  { minutes: 1260, warmth: 0.00, night: 1.00, sun: 0.00, hemi: 0.17, exposure: 0.44, elevation: -0.42, yaw: -1.38 }
]);

export function clampTimeMinutes(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return DEFAULT_TIME_MINUTES;
  const stepped = Math.round(parsed / TIME_STEP_MINUTES) * TIME_STEP_MINUTES;
  return Math.max(MIN_TIME_MINUTES, Math.min(MAX_TIME_MINUTES, stepped));
}

export function formatTime(value) {
  const minutes = clampTimeMinutes(value);
  const hour24 = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const suffix = hour24 < 12 ? 'AM' : 'PM';
  const hour12 = hour24 % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`;
}

export function presetForTime(value) {
  const minutes = clampTimeMinutes(value);
  return TIME_PRESETS.find(preset => preset.minutes === minutes) || null;
}

export function timeOfDayProfile(value) {
  const minutes = clampTimeMinutes(value);
  let left = KEYFRAMES[0], right = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 1; i < KEYFRAMES.length; i++) {
    if (minutes <= KEYFRAMES[i].minutes) { left = KEYFRAMES[i - 1]; right = KEYFRAMES[i]; break; }
  }
  const span = right.minutes - left.minutes;
  const t = span ? (minutes - left.minutes) / span : 0;
  const profile = { minutes };
  for (const key of ['warmth', 'night', 'sun', 'hemi', 'exposure', 'elevation', 'yaw']) {
    profile[key] = left[key] + (right[key] - left[key]) * t;
  }
  return profile;
}

function readSavedTime() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === null ? DEFAULT_TIME_MINUTES : clampTimeMinutes(saved);
  } catch { return DEFAULT_TIME_MINUTES; }
}

let currentMinutes = readSavedTime();
const listeners = new Set();

export function getTimeOfDay() { return currentMinutes; }

export function setTimeOfDay(value) {
  const next = clampTimeMinutes(value);
  if (next === currentMinutes) return next;
  currentMinutes = next;
  try { localStorage.setItem(STORAGE_KEY, String(next)); } catch { /* storage may be unavailable */ }
  for (const listener of listeners) listener(next);
  return next;
}

export function onTimeOfDayChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
