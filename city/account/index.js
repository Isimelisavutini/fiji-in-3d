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
    location-choice.js  Allow / Don't allow exact location: asked first after sign-in, once
    live-location.js following the device's real location while the game is open
    geo.js           GPS to game metres, Viti Levu only
    avatar.js        the player's person or car in the 3D city, with a blue ring
    tips.js          screen 6: three welcome tips for a new player
    delete-account.js  Delete my account (confirm, then the database removes everything)
    ../race/         racing-style driving for the player's car, and seeing the other players' cars
    errors.js        what each problem says
*/
import { getClient } from './client.js';
import { GUEST_FLAG } from './config.js';
import { returnState, cleanUrl } from './return-state.js';
import { problemFor, PROBLEMS } from './errors.js';
import { showStart, showSigningIn, showCancelled, showProblem, hideCard, onCardAction } from './start-screen.js';
import { showMember, showGuest, hideChip } from './player-chip.js';
import { askForPlayer } from './create-player.js';
import { loadPlayer, savePlayer, updatePlayer } from './players.js';
import { followDevice, toast } from './live-location.js';
import { askLocationChoice, needsLocationChoice, locationChoiceFields } from './location-choice.js';
import { createAvatar } from './avatar.js';
import { showTips } from './tips.js';
import { confirmDelete, deleteAccount } from './delete-account.js';
import { loadTowns, goToTown } from './towns.js';
import { createDrive } from '../race/index.js';
import { joinWorld } from '../race/multiplayer.js';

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
  // first thing after sign-in: Allow / Don't allow exact location (new players, and anyone never asked)
  let choice = null;
  if (needsLocationChoice(player)) choice = locationChoiceFields(await askLocationChoice());
  if (!player) {
    // first time: Create your player
    const towns = await loadTowns();
    const row = await askForPlayer({ email: user.email || '', first: true, towns, start: { player_name: nameOf(user) }, onNotYou: signOut });
    if (!row) return;
    try { player = await savePlayer(sb, { id: user.id, ...row, ...choice }); }
    catch (e) { console.warn('player not saved', e); current = null; showProblem(problemFor(e)); return; }
    if (!player.live_location) goToTown(player.start_town);
    showPlayer(user, player);
    putInCity(user, player);
    showTips(player.player_name.split(' ')[0], !!player.live_location);
    return;
  }
  if (choice) {
    // an existing player asked for the first time
    Object.assign(player, choice);
    updatePlayer(sb, user.id, choice).catch(e => console.warn('location choice not saved', e));
  }
  showPlayer(user, player);
  putInCity(user, player);
}

/* the person or car in the 3D city, and live location */
let avatar = null, stopFollowing = null, drive = null, world = null;
/* racing: on when the player drives in the game (not walking, not following their real location) */
function syncDrive(player) {
  if (!drive) return;
  drive.enable(!!player && player.mode === 'drive' && !player.live_location);
}
function syncWorld(user, player) {
  if (!user || !player) { if (world) { world.leave(); world = null; } return; }
  const me = { id: user.id, name: player.player_name, car: player.car };
  if (!world) whenCityReady(city => { if (!world && current === user.id) world = joinWorld(sb, me, city); });
  else world.update(me);
}
function whenCityReady(fn) {
  if (window.__city) fn(window.__city);
  else addEventListener('city-ready', () => fn(window.__city), { once: true });
}
function putInCity(user, player) {
  whenCityReady(async city => {
    if (!drive) drive = createDrive(city);
    if (!avatar) avatar = createAvatar(city);
    await avatar.setLook(player);
    setLive(user, player, !!player.live_location);
    syncDrive(player);
    syncWorld(user, player);
  });
}
function setLive(user, player, on) {
  if (stopFollowing) { stopFollowing(); stopFollowing = null; }
  avatar && avatar.setLive(false);
  if (!on) return;
  stopFollowing = followDevice({
    onSpot: (x, z, first) => {
      avatar.setLive(true);
      window.__playerSpot = { x, z };                // trips use this for "My location" (trip/panel.js)
      dispatchEvent(new CustomEvent('player-spot', { detail: { x, z } }));
      if (first) {                                   // fly to the player once, then follow
        const c = window.__city, y = c.ground(x, z);
        avatar.jumpTo(x, z);
        c.controls.target.set(x, y, z);
        c.camera.position.set(x + 30, y + 40, z + 45);
        c.controls.update();
      } else avatar.moveTo(x, z);
    },
    onSave: spot => updatePlayer(sb, user.id, { ...spot, last_seen_at: new Date().toISOString() }).catch(e => console.warn('spot not saved', e)),
    onDenied: why => {
      // the player said Allow but the browser blocked it: keep their choice, turn it off for now, keep playing
      player.live_location = false; avatar && avatar.setLive(false); syncDrive(player);
      updatePlayer(sb, user.id, { live_location: false }).catch(e => console.warn(e));
      goToTown(player.start_town);
      showPlayer(user, player);
      toast(why === 'unsupported' ? "This browser can't share its location, so you'll explore from your start town." : 'Location is blocked. Allow it in your browser\'s site settings to play where you are. (VC-LOC-01)', 9000);
    },
  });
}

function showPlayer(user, player) {
  showMember(player, {
    onSignOut: signOut,
    onDelete: async () => {
      if (!(await confirmDelete())) return;
      try {
        if (stopFollowing) { stopFollowing(false); stopFollowing = null; }      // stop without saving a last spot for an account that is going
        await deleteAccount(sb);
      } catch (e) { console.warn('account not deleted', e); toast("We couldn't delete your account just now. Please try again, or email us from the Privacy page.", 9000); return; }
      current = null;
      avatar && avatar.setLive(false);
      syncDrive(null); syncWorld(null);
      hideChip();
      showStart();
      toast('Your account and everything in it has been deleted.');
    },
    onMode: async mode => {
      player.mode = mode; showPlayer(user, player);
      avatar && await avatar.setLook(player);
      syncDrive(player);
      updatePlayer(sb, user.id, { mode }).catch(e => console.warn('mode not saved', e));
    },
    onLive: on => {
      Object.assign(player, locationChoiceFields(on)); showPlayer(user, player);
      updatePlayer(sb, user.id, locationChoiceFields(on)).catch(e => console.warn(e));
      setLive(user, player, on);
      syncDrive(player);
      if (!on) toast(player.mode === 'drive' ? 'Live location is off. Drive with WASD or the arrow keys.' : 'Live location is off. Drag and use WASD to explore.');
    },
    onChange: async () => {
      hideChip();
      const towns = await loadTowns();
      const row = await askForPlayer({ email: user.email || '', first: false, towns, start: player, onNotYou: signOut });
      if (row) {
        try { player = { ...player, ...(await savePlayer(sb, { id: user.id, ...row })) }; }
        catch (e) { console.warn('player not saved', e); }
        avatar && await avatar.setLook(player);
        syncDrive(player); syncWorld(user, player);
      }
      showPlayer(user, player);
    },
  });
}

async function signOut() {
  current = null;
  if (stopFollowing) { stopFollowing(); stopFollowing = null; }
  avatar && avatar.setLive(false);
  syncDrive(null); syncWorld(null);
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
