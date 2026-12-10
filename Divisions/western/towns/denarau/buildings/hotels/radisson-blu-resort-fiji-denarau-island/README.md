# Radisson Blu Resort Fiji Denarau Island

A beachfront resort on Denarau Island with twelve 3-storey guest wings, two tropical lagoon pools, a vaulted Fijian arrival lobby and porte-cochère on Resort Drive, and an oceanfront dining pavilion.

## What is from OpenStreetMap vs. modelled
- **From OpenStreetMap (`denarau/map.json`):** the positions, dimensions and orientations of all 12 guest wing footprints (including the 3 oceanfront wings), the Resort Drive arrival lobby footprint and driveway alignment, and the 2 mapped courtyard/beachfront lagoon pool polygons.
- **Modelled (`model.js`, `site.js`):** 3-storey tropical resort facades with pitched dormer bays, recessed balcony doors, full balustrades, end-wall louvres, vaulted arrival lobby with clerestory lantern and timber-trussed porte-cochère, beachfront dining pavilion, thatched poolside bure, arched timber lagoon footbridge, cabanas, sun loungers, and coconut palm / frangipani landscaping.
- **Terrain integration (`site.js`):** lagoon pools and sandstone coping decks are draped onto Denarau's 15 m terrain grid, and every wing, pavilion, cabana and tree is seated individually via `seatAll()`.
