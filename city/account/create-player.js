/*
  Screen 4: Create your player (first sign-in), and the same card to change it later.
  Name, walking (pick a person) or driving (pick a car), start town, and the 13+ agreement on first sign-up.
*/
import { PEOPLE, CARS, personSvg, carSvg, checkPlayer } from './looks.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* towns: [{ id, name }], Suva first. Resolves with the chosen row, or null if the player closes an edit. */
export function askForPlayer({ email, start, towns, first, onNotYou }) {
  return new Promise(resolve => {
    const st = { mode: start.mode || 'walk', person: start.person || PEOPLE[0].id, car: start.car || CARS[0].id };
    const card = document.createElement('div');
    card.id = 'acct-create';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'acct-create-title');
    card.innerHTML = `
      <form novalidate>
        <div class="acct-create-head"><h2 id="acct-create-title">${first ? 'Create your player' : 'Change your player'}</h2>
          ${first ? `<span>Signed in as ${esc(email)} · <button type="button" class="acct-link" data-act="notyou">Not you?</button></span>` : ''}</div>
        <label class="acct-field">Player name<input name="name" maxlength="24" autocomplete="nickname" value="${esc(start.player_name || '')}"></label>
        <fieldset class="acct-modes"><legend>How are you getting around?</legend>
          <button type="button" data-mode="walk" aria-pressed="false"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="13" cy="4" r="2"/><path d="M9 21l2-6 3 3v3M7 12l3-4 4 1 2 4M11 15l-1-5"/></svg>Walking · pick a person</button>
          <button type="button" data-mode="drive" aria-pressed="false"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 16v-4l2-5h14l2 5v4H3z"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>Driving · pick a car</button>
        </fieldset>
        <div class="acct-looks" role="group" aria-label="Your look"></div>
        <p class="acct-hint">You can switch between walking and driving any time in the game.</p>
        <label class="acct-field">Start in<select name="town">${towns.map(t => `<option value="${esc(t.id)}"${t.id === (start.start_town || 'suva') ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
        ${first ? `<label class="acct-agree"><input type="checkbox" name="agree"> I'm 13 or older and agree to the <a href="../terms/" target="_blank" rel="noopener">Terms</a> and <a href="../privacy/" target="_blank" rel="noopener">Privacy notice</a>.</label>` : ''}
        <p class="acct-error" role="alert"></p>
        <div class="acct-actions">
          ${first ? '' : '<button type="button" class="acct-guest" data-act="cancel">Cancel</button>'}
          <button type="submit" class="acct-primary">${first ? 'Start playing' : 'Save'}</button>
        </div>
      </form>`;
    const form = card.querySelector('form'), looks = card.querySelector('.acct-looks'), err = card.querySelector('.acct-error');

    function draw() {
      card.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === st.mode)));
      const list = st.mode === 'walk' ? PEOPLE : CARS, chosen = st.mode === 'walk' ? st.person : st.car;
      looks.innerHTML = list.map(x => `<button type="button" data-look="${x.id}" aria-pressed="${x.id === chosen}">${st.mode === 'walk' ? personSvg(x) : carSvg(x)}<span>${esc(x.label)}</span></button>`).join('');
    }
    card.addEventListener('click', e => {
      const m = e.target.closest('[data-mode]'); if (m) { st.mode = m.dataset.mode; draw(); return; }
      const l = e.target.closest('[data-look]'); if (l) { st[st.mode === 'walk' ? 'person' : 'car'] = l.dataset.look; draw(); return; }
      const a = e.target.closest('[data-act]');
      if (a && a.dataset.act === 'cancel') { card.remove(); resolve(null); }
      if (a && a.dataset.act === 'notyou') { card.remove(); onNotYou(); resolve(null); }
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const row = { player_name: form.name.value.trim(), mode: st.mode, person: st.person, car: st.car, start_town: form.town.value };
      const problem = checkPlayer(row) || (first && !form.agree.checked ? 'Please confirm you are 13 or older and agree to the Terms.' : null);
      if (problem) { err.textContent = problem; return; }
      card.remove();
      resolve(row);
    });
    draw();
    document.body.appendChild(card);
    form.name.focus();
  });
}
