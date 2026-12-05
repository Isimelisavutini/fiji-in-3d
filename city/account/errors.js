/* The words for each thing that can go wrong, with a short code the player can quote. */
export const PROBLEMS = {
  offline: { head: 'No internet connection', body: "We couldn't reach Google. Check your Wi-Fi or data, then try again.", code: 'VC-AUTH-01' },
  popup:   { head: 'Your browser blocked the sign-in page', body: "Allow this site to open Google's page, then try again.", code: 'VC-AUTH-02' },
  server:  { head: "Our sign-in service didn't answer", body: 'This is on our side, not yours. Try again in a minute.', code: 'VC-AUTH-03' },
};
export function problemFor(err) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return PROBLEMS.offline;
  return PROBLEMS.server;
}
