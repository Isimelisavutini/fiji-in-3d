/*
  The vehicle catalogue: the kinds of vehicle most often seen on Suva's roads. Each has its own file
  and exports meta and build({ seed }). Models are generic (no brand names or logos).
  A built vehicle faces +z, sits on y = 0 and keeps its wheels in userData.wheels.
*/
import * as taxiSedan from './taxi-sedan.js';
import * as hatchback from './hatchback.js';
import * as minivan from './minivan.js';
import * as openSidedBus from './open-sided-bus.js';
import * as singleCabUte from './single-cab-ute.js';
import * as doubleCabUte from './double-cab-ute.js';
import * as suv4x4 from './suv-4x4.js';
import * as suvWhite from './suv-white.js';
import * as carrierTruck from './carrier-truck.js';
import * as smallTruck from './small-truck.js';
import * as fijiRidge001 from './fiji-ridge-001.js';

export const VEHICLES = [taxiSedan, hatchback, minivan, openSidedBus, singleCabUte, doubleCabUte, suv4x4, suvWhite, carrierTruck, smallTruck, fijiRidge001];

/* how often each kind turns up in traffic (taxis and utes everywhere, a few buses and trucks) */
export const TRAFFIC_MIX = { 'taxi-sedan': 5, hatchback: 6, 'double-cab-ute': 4, 'single-cab-ute': 2, 'suv-4x4': 2, 'suv-white': 3, minivan: 2, 'carrier-truck': 1, 'open-sided-bus': 1, 'small-truck': 1, 'fiji-ridge-001': 1 };
