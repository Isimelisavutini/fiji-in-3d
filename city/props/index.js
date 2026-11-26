/*
  Props: fixed things with one file each: street props (signs, carts, road furniture) and the tall
  ground furniture of the stadium (floodlight towers, scoreboard), marked meta.tall.
*/
import * as busStopSign from './bus-stop-sign.js';
import * as beanCart from './bean-cart.js';
import * as speedHump from './speed-hump.js';
import * as trafficLight from './traffic-light.js';
import * as zebraCrossing from './zebra-crossing.js';
import * as floodlightTower from './floodlight-tower.js';
import * as scoreboard from './scoreboard.js';

export const PROPS = [busStopSign, beanCart, speedHump, trafficLight, zebraCrossing, floodlightTower, scoreboard];
