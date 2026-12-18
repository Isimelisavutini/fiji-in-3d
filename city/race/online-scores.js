/*
  Shared high scores (supabase/migrations/20261218_race_scores.sql), in the game's own Supabase project.
    postTime(trackKey, car, ms)  signed-in players only; the database fills in their player name itself
    onlineTop(trackKey)          the top 10 for a route, each player's best once: [{ name, car, ms, created_at, mine }]
  Guests (not signed in) keep their times on the device only. Nothing here sends where anyone is.
*/
import { getClient } from '../account/client.js';

export async function signedIn() {
  const sb = getClient();
  if (!sb) return false;
  try { const { data } = await sb.auth.getSession(); return !!(data && data.session); } catch { return false; }
}

export async function postTime(trackKey, car, ms) {
  const sb = getClient();
  if (!sb || !(await signedIn())) return { ok: false, reason: 'guest' };
  const { error } = await sb.from('race_scores').insert({ track: trackKey, car, ms: Math.round(ms) });
  return error ? { ok: false, reason: error.message } : { ok: true };
}

export async function onlineTop(trackKey) {
  const sb = getClient();
  if (!sb) return null;
  const { data, error } = await sb.rpc('top_race_scores', { p_track: trackKey });
  return error ? null : data || [];
}
