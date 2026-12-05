/*
  What the address bar says when the page opens: did the player just come back from Google?
  Pure function, no browser needed, so tests/account.js can check it.
    'signing-in'  Google sent back a code (?code=…): show "Signing you in…" while it is swapped for a session
    'cancelled'   the player closed Google's page or pressed Cancel (?error=access_denied)
    'error'       any other error Google or Supabase sent back
    null          an ordinary visit
*/
export function returnState(href) {
  let url;
  try { url = new URL(href); } catch { return null; }
  const q = url.searchParams;
  const h = new URLSearchParams(url.hash.replace(/^#/, ''));
  const error = q.get('error') || h.get('error');
  if (error) return error === 'access_denied' ? 'cancelled' : 'error';
  if (q.get('code')) return 'signing-in';
  return null;
}

/* the same address without the sign-in bits, so a reload doesn't try again */
export function cleanUrl(href) {
  const url = new URL(href);
  for (const k of ['code', 'error', 'error_code', 'error_description', 'state']) url.searchParams.delete(k);
  url.hash = '';
  return url.pathname + url.search;
}
