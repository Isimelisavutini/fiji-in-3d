/*
  Checks for the player accounts (city/account/). Run:  node tests/account.js
  Only the parts that need no browser: reading the address bar after Google sends the player back.
*/
import { returnState, cleanUrl } from '../city/account/return-state.js';
import { PEOPLE, CARS, checkPlayer, findCar } from '../city/account/looks.js';
import { existsSync } from 'node:fs';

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

console.log('\nAccounts: picking a person or a car');
ok('4 people and 4 cars to pick from', PEOPLE.length === 4 && CARS.length === 4);
ok('every car is one of the game\'s own models', CARS.every(c => existsSync(new URL('../city/' + c.model, import.meta.url))), CARS.map(c => c.model).join(', '));
const good = { player_name: 'Mere', mode: 'drive', person: 'sulu-blue', car: 'suv-white' };
ok('a good player passes', checkPlayer(good) === null);
ok('an empty name is stopped', checkPlayer({ ...good, player_name: '  ' }) !== null);
ok('a 25-letter name is stopped', checkPlayer({ ...good, player_name: 'x'.repeat(25) }) !== null);
ok('only walk or drive', checkPlayer({ ...good, mode: 'fly' }) !== null);
ok('an unknown car is stopped', checkPlayer({ ...good, car: 'brand-x' }) !== null);
ok('an unknown car id falls back to the first car', findCar('nope') === CARS[0]);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
