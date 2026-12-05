/*
  Screen 7, top right while playing. Signed in: a chip with the player's name and a menu (sign out for now;
  walk/drive, live location and delete account join it in later steps). Guest: a small card inviting sign-up.
*/
import { GOOGLE_MARK } from './google-mark.js';

const box = document.createElement('div');
box.id = 'acct-chip';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function showMember(name, { onSignOut }) {
  const initial = (name.trim()[0] || '?').toUpperCase();
  box.innerHTML = `
    <button type="button" class="acct-chip-btn" aria-expanded="false" aria-controls="acct-menu">
      <span class="acct-avatar" aria-hidden="true">${esc(initial)}</span>
      <span class="acct-chip-text"><span class="acct-chip-name">${esc(name)}</span><span class="acct-chip-sub">Signed in</span></span>
    </button>
    <div id="acct-menu" class="acct-menu" hidden>
      <button type="button" data-act="signout">Sign out</button>
    </div>`;
  const btn = box.querySelector('.acct-chip-btn'), menu = box.querySelector('.acct-menu');
  btn.addEventListener('click', () => { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', String(!menu.hidden)); });
  menu.querySelector('[data-act="signout"]').addEventListener('click', onSignOut);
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
