# Albert Park

The large open ground on Victoria Parade, opposite Government Buildings and next to the Grand Pacific Hotel. Built from the user's reference photos (December 2026), on OpenStreetMap positions.

- `site.js` puts it all together; `markAlbertPark(map)` tags the pavilion footprint so the generic building layer leaves it alone.
- `layout.js` finds everything in the map: the pavilion footprint (the "Albert Park Grandstand" entry), the park area, the "Albert Park Footpath" ring and the tennis court area with its clubhouse.
- `model.js` is the Albert Park Pavilion (listed in the showroom under double-storey). Its parts are in `pavilion/`: ground floor rooms on the mapped outline, the raked seating and upper rooms, dark columns with Y-shaped timber struts, the dark roof rising over the field with a timber soffit, outside stairs at both ends, the west end block with the "ALBERT PARK PAVILION" lettering and a plain "SUVA CITY" badge (plain text, not the council crest), and roof-edge floodlights.
- `grounds/`: mowing stripes and a rugby pitch (`field.js`), the white rail inside the footpath (`fence.js`), one straight row of upright palms each along Victoria Parade and Constitution Avenue (`edges.js` positions them and keeps other trees off those verges; `palms.js`), the road side of the pavilion with palms, garden beds and car park (`rear-garden.js`), the two tennis courts north of the clubhouse (`tennis.js`) and the floodlight glow at night (`night.js`).

Guesses: pitch size and position (World Rugby standard, square to the pavilion), seat colours, exact heights.
