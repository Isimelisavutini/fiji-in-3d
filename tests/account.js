/*
  Checks for the player accounts (city/account/). Run:  node tests/account.js
  Only the parts that need no browser: reading the address bar after Google sends the player back.
*/
import { returnState, cleanUrl } from '../city/account/return-state.js';
import { PEOPLE, CARS, checkPlayer, findCar } from '../city/account/looks.js';
import { existsSync } from 'node:fs';
import { inVitiLevu, fixToSpot, atRoadSpeed, roundForSaving } from '../city/account/geo.js';
import { createAvatar } from '../city/account/avatar.js';
import { tipsFor } from '../city/account/tips.js';
import { needsLocationChoice, locationChoiceFields } from '../city/account/location-choice.js';
import { readFileSync } from 'node:fs';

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
ok('4 people and 5 cars to pick from', PEOPLE.length === 4 && CARS.length === 5);
ok('every car is one of the game\'s own models', CARS.every(c => existsSync(new URL('../city/' + c.model, import.meta.url))), CARS.map(c => c.model).join(', '));
ok('Fiji Ridge 001 is selectable for signed-in players', checkPlayer({ player_name: 'Mere', mode: 'drive', person: 'sulu-blue', car: 'fiji-ridge-001' }) === null);
const good = { player_name: 'Mere', mode: 'drive', person: 'sulu-blue', car: 'suv-white' };
ok('a good player passes', checkPlayer(good) === null);
ok('an empty name is stopped', checkPlayer({ ...good, player_name: '  ' }) !== null);
ok('a 25-letter name is stopped', checkPlayer({ ...good, player_name: 'x'.repeat(25) }) !== null);
ok('only walk or drive', checkPlayer({ ...good, mode: 'fly' }) !== null);
ok('an unknown car is stopped', checkPlayer({ ...good, car: 'brand-x' }) !== null);
ok('an unknown car id falls back to the first car', findCar('nope') === CARS[0]);

console.log('\nAccounts: live location');
ok('Suva is on Viti Levu', inVitiLevu(-18.14, 178.44));
ok('Nadi is on Viti Levu', inVitiLevu(-17.80, 177.42));
ok('Labasa (Vanua Levu) is not', !inVitiLevu(-16.43, 179.37));
ok('Auckland is not', fixToSpot(-36.85, 174.76) === null);
const albert = fixToSpot(-18.140, 178.435);
ok('the map origin near Albert Park is 0,0', albert && Math.abs(albert.x) < 1e-6 && Math.abs(albert.z) < 1e-6);
const north = fixToSpot(-18.130, 178.435);
ok('north is -z (about 1.1 km for 0.01 degrees)', north && north.z < -1100 && north.z > -1112, JSON.stringify(north));
ok('walking pace is not road speed', !atRoadSpeed(1.5) && atRoadSpeed(12) && !atRoadSpeed(null));
ok('saved spots are rounded to 4 decimals (about 10 m)', roundForSaving(-18.1412345) === -18.1412);
ok('avatar module loads', typeof createAvatar === 'function');

console.log('\nAccounts: welcome tips and deleting');
ok('three tips, live and not live', tipsFor(true).length === 3 && tipsFor(false).length === 3);
ok('the first tip changes with live location', tipsFor(true)[0][1] !== tipsFor(false)[0][1]);
const del = readFileSync(new URL('../city/account/delete-account.js', import.meta.url), 'utf8');
ok('delete calls the database function that removes the account', del.includes("rpc('delete_my_account')"));
const chip = readFileSync(new URL('../city/account/player-chip.js', import.meta.url), 'utf8');
ok('the player menu has Delete my account', chip.includes('Delete my account'));

console.log('\nAccounts: Allow / Don\'t allow location (issue #35)');
ok('a brand-new player is asked', needsLocationChoice(null));
ok('an existing player never asked is asked', needsLocationChoice({ live_location: true, location_choice: null }));
ok('a player who allowed is not asked again', !needsLocationChoice({ location_choice: 'allowed' }));
ok('a player who declined is not asked again', !needsLocationChoice({ location_choice: 'declined' }));
const yes = locationChoiceFields(true, new Date('2026-12-06T00:00:00Z')), no = locationChoiceFields(false);
ok('Allow saves allowed, the time, and turns live location on', yes.location_choice === 'allowed' && yes.live_location === true && yes.location_choice_at === '2026-12-06T00:00:00.000Z');
ok("Don't allow saves declined and keeps live location off", no.location_choice === 'declined' && no.live_location === false);
const idx = readFileSync(new URL('../city/account/index.js', import.meta.url), 'utf8');
ok('the choice is asked before Create your player', idx.indexOf('askLocationChoice()') > 0 && idx.indexOf('askLocationChoice()') < idx.indexOf('askForPlayer('));
const priv = readFileSync(new URL('../privacy/index.html', import.meta.url), 'utf8');
ok('the Privacy page describes Allow / Don\'t allow', priv.includes('Allow') && priv.includes("Don't allow"));

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
