/*
  Following the device's real location. The browser's own location, only while the game is open,
  and only after the player chose Allow (location-choice.js).
  We keep the last spot only (rounded to about 10 m, saved every few minutes and when the page closes), never a route.
*/
import { fixToSpot, atRoadSpeed, roundForSaving } from './geo.js';

const SAVE_EVERY = 3 * 60 * 1000;

/* a small note that slides in at the bottom and goes away by itself */
export function toast(text, ms = 6000) {
  const el = document.createElement('div');
  el.className = 'acct-toast'; el.setAttribute('role', 'status'); el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

/*
  Start following the device. onSpot(x, z, first) for each fix on Viti Levu; onSave({ last_lat, last_lng }) to store.
  Returns stop(save = true): stop(false) stops without saving (used when deleting the account). onDenied() if the browser or player says no.
*/
export function followDevice({ onSpot, onSave, onDenied }) {
  if (!('geolocation' in navigator)) { onDenied('unsupported'); return () => {}; }
  let first = true, warnedOutside = false, warnedSpeed = false, lastFix = null, lastSave = 0;
  const save = () => { if (lastFix) { onSave({ last_lat: roundForSaving(lastFix.lat), last_lng: roundForSaving(lastFix.lon) }); lastSave = Date.now(); } };
  const id = navigator.geolocation.watchPosition(p => {
    const { latitude: lat, longitude: lon, speed } = p.coords;
    const spot = fixToSpot(lat, lon);
    if (!spot) {
      if (!warnedOutside) { toast("You're not on Viti Levu, so you'll play from your start town for now."); warnedOutside = true; }
      return;
    }
    lastFix = { lat, lon };
    onSpot(spot.x, spot.z, first); first = false;
    if (atRoadSpeed(speed) && !warnedSpeed) { toast('Moving at road speed. Only play as a passenger, never while driving.', 9000); warnedSpeed = true; }
    if (Date.now() - lastSave > SAVE_EVERY) save();
  }, err => {
    if (err.code === err.PERMISSION_DENIED) onDenied('denied');
    else if (first) toast("We can't find your location yet. We'll keep trying.");
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
  const onHide = () => { if (document.visibilityState === 'hidden') save(); };
  document.addEventListener('visibilitychange', onHide);
  return (andSave = true) => { navigator.geolocation.clearWatch(id); document.removeEventListener('visibilitychange', onHide); if (andSave) save(); };
}
