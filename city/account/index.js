/*
  Player accounts: sign up and sign in with Google (Supabase Auth), or play as a guest.
  Runs beside the game (its own <script> in index.html), so the city loads the same with or without it.

    config.js        the Supabase project and key
    client.js        the one Supabase client
    return-state.js  reading the address bar after Google sends the player back
    start-screen.js  start, signing in, cancelled and error cards
    player-chip.js   the name chip (signed in) or sign-up card (guest), top right
    errors.js        what each problem says
*/
import { getClient } from './client.js';
import { GUEST_FLAG } from './config.js';
import { returnState, cleanUrl } from './return-state.js';
import { problemFor, PROBLEMS } from './errors.js';
import { showStart, showSigningIn, showCancelled, showProblem, hideCard, onCardAction } from './start-screen.js';
import { showMember, showGuest, hideChip } from './player-chip.js';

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
  return m.full_name || m.name || (user.email || 'Player').split('@')[0];
}

function signedIn(user) {
  localStorage.removeItem(GUEST_FLAG);
  hideCard();
  showMember(nameOf(user), {
    onSignOut: async () => { await sb.auth.signOut(); hideChip(); showStart(); },
  });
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
  if (event === 'SIGNED_IN' && session) signedIn(session.user);
});

start();
