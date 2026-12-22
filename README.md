# Fiji in 3D

A scroll-driven 3D road through a computer-generated Fiji, the starting point for the Virtual City (Fiji Game) project.

**Copyright © 2026 Gonerogo Foundation Trust. All rights reserved.** This is proprietary software: no copying, changing, sharing or hosting without written permission. To ask to use it, send a written proposal first. See [LICENSE](LICENSE). Map data © OpenStreetMap contributors (ODbL) stays under its own licence.

Copied on 26 Nov 2026 from the landscape and timeline engine of an earlier private prototype. None of its church content came across: no church or school buildings, no milestone history, no archive photographs, no intro animation. The 35 stops are placeholders that keep the road's shape.

This repository starts from the `main` branch of the Virtual City project on 22 December 2026, plus four finished pieces that were waiting there: the Fiji map and minimap, multiplayer driving, the Ministry of Finance landmark and the iPhone trip fixes.

**Status:** prototype only. Nothing here is live.

## Suva city (new)
`city/` is a 3D Suva built on the real streets and building footprints from OpenStreetMap, with original models for
buildings, characters, vehicles and trees, one file each. See [city/README.md](city/README.md).
Run `python3 -m http.server` in this folder and open <http://localhost:8000/city/>.

See [repository structure and maintenance](docs/repository-structure.md) for the city, journey, map generators and VR integration points.

## How it is organised
The website is the `journey/` folder. Each part of the page has its own folder, so one part can be improved at a time without touching the others. Plain files, no build step: open a file, edit it, reload.

```
journey/
  index.html        page outline only: sections, and which styles and scripts load
  shared/           brand styles (brand.css), small helpers (dom.js), viewing modes and events (mode.js)
  content/          the words: milestones.js (stops), eras.js (chapters), photos.js (stop photos)
  route/            the journey line shared by timeline and landscape: stop spacing, road curve, road height, camera
  timeline/         top bar, cards, pins, reading panel, stop buttons, decade bar, minimap, photo panel, flat list
  landscape/        the 3D world (one file per piece), the drawn fallback scenery, the footage hook
docs/               landscape plan, implementation guide, how to add building sites
tests/              automatic checks (npm test)
```

### Which folder to open
| To change | Open |
|---|---|
| A stop's words, a chapter name, a photo caption | `journey/content/` (then run `npm test`; see below) |
| Where the road goes, how far apart stops are, the road's height | `journey/route/route.js` (timeline and landscape both follow it) |
| The 3D land, sea, sky, light, plants or road surface | `journey/landscape/` (each piece has its own folder, e.g. `terrain/terrain.js`; see the list at the top of `landscape/landscape.js`) |
| Cards, panel, buttons, minimap, flat list | `journey/timeline/` |
| Colours, fonts, focus outlines | `journey/shared/brand.css` |

### How the parts talk to each other
- **The timeline owns the visitor's position.** Each time it moves it sends one signal, `agf:move`, with the position `t` along the route. The 3D landscape, the drawn fallback scenery and the footage hook all listen for it. Any of them can be replaced (for example by real drone footage) without touching the timeline.
- **`route/route.js` holds the only copy of the shared numbers.** The timeline places nodes, pins and cards with it, and the landscape lays the road and camera with it, so they cannot drift apart.
- **Viewing modes** (Animation off, Flat view) live in `shared/mode.js`; the timeline's buttons change them and other parts listen.
- **Load order** is set in `index.html`: fallback scenery, footage hook, timeline, then the 3D landscape last because it takes the longest to build.

## Checks
Run `npm test` (Node 22 or later, nothing to install). It checks:
1. **Files:** every file the page links to exists, every script parses, every import points at a real file.
2. **Content:** the stop and chapter words match the last recorded version, and every stop has a year, title, text, chapter and icon. After an intended change, record it with `npm run accept-content`.
3. **Photos:** every photo named in `content/photos.js` exists and has a caption and alt text.
4. **Route:** the land never rises more than 2 m above the road within 60 m of it, and the camera stays above the ground the whole way. (The land is shaped around the road, so it follows the road wherever the road goes; this check catches land or road-height changes that would block the view.)

`npm test` does not run the page in a browser. After a change, also open the page and scroll it from start to end.

## Adding media later
- **Fly-through footage:** list frame URLs in `FRAMES` in `journey/landscape/footage/footage.js`.
- **Stop photos:** add entries to `IMAGES` in `journey/content/photos.js`, keyed by stop number from 0 (`{ src, thumb, alt, cap }`), with caption and alt text.

## Rules
- Colours and type: orange #FF6C00, blue #0C5394, Boldonse + Poppins (`journey/shared/brand.css`).
- Accessibility: keep Flat view, Animation off, keyboard stop controls and reduced-motion support working.
- The landscape is computer-generated and labelled so on the page; it shows no real places or people. To add buildings, see `docs/landscape/building-sites.md`.
