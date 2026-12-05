/*
  Screen 5 and the live location itself. The browser's own location, only while the game is open.
  We keep the last spot only (rounded to about 10 m, saved every few minutes and when the page closes), never a route.
*/
import { fixToSpot, atRoadSpeed, roundForSaving } from './geo.js';

const SAVE_EVERY = 3 * 60 * 1000;

/* screen 5: resolves true (turn it on) or false (not now) */
export function askLiveLocation(startTownName) {
  return new Promise(resolve => {
    const card = document.createElement('div');
    card.id = 'acct-create';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'acct-loc-title');
    card.innerHTML = `
      <form>
        <svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>
        <h2 id="acct-loc-title" style="margin:0;font-size:22px">Play where you really are</h2>
        <p class="acct-hint" style="font-size:13.5px;line-height:1.5">Turn on live location and your person or car appears at your real spot on the map, and moves as you move anywhere on Viti Levu.</p>
        <ul class="acct-hint" style="padding-left:18px;margin:0;line-height:1.5"><li>Only used while the game is open.</li><li>We save your last spot, not your route.</li><li>Nobody else can see where you are.</li><li>Turn it off any time from your player menu.</li></ul>
        <div class="acct-note" role="note">Driving? Only play as a passenger.</div>
        <button type="button" class="acct-primary" data-act="on">Turn on live location</button>
        <button type="button" class="acct-guest" data-act="off">Not now, start me in ${startTownName}</button>
      </form>`;
    card.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      card.remove(); resolve(b.dataset.act === 'on');
    });
    document.body.appendChild(card);
    card.querySelector('[data-act="on"]').focus();
  });
}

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
