/*
  Delete my account: a confirm card, then the database's delete_my_account() removes the player's
  sign-in and their players row together (see the privacy notice). Resolves true if deleted.
*/
export function confirmDelete() {
  return new Promise(resolve => {
    const card = document.createElement('div');
    card.id = 'acct-create';
    card.setAttribute('role', 'alertdialog'); card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'acct-del-title'); card.setAttribute('aria-describedby', 'acct-del-body');
    card.innerHTML = `
      <form>
        <h2 id="acct-del-title" style="margin:0;font-size:22px">Delete your account?</h2>
        <p id="acct-del-body" class="acct-hint" style="font-size:13.5px;line-height:1.5">This removes your player, your look, your settings and your last spot straight away. It can't be undone. You can sign up again later with Google, starting fresh.</p>
        <div class="acct-actions">
          <button type="button" class="acct-guest" data-act="keep">Keep my account</button>
          <button type="button" class="acct-danger" data-act="delete">Delete for good</button>
        </div>
      </form>`;
    card.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      card.remove(); resolve(b.dataset.act === 'delete');
    });
    document.body.appendChild(card);
    card.querySelector('[data-act="keep"]').focus();
  });
}

export async function deleteAccount(sb) {
  const { error } = await sb.rpc('delete_my_account');
  if (error) throw error;
  await sb.auth.signOut({ scope: 'local' });
}
