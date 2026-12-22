/*
  Damodar City: the colours and finishes the whole centre shares, matched to photos of the centre:
  white square columns with red accents along two-storey shop galleries, glass balcony rails, a dark
  grey roof edge, and a light grey cinema block with a red and yellow wave mural, gold fins and a
  slate-blue gable under a white steel truss. Heights are in metres.
*/
import { mat, C } from '../../../../../../../../../city/graphics/materials.js';

export const H = 10.5;          // top of the shopping wings' walls
export const CINEMA_H = 17;     // top of the cinema block
export const SHOP_H = 3.4;      // top of the ground-floor shopfronts
export const CANOPY_Y = 4.0;    // top of the upstairs balcony floor
export const CANOPY_D = 3.8;    // how deep the two-storey gallery (walkway and balcony) is
export const EAVE_Y = 8.3;      // underside of the roof overhang over the gallery

export const P = {
  wall: mat('#ebe7de', 'satin'),          // painted render
  wallShade: mat('#dcd7cc', 'satin'),     // pilasters and piers, a shade darker
  plinth: mat('#8f8b82'),                 // base course on the back walls
  clad: mat('#c3c7ca', 'satin'),          // aluminium composite panels
  cladDark: mat('#5b6168', 'satin'),
  band: mat('#4a4f57', 'satin'),          // dark grey parapet band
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
  kerbYellow: mat('#e3b62a'),
  roof: mat('#a7aba9', 'satin'),          // grey roof membrane
  cinemaRoof: mat('#7f858c', 'satin'),
  plant: mat('#d3d6d6', 'satin'),         // rooftop air-conditioning units
  duct: mat('#a9afb3', 'metal'),
  skylight: mat('#9cc0d2', 'glass'),
  roller: mat('#9ba1a6', 'metal'),
  cinema: mat('#c9cdd1', 'satin'),         // light grey cinema walls
  cinemaFin: mat('#bfc3c7', 'satin'),
  gold: mat('#c6a15b', 'metal'),           // the gold fin clusters
  slate: mat('#4d6b8a', 'satin'),          // the gable behind the truss
  truss: mat('#f2f2ee', 'metal'),          // white steel truss
  vent: mat('#b3343c', 'satin'),           // red louvred vents
  column: mat('#f4f3ef', 'satin'),         // white gallery columns
  red: mat('#c4262e', 'satin'),            // red accents
  rail: mat('#b9d4dc', 'glass'),           // glass balcony balustrade
  fascia: mat('#4a4f57', 'satin'),         // dark grey roof edge
  screen: mat('#3d6f9e', 'emissive'),      // the big screen, lit
};
