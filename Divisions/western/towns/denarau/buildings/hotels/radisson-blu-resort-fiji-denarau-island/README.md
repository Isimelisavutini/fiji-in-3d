# Radisson Blu Resort Fiji Denarau Island

A beachfront resort on Denarau Island modelled from OpenStreetMap geometry and official resort aerial and entrance photography.

## What is from OpenStreetMap vs. modelled
- **From OpenStreetMap (`denarau/map.json`):** the positions, dimensions and orientations of all 12 guest wing footprints (including the 3 oceanfront wings), the Resort Drive arrival lobby footprint and driveway alignment, and the 2 mapped courtyard/beachfront lagoon pool polygons.
- **Modelled from official resort photos (`model.js`, `site.js`):**
  - 3-storey white guest wings with steep dark charcoal shingled gable dormers, rooftop solar panel arrays, recessed balconies with dark horizontal bar railings, vertical privacy louver screens, and end-wall louvres.
  - White-trussed A-frame Resort Drive porte-cochère on tall round white columns and stone pedestals, warm uplighted soffit, curved split-face stone retaining wall, cascading slate water-wall with the `Radisson BLU` sign, cycads, hedges, and tiki torches.
  - Clustered multi-gable **Blu Bar & Grill** beachfront pavilion with glazed triangular clerestories, wide white canopy eaves, turquoise-accented poolside bar, and adjacent white-roofed beachfront pavilion.
  - Lagoon courtyards with 4-pointed white tensile shade sails, sculpted sandstone rockery island with whitewater tunnel slide mouth and golden-tan thatched Fijian bure, two weathered timber footbridges, square white cabanas, and striped/navy patio umbrellas with sun loungers.
  - Dark volcanic boulder riprap seawall along the western beachfront with central beach-access stairs, timber promenade posts, and curtained thatched beachfront daybed cabanas (bales).
- **Terrain integration (`site.js`):** lagoon pools and sandstone coping decks are draped onto Denarau's 15 m terrain grid, and every wing, pavilion, cabana, seawall, and tree is seated individually via `seatAll()`.
