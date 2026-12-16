/*
  Albert Park Pavilion, the grandstand on the south side of Albert Park, Suva, facing the field.
  Built from the user's 9 photos (Dec 2026) on the real OpenStreetMap footprint:
    ground-floor.js  rooms under the deck (the whole mapped outline), windows, grilles, doors
    seating.js       glass balustrade, eight raked rows of seats, upper rooms along the back
    struts.js        dark steel columns with Y-shaped timber struts under the roof
    roof.js          the dark roof rising over the field, rounded edge, timber soffit
    stairs.js        outside stairs with steel rails at both ends
    sign.js          west end block with the "ALBERT PARK PAVILION" lettering and SUVA CITY badge
    floodlights.js   lamps along the roof edge, lit at night
    rear.js          road side: windows, the grand stair under a pointed canopy, the walk-through
    roof-lettering.js  "ALBERT PARK" painted on the roof (seen from above)
  The parts are in pavilion/. Own frame: x along the front (+x west), front faces +z, back of the stand at z = -D.
*/
import { group } from '../../../../../../../../../city/shared/parts.js';
import { buildGroundFloor } from './pavilion/ground-floor.js';
import { buildSeating } from './pavilion/seating.js';
import { buildStruts } from './pavilion/struts.js';
import { buildRoof } from './pavilion/roof.js';
import { buildStairs } from './pavilion/stairs.js';
import { buildSignBlock } from './pavilion/sign.js';
import { buildFloodlights } from './pavilion/floodlights.js';
import { buildRear } from './pavilion/rear.js';
import { buildRoofLettering } from './pavilion/roof-lettering.js';

export const meta = { id: 'albert-park-pavilion', name: 'Albert Park Pavilion', storeys: 2, size: [77, 15] };

export function build({ w, d, L = w || 77, D = d || 14.5, outline } = {}) {
  const g = group(meta.name), dims = { L, D, outline: outline || [{ x: -L / 2, z: 0 }, { x: L / 2, z: 0 }, { x: L / 2, z: -D }, { x: -L / 2, z: -D }] };
  buildGroundFloor(g, dims);
  buildSeating(g, dims);
  buildStruts(g, dims);
  const roof = buildRoof(g, dims);
  buildStairs(g, dims);
  buildSignBlock(g, dims);
  buildFloodlights(g, dims, roof);
  buildRear(g, dims);
  buildRoofLettering(g, dims, roof);
  return g;
}
