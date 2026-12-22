/*
  Albert Park Pavilion colours, read from the user's photos (Dec 2026): cream render, dark grey
  steel columns and roof, warm timber soffit and struts, galvanised stair rails, mixed seats.
*/
import { mat } from '../../../../../../../../../../city/graphics/materials.js';

export const P = {
  cream: mat('#e8e0c9'),           // walls
  creamShade: mat('#d9cfb4'),      // ground-floor walls under the deck
  band: mat('#cfc4a6'),            // deck edge and fascia bands
  concrete: mat('#d6d2c8'),        // stairs and deck
  column: mat('#3c4146', 'satin'), // dark steel columns
  roofTop: mat('#8f9397', 'metal'),   // silver-grey from above (satellite view); dark edges
  roofEdge: mat('#2e3236', 'satin'),
  soffit: mat('#b88a5a'),          // timber-lined underside of the roof
  batten: mat('#8c6440'),
  strut: mat('#7a4e2f'),           // the Y-shaped timber struts
  collar: mat('#2b2f33', 'satin'),
  rail: mat('#c7ccd0', 'metal'),   // stair and deck rails
  glass: mat('#5f7d8c', 'glass'),  // deck balustrade
  window: mat('#2d3a43', 'glass'),
  frame: mat('#f2efe6'),
  louvre: mat('#c9ccc8', 'satin'),
  grille: mat('#8e969b', 'metal'),
  door: mat('#5b6a73', 'satin'),
  seatA: mat('#a9a79c', 'satin'),  // the seats are a weathered mix of sand, grey and teal
  seatB: mat('#6f8f8c', 'satin'),
  seatC: mat('#c7b48d', 'satin'),
  red: mat('#b3302a', 'satin'),    // fire hose cabinets
};
