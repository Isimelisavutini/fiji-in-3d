/*
  Screen 7, top right while playing. Signed in: a chip with the player's look, name and how they get around,
  and a menu (change person or car, sign out). Guest: a small card inviting sign-up.
*/
import { GOOGLE_MARK } from './google-mark.js';
import { findPerson, findCar } from './looks.js';

const box = document.createElement('div');
box.id = 'acct-chip';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* player: { player_name, mode, person, car } */
export function showMember(player, { onChange, onSignOut }) {
  const name = player.player_name || 'Player';
  const walking = player.mode !== 'drive';
  const colour = walking ? findPerson(player.person).colour : findCar(player.car).colour;
  const sub = walking ? 'Walking · ' + findPerson(player.person).label : 'Driving · ' + findCar(player.car).label;
  box.innerHTML = `
    <button type="button" class="acct-chip-btn" aria-expanded="false" aria-controls="acct-menu">
      <span class="acct-avatar" aria-hidden="true" style="background:${colour};color:${colour === '#f8fafc' || colour === '#e5e7eb' ? '#0f172a' : '#fff'}">${esc((name.trim()[0] || '?').toUpperCase())}</span>
      <span class="acct-chip-text"><span class="acct-chip-name">${esc(name)}</span><span class="acct-chip-sub">${esc(sub)}</span></span>
    </button>
    <div id="acct-menu" class="acct-menu" hidden>
      <button type="button" data-act="change">Change person or car</button>
      <button type="button" data-act="signout">Sign out</button>
    </div>`;
  const btn = box.querySelector('.acct-chip-btn'), menu = box.querySelector('.acct-menu');
  const close = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.addEventListener('click', () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); });
  menu.querySelector('[data-act="change"]').addEventListener('click', () => { close(); onChange(); });
  menu.querySelector('[data-act="signout"]').addEventListener('click', () => { close(); onSignOut(); });
  mount();
}

export function showGuest({ onGoogle }) {
  box.innerHTML = `
    <div class="acct-guest-card">
      <strong>Playing as guest</strong>
      <p>Your spot is only kept on this device. Sign up to keep it everywhere.</p>
      <button type="button" class="acct-google">${GOOGLE_MARK}Continue with Google</button>
    </div>`;
  box.querySelector('button').addEventListener('click', onGoogle);
  mount();
}

export function hideChip() { box.remove(); }
function mount() { if (!box.isConnected) document.body.appendChild(box); }
