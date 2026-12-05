/*
  Player accounts: sign up and sign in with Google (Supabase Auth), or play as a guest.
  Runs beside the game (its own <script> in index.html), so the city loads the same with or without it.

    config.js        the Supabase project and key
    client.js        the one Supabase client
    return-state.js  reading the address bar after Google sends the player back
    start-screen.js  start, signing in, cancelled and error cards
    player-chip.js   the name chip (signed in) or sign-up card (guest), top right
    create-player.js screen 4: name, walking (person) or driving (car), start town
    looks.js         the people and cars to pick from
    players.js       reading and saving the player's own row
    towns.js         the start towns, and flying there through Go to…
    errors.js        what each problem says
*/
import { getClient } from './client.js';
import { GUEST_FLAG } from './config.js';
import { returnState, cleanUrl } from './return-state.js';
import { problemFor, PROBLEMS } from './errors.js';
import { showStart, showSigningIn, showCancelled, showProblem, hideCard, onCardAction } from './start-screen.js';
import { showMember, showGuest, hideChip } from './player-chip.js';
import { askForPlayer } from './create-player.js';
import { loadPlayer, savePlayer } from './players.js';
import { loadTowns, goToTown } from './towns.js';

const sb = getClient();
const back = returnState(location.href);
if (back) history.replaceState(null, '', cleanUrl(location.href));

async function signInWithGoogle() {
  if (!sb) { showProblem(PROBLEMS.server); return; }
  if (navigator.onLine === false) { showProblem(PROBLEMS.offline); return; }
  hideChip();
  showSigningIn();
  // a full-page redirect, not a pop-up, so phones and pop-up blockers are fine
  const { error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } },
  });
  if (error) { console.warn('Google sign-in did not start', error); showProblem(problemFor(error)); }
}

function playAsGuest() {
  localStorage.setItem(GUEST_FLAG, '1');
  hideCard();
  showGuest({ onGoogle: signInWithGoogle });
}

function nameOf(user) {
  const m = user.user_metadata || {};
  return (m.full_name || m.name || (user.email || 'Player').split('@')[0]).slice(0, 24);
}

let current = null;        // the signed-in user's id, so a repeated SIGNED_IN event doesn't ask twice
async function signedIn(user) {
  if (current === user.id) return;
  current = user.id;
  localStorage.removeItem(GUEST_FLAG);
  hideCard();
  let player;
  try { player = await loadPlayer(sb, user.id); }
  catch (e) { console.warn('player not loaded', e); current = null; showProblem(problemFor(e)); return; }
  if (!player) {
    // first time: screen 4
    const towns = await loadTowns();
    const row = await askForPlayer({ email: user.email || '', first: true, towns, start: { player_name: nameOf(user) }, onNotYou: signOut });
    if (!row) return;
    try { player = await savePlayer(sb, { id: user.id, ...row }); }
    catch (e) { console.warn('player not saved', e); current = null; showProblem(problemFor(e)); return; }
    goToTown(player.start_town);
  }
  showPlayer(user, player);
}

function showPlayer(user, player) {
  showMember(player, {
    onSignOut: signOut,
    onChange: async () => {
      hideChip();
      const towns = await loadTowns();
      const row = await askForPlayer({ email: user.email || '', first: false, towns, start: player, onNotYou: signOut });
      if (row) {
        try { player = await savePlayer(sb, { id: user.id, ...row }); }
        catch (e) { console.warn('player not saved', e); }
      }
      showPlayer(user, player);
    },
  });
}

async function signOut() {
  current = null;
  await sb.auth.signOut();
  hideChip();
  showStart();
}

onCardAction(act => act === 'google' ? signInWithGoogle() : playAsGuest());

async function start() {
  if (!sb) { if (back) showProblem(PROBLEMS.server); else playAsGuest(); return; }
  if (back === 'cancelled') { showCancelled(); return; }
  if (back === 'error') { showProblem(PROBLEMS.server); return; }
  if (back === 'signing-in') showSigningIn();
  const { data, error } = await sb.auth.getSession();       // also finishes the swap of ?code= for a session
  if (error) { console.warn('session check failed', error); showProblem(problemFor(error)); return; }
  if (data.session) { signedIn(data.session.user); return; }
  if (back === 'signing-in') { showProblem(PROBLEMS.server); return; }
  if (localStorage.getItem(GUEST_FLAG)) { showGuest({ onGoogle: signInWithGoogle }); return; }
  showStart();
}

sb && sb.auth.onAuthStateChange((event, session) => {
  // run outside the callback: Supabase calls made inside it can stall
  if (event === 'SIGNED_IN' && session) setTimeout(() => signedIn(session.user), 0);
});

start();
