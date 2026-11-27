/*
  Damodar City: the colours and finishes the whole centre shares (guessed from photos of the centre:
  off-white rendered walls, grey aluminium cladding, a maroon parapet band, dark tinted glass and a
  charcoal cinema block). Heights are in metres.
*/
import { mat, C } from '../../../../shared/materials.js';

export const H = 10.5;          // top of the shopping wings' walls
export const CINEMA_H = 17;     // top of the cinema block
export const SHOP_H = 3.4;      // top of the ground-floor shopfronts
export const CANOPY_Y = 3.75;   // underside of the walkway canopy
export const CANOPY_D = 4.2;    // how far the canopy reaches out over the walkway

export const P = {
  wall: mat('#ebe7de', 'satin'),          // painted render
  wallShade: mat('#dcd7cc', 'satin'),     // pilasters and piers, a shade darker
  plinth: mat('#8f8b82'),                 // base course on the back walls
  clad: mat('#c3c7ca', 'satin'),          // aluminium composite panels
  cladDark: mat('#5b6168', 'satin'),
  band: mat('#7d1d2a', 'satin'),          // the centre's maroon parapet band
  cap: mat('#d6d9db', 'metal'),           // parapet capping
  frame: mat('#2b2f33', 'metal'),         // shopfront and window frames
  glass: mat(C.glassBlue, 'glass'),       // shopfront glass
  glassDark: mat('#1f2a33', 'glass'),     // upper floor tinted glass
  glassDoor: mat('#18222a', 'glass'),
  canopy: mat('#f2f0ea', 'satin'),
  canopyEdge: mat('#9aa1a7', 'metal'),
  steel: mat('#70777d', 'metal'),
  light: mat('#fff4d6', 'emissive'),      // downlights under the canopy
  paving: mat('#cec7b8'),
  kerb: mat('#d9d5cb'),
  roof: mat('#a7aba9', 'satin'),          // grey roof membrane
  cinemaRoof: mat('#7f858c', 'satin'),
  plant: mat('#d3d6d6', 'satin'),         // rooftop air-conditioning units
  duct: mat('#a9afb3', 'metal'),
  skylight: mat('#9cc0d2', 'glass'),
  roller: mat('#9ba1a6', 'metal'),
  cinema: mat('#363b43', 'satin'),
  cinemaFin: mat('#4b525c', 'satin')
};
