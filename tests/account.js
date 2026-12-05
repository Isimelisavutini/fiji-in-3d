/*
  Checks for the player accounts (city/account/). Run:  node tests/account.js
  Only the parts that need no browser: reading the address bar after Google sends the player back.
*/
import { returnState, cleanUrl } from '../city/account/return-state.js';

let failed = 0, passed = 0;
const ok = (name, cond, detail = '') => { if (cond) { passed++; console.log('  pass  ' + name); } else { failed++; console.log('  FAIL  ' + name + (detail ? '\n        ' + detail : '')); } };
const BASE = 'https://virtual-city-kappa.vercel.app/city/';

console.log('\nAccounts: coming back from Google');
ok('an ordinary visit is not a sign-in', returnState(BASE) === null);
ok('?code= means signing in', returnState(BASE + '?code=abc123') === 'signing-in');
ok('pressing Cancel on Google is "cancelled"', returnState(BASE + '?error=access_denied&error_description=The+user+denied') === 'cancelled');
ok('an error in the #hash is read too', returnState(BASE + '#error=access_denied') === 'cancelled');
ok('any other error is "error"', returnState(BASE + '?error=server_error') === 'error');
ok('a broken address is ignored', returnState('not a url') === null);
ok('cleanUrl drops the sign-in bits and keeps the rest', cleanUrl(BASE + '?place=suva&code=abc&state=x#frag') === '/city/?place=suva', cleanUrl(BASE + '?place=suva&code=abc&state=x#frag'));

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
