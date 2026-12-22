# graphics/: everything about how the game is drawn

One folder controls the graphics for the whole game. Improve something here and every part of the game
(Suva, the towns, the highways, the model showroom, and anything added later) gets it. No other folder
sets its own renderer, shadow detail, sharpness, colours, sky or light.

```
graphics/
  index.js        the front door: quality levels, createRenderer() for every 3D view, shadowLight(),
                  onGraphicsChange(); also hands out the look (lookFor, GLOBAL_LOOK)
  look.js         the look every city starts from: exposure, sky, haze, sun, sky light, reflections,
                  ground and road colours, and lookFor(id) (was styles/global.js)
  sky.js          the sky dome and clouds (shader), sun, sky light, haze, reflections, shadows
  time-of-day.js  morning to night: how the light, colours and exposure change through the day
  textures.js     road and footpath surface textures, drawn when the page loads
  materials.js    shared materials: one per colour and finish, so the city draws cheaply
  batch.js        merges still models into a few big meshes (fewer draw calls)
  compact.js      the same for moving models (people, vehicles) without stopping their parts moving
  post.js         the glow on lights and neon (bloom), High and Ultra only, stronger at night
  atmosphere.js   night and weather: lit windows, glowing glass and signs, street lights with pools of light
                  on the road, wet shiny roads with long light reflections, rain around the camera
  weather.js      Dry / Wet roads / Rain, kept on the device (Weather in the side panel)
```

## Night and weather
At night (Time of day) windows light up floor by floor, about half of them, signs and lamps glow brighter,
street lights stand every 36 m along the main roads with pools of light on the tarmac, clouds go dark with the
town's orange glow on the horizon, and the glow (bloom) gets stronger. Wet roads go dark and shiny and each pool of
light stretches along the road like a lamp's reflection in wet tarmac. Rain adds grey cloud, closer haze and rain.

## Road width
The map keeps every road's real width. `ROAD_WIDTH` in `look.js` draws drivable roads wider (1.35x, so a lane is
about 4.3 m instead of 3.2 m) so there's room to race; service lanes and footpaths keep their real width, and
buildings and footpaths step back to match.

## Quality
`index.js` has four levels, picked for the device the first time and then kept:

| Level  | Sharpness | Smooth edges | Shadows | Reflections | View distance | Texture detail |
|--------|-----------|--------------|---------|-------------|---------------|----------------|
| Low    | 1x        | off          | off     | off         | 70%           | 2x             |
| Medium | 1.5x      | on           | 1024    | on          | 85%           | 4x             |
| High   | 2x        | on           | 2048    | on          | 100%          | 8x             |
| Ultra  | up to 3x  | on           | 4096    | on          | 130%          | 16x            |

Phones start on Medium, computers on High. `setQuality('ultra')` changes it everywhere at once
(smooth edges take effect on the next load). `tests/graphics.js` fails if any 3D view makes its own
renderer, fixes its own shadow size or sets its own sharpness.

## Look
A look sets the exposure, sky, haze, sun and sky light, sky reflections, ground colours and road
colours and textures. To give a town its own look, add `style.js` in its place folder (for example
`Divisions/western/towns/nadi/style.js`) exporting only the changes, and list it in `CITIES` in `look.js`.
Suva's is `Divisions/central/city/suva/style.js`; towns without one use the global look. The sky and
light switch to a city's look when the camera is over that city.

## Branch
Graphics work happens on one branch only, `graphics`, and goes into `main` from there. A check on pull requests
(`.github/workflows/graphics-scope.yml`) stops any other branch from changing this folder.
Other branches use graphics/ but don't change it; they get improvements when they update from `main`.
