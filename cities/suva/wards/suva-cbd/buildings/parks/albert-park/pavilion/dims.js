/*
  The pavilion's cross-section, in its own frame: x runs along the front (+x is the west end, by
  Victoria Parade), the front faces +z (north, onto the field), the back of the stand is at z = -D.
  Heights from the photos: rooms under the deck, eight rows of seats, a band of upper rooms at the
  back, and the roof rising toward the field. All in metres; measured from photos, so approximate.
*/
export const DIMS = {
  deckY: 3.8,          // the upper deck (seating level)
  rows: 8, rowD: 0.85, rise: 0.42,
  seatFront: -1.4,     // first row of seats
  backRooms: 4.6,      // depth of the upper rooms behind the seats
  roofBackY: 11.2,     // roof soffit at the back wall
  roofFrontY: 13.9,    // soffit at the leading edge
  overhang: 7.5,       // roof beyond the front of the deck
  endOver: 3,          // roof beyond each end
  bay: 9.6,            // column spacing
  colZ: -0.9,          // columns stand just behind the deck edge
  signBay: 9,          // the west end block with the sign (no seats)
};

/* soffit height at depth z (the roof slopes up toward the field) */
export function soffitY(z, D) {
  const z0 = -D, z1 = DIMS.overhang;
  return DIMS.roofBackY + (DIMS.roofFrontY - DIMS.roofBackY) * (z - z0) / (z1 - z0);
}
