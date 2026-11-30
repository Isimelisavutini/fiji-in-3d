# styles/: how the city looks

One folder for the look of every city and town, so they stay consistent.

```
styles/
  global.css        the page around the 3D view (top-left panel, buttons, credit line)
  global.js         GLOBAL_LOOK: the 3D look every city starts from, and lookFor(id)
  textures.js       road and footpath surface textures, drawn when the page loads
```

A look sets the exposure, sky, haze, sun and sky light, sky reflections, ground colours and road
colours and textures. To give another town its own look, add `style.js` in its place folder (for example
`divisions/western/towns/nadi/style.js`) exporting the changes, and list it in `CITIES` in `global.js`.
Suva's own look is `divisions/central/city/suva/style.js`. Towns without a file
use the global look. The sky and light switch to a city's look when the camera is over that city.
