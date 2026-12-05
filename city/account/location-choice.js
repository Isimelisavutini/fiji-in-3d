/*
  The Allow / Don't allow card: the first thing a player sees after Google sign-in (issue #35).
  New players see it before Create your player; existing players who were never asked see it once.
  The browser's own location prompt only comes after Allow. The answer is kept on the player's account
  (players.location_choice + location_choice_at), apart from live_location (whether it is on right now).
*/

/* never asked: no saved choice (a brand-new player has no row at all) */
export const needsLocationChoice = player => !player || (player.location_choice !== 'allowed' && player.location_choice !== 'declined');

/* the fields to save for a choice; Allow also turns live location on, Don't allow turns it off */
export function locationChoiceFields(allowed, now = new Date()) {
  return { location_choice: allowed ? 'allowed' : 'declined', location_choice_at: now.toISOString(), live_location: !!allowed };
}

/* resolves true (Allow) or false (Don't allow) */
export function askLocationChoice() {
  return new Promise(resolve => {
    const card = document.createElement('div');
    card.id = 'acct-create';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'acct-loc-title'); card.setAttribute('aria-describedby', 'acct-loc-body');
    card.innerHTML = `
      <form>
        <svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>
        <h2 id="acct-loc-title" style="margin:0;font-size:22px">Show your exact location?</h2>
        <p id="acct-loc-body" class="acct-hint" style="font-size:13.5px;line-height:1.5">If you allow it, your person or car appears at your real spot on the map and moves as you move anywhere on Viti Levu. If you don't, you explore from a town you choose.</p>
        <ul class="acct-hint" style="padding-left:18px;margin:0;line-height:1.5"><li>Only used while the game is open.</li><li>We save your last spot, not your route.</li><li>Nobody else can see where you are.</li><li>You can change this any time from your player menu.</li></ul>
        <div class="acct-note" role="note">After you choose Allow, your browser will also ask. Driving? Only play as a passenger.</div>
        <div class="acct-actions">
          <button type="button" class="acct-guest" data-act="no">Don't allow</button>
          <button type="button" class="acct-primary" data-act="yes">Allow</button>
        </div>
      </form>`;
    card.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      card.remove(); resolve(b.dataset.act === 'yes');
    });
    document.body.appendChild(card);
    card.querySelector('[data-act="yes"]').focus();
  });
}
