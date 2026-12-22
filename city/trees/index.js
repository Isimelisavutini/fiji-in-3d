/*
  The tree catalogue: one folder per variety, each with its own file exporting meta and
  build({ seed, scale }). Shared trunk, branch and leaf-clump pieces are in shared/canopy.js.
*/
import * as coconutPalm from './coconut-palm/coconut-palm.js';
import * as royalPalm from './royal-palm/royal-palm.js';
import * as fanPalm from './fan-palm/fan-palm.js';
import * as mango from './mango/mango.js';
import * as breadfruit from './breadfruit/breadfruit.js';
import * as rainTree from './rain-tree/rain-tree.js';
import * as banyan from './banyan/banyan.js';
import * as frangipani from './frangipani/frangipani.js';
import * as flameTree from './flame-tree/flame-tree.js';
import * as africanTulip from './african-tulip/african-tulip.js';

export const TREES = [coconutPalm, mango, breadfruit, rainTree, banyan, frangipani, flameTree, africanTulip, royalPalm, fanPalm];

/* which trees go where: the sea front gets palms, parks get the big shade trees, yards get fruit trees */
export const PLANTING = {
  seafront: { 'coconut-palm': 8, 'flame-tree': 1 },
  park: { 'rain-tree': 4, banyan: 2, 'flame-tree': 2, 'coconut-palm': 2, 'african-tulip': 1 },
  street: { 'flame-tree': 3, 'rain-tree': 1, 'coconut-palm': 2, frangipani: 2, 'african-tulip': 1 },
  yard: { mango: 4, breadfruit: 3, frangipani: 2, 'coconut-palm': 2 }
};
