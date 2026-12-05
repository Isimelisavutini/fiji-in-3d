/* Reading and saving the signed-in player's own row in the players table (row rules allow only their own). */
const COLS = 'id, player_name, mode, person, car, start_town';

export async function loadPlayer(sb, userId) {
  const { data, error } = await sb.from('players').select(COLS).eq('id', userId).maybeSingle();
  if (error) throw error;
  return data;          // null for a brand-new player
}

export async function savePlayer(sb, row) {
  const { data, error } = await sb.from('players').upsert(row, { onConflict: 'id' }).select(COLS).single();
  if (error) throw error;
  return data;
}
