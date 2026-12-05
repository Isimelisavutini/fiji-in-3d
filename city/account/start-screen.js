/*
  Screen 1 (start), 3 (signing you in), cancelled and error: one glass card over the game while it loads.
  The game keeps loading behind it either way.
*/
import { GOOGLE_MARK } from './google-mark.js';

const card = document.createElement('div');
card.id = 'acct-card';
card.setAttribute('role', 'dialog');
card.setAttribute('aria-modal', 'false');
card.setAttribute('aria-labelledby', 'acct-title');

export function hideCard() { card.remove(); }

function show(html) {
  card.innerHTML = html;
  if (!card.isConnected) document.body.appendChild(card);
  const first = card.querySelector('button');
  if (first) first.focus({ preventScroll: true });
}

const buttons = (googleLabel) => `
  <button type="button" class="acct-google" data-act="google">${GOOGLE_MARK}${googleLabel}</button>
  <button type="button" class="acct-guest" data-act="guest">Play as guest</button>`;

const fine = `<p class="acct-fine">We only receive your name, email and a Google account ID. We never post to your Google account. <a href="../privacy/">Privacy</a> · <a href="../terms/">Terms</a></p>`;

export function showStart() {
  show(`
    <div class="acct-kicker">VIRTUAL CITY · VITI LEVU</div>
    <h2 id="acct-title">Walk Fiji's towns, street by street</h2>
    <p>Sign up to keep your player and your spot in town on any phone or laptop.</p>
    ${buttons('Continue with Google')}
    ${fine}`);
}

export function showSigningIn() {
  show(`
    <div class="acct-spinner" aria-hidden="true"></div>
    <h2 id="acct-title">Signing you in…</h2>
    <p role="status">Checking your Google account. This usually takes a second or two.</p>`);
  card.classList.add('acct-center');
}

export function showCancelled() {
  card.classList.remove('acct-center');
  show(`
    <div class="acct-note" role="status">Sign-in was cancelled, so no account was made. You can try again whenever you like.</div>
    <h2 id="acct-title">Still keen to explore?</h2>
    ${buttons('Try again with Google')}`);
}

export function showProblem(p) {
  card.classList.remove('acct-center');
  show(`
    <div class="acct-alert" role="alert"><strong>${p.head}</strong><span>${p.body}</span></div>
    ${buttons('Try again')}
    <p class="acct-fine">Your game isn't lost. Code ${p.code}, in case you report it.</p>`);
}

/* one listener for every version of the card */
export function onCardAction(fn) {
  card.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (b) fn(b.dataset.act);
  });
}
