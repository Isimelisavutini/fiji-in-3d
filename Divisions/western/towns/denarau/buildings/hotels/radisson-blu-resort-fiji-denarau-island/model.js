/*
  Radisson Blu Resort Fiji Denarau Island.
  Composes each resort section from its own subfolder:
    - front-entrance/     Resort Drive porte-cochère, water-wall sign, cycads & tiki torches
    - lobby/              Main vaulted Fijian lobby, dining wing & poolside lounge wing
    - guest-wings/        All 12 three-storey guest wings (with rooftop solar panels)
    - blu-bar-and-grill/  Multi-gable beachfront restaurant, turquoise pool bar & white pavilion
    - lagoon-pools/       OSM lagoon pools, shade sails, rockery slide, bure, bridges & cabanas
    - beachfront/         Volcanic boulder seawall, beach stairs, daybed cabanas & loungers
    - landscaping/        Coconut/royal palms & courtyard frangipani trees
*/
import { box, group } from '../../../../../../../city/shared/parts.js';
import { buildGuestWings } from './guest-wings/model.js';
import { buildLobby } from './lobby/model.js';
import { buildFrontEntrance } from './front-entrance/model.js';
import { buildBluBarAndGrill } from './blu-bar-and-grill/model.js';
import { buildLagoonPools } from './lagoon-pools/model.js';
import { buildBeachfront } from './beachfront/model.js';
import { buildLandscaping } from './landscaping/model.js';

export const meta = {
  id: 'radisson-blu-denarau',
  name: 'Radisson Blu Resort Fiji Denarau Island',
  storeys: 3,
  size: [206, 165],
};

export function build({ preview = false, pools = null } = {}) {
  const resort = group(meta.name);

  if (preview) {
    // Tropical resort lawn + sandy Denarau beachfront strip on the ocean (-x) side.
    box(resort, 210, 0.24, 170, '#7d9059', -18, -0.24, 0);
    box(resort, 34, 0.2, 170, '#e3d3a5', -134, -0.22, 0);
  }

  buildGuestWings(resort);
  buildLobby(resort);
  buildFrontEntrance(resort);
  buildBluBarAndGrill(resort);
  buildBeachfront(resort);
  buildLagoonPools(resort, { pools });
  buildLandscaping(resort);

  return resort;
}
