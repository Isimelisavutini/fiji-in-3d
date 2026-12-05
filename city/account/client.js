/* The one Supabase client for the page. vendor/supabase.js (loaded before this module) puts it on window.supabase. */
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

let client = null;
export function getClient() {
  if (client) return client;
  if (!window.supabase || !window.supabase.createClient) return null;   // the script failed to load: the game runs as a guest
  client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
  });
  return client;
}
