# Radisson Blu Resort Fiji Denarau Island

A beachfront resort on Denarau Island modelled from OpenStreetMap geometry and official resort aerial and entrance photography.

## Folder Structure
Each place/section of the resort has its own folder, composed by top-level [`model.js`](model.js) and seated onto Denarau's 15 m terrain grid by [`site.js`](site.js):

```text
radisson-blu-resort-fiji-denarau-island/
├── README.md
├── model.js                  # Composes all resort sections
├── site.js                   # OSM footprint/pool matching & per-element seatAll()
├── shared/
│   ├── materials.js          # Shared cached mat() palette
│   └── helpers.js            # Structural beams, draped polygons, coping ribbons, cabanas & loungers
├── front-entrance/           # Resort Drive porte-cochère, water-wall Radisson BLU sign, cycads & tiki torches
├── lobby/                    # Main vaulted Fijian arrival lobby, dining wing & poolside lounge wing
├── guest-wings/              # All 12 three-storey guest wings (incl. 3 oceanfront wings & solar panels)
├── blu-bar-and-grill/        # Clustered multi-gable beachfront restaurant, turquoise pool bar & white pavilion
├── lagoon-pools/             # 2 real OSM lagoon pools, shade sails, rockery island & slide, bure, 2 footbridges & cabanas
├── beachfront/               # Volcanic boulder seawall, beach stairs, promenade posts, curtained daybed cabanas & loungers
├── landscaping/              # Coconut/royal palms & courtyard frangipani trees
├── references/               # Reference photos & notes
└── textures/                 # Custom textures
```
