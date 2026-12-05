/*
  Where the player accounts live: the "virtual-city" Supabase project (Sydney region, closest to Fiji).
  The publishable key is meant to be in the page. It can only do what the database's row rules allow:
  each player reads and changes their own row, nothing else.
*/
export const SUPABASE_URL = 'https://lozdbjctjjlqdogbjtlx.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_X2aSMLTaMEPeEDEBciv70w_VngEVYcF';
export const GUEST_FLAG = 'vc-guest';          // localStorage: this device chose "Play as guest"
