/*
  The garage: the cars you can race, each with its own tune for race/vehicle.js.
  The garage's stat bars are worked out from the same numbers, so what the bars say is how the car drives.
  Models and colours come from account/looks.js (the same cars players pick when they sign up).
*/
import { CARS } from '../account/looks.js';

export const TUNES = {
  'hatchback':      { topKmh: 190, boostKmh: 245, force: 1950, grip: 1.08, steer: 0.56, blurb: 'Light and nimble. Darts through town traffic.' },
  'taxi-sedan':     { topKmh: 200, boostKmh: 255, force: 1800, grip: 1.0,  steer: 0.5,  blurb: 'The all-rounder. Steady from Suva to Nausori.' },
  'suv-white':      { topKmh: 180, boostKmh: 235, force: 1850, grip: 0.95, steer: 0.46, blurb: 'Big and planted. Slower to turn, hard to push off line.' },
  'double-cab-ute': { topKmh: 175, boostKmh: 230, force: 2050, grip: 0.92, steer: 0.45, blurb: 'Pulls hard off the line. Heavy in the corners.' },
  'fiji-ridge-001': { topKmh: 210, boostKmh: 270, force: 2150, grip: 1.1,  steer: 0.5,  blurb: 'Electric. Instant torque and the fastest top end.' },
};

const span = (v, lo, hi) => Math.max(0.08, Math.min(1, (v - lo) / (hi - lo)));

/* stat bars, 0..1: top speed, acceleration, handling, boost */
export function statsOf(t) {
  return {
    speed: span(t.topKmh, 150, 215),
    accel: span(t.force, 1600, 2200),
    handling: span(t.grip * t.steer, 0.36, 0.6),
    boost: span(t.boostKmh - t.topKmh, 40, 62),
  };
}

export const GARAGE = CARS.map(c => ({ ...c, tune: TUNES[c.id] || TUNES['taxi-sedan'] }));
export const findGarageCar = id => GARAGE.find(c => c.id === id) || GARAGE[0];
