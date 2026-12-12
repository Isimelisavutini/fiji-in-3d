/*
  How trip numbers are written on screen (issue #43). Pure, checked by tests/trip-search.js.
*/

/* 850 m · 12.4 km · 215 km */
export function formatDistance(m) {
  if (!Number.isFinite(m) || m < 0) return '';
  if (m < 1000) return Math.max(10, Math.round(m / 10) * 10) + ' m';
  const km = m / 1000;
  return (km < 100 ? km.toFixed(1).replace(/\.0$/, '') : Math.round(km)) + ' km';
}

/* 5 min · 1 h 25 min · 3 h */
export function formatDuration(s) {
  if (!Number.isFinite(s) || s < 0) return '';
  const min = Math.max(1, Math.round(s / 60));
  if (min < 60) return min + ' min';
  const h = Math.floor(min / 60), m = min % 60;
  return h + ' h' + (m ? ' ' + m + ' min' : '');
}

/* the clock time you get there, in the phone's own time: "2:35 pm" */
export function formatArrival(seconds, now = new Date()) {
  if (!Number.isFinite(seconds)) return '';
  const t = new Date(now.getTime() + seconds * 1000);
  let h = t.getHours(); const m = String(t.getMinutes()).padStart(2, '0'), ap = h < 12 ? 'am' : 'pm';
  h = h % 12 || 12;
  return h + ':' + m + ' ' + ap;
}
