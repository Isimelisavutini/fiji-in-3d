# Building sites beside the road

No buildings are placed yet. This is how to add one.

## The rule
- **Real buildings** are shown only from a model or photograph you have the rights to, and the page says what it is (the footnote under the journey).
- **Any other building** is a generic illustration of no real place.
- Anything a visitor needs to know must also be in the stop text and the Flat view, never only in the 3D scene.

## Adding a site
Add one line to `SITES` in `journey/landscape/sites/sites.js`:

```js
{ id: 'my-site', kind: 'my-model', u: T[10], side: -1, offset: 40, w: 30, d: 30, turn: 0, front: 15, pad: 0.4 }
```

| Field | Meaning |
|---|---|
| `u` | Stop position along the route; milestone `i` sits at `T[i]` (see `route/route.js`) |
| `side` | `-1` left of the road, `+1` right. The reading panel covers the lower right of the screen, so left-side sites are easier to see. |
| `offset` | Metres from the road centre to the middle of the building |
| `w`, `d` | Footprint width and depth in metres, including garden and fence |
| `turn` | Extra turn in radians; `0` faces the road square-on, negative turns the front towards arriving visitors |
| `front` | Where the path to the road starts, measured out from the middle of the building (outside any front fence) |
| `pad` | Height of the level pad above the road, in metres |
| `kind` | Which model to build: a key of `BUILD` in `journey/landscape/building-site/building-site.js` (add your builder there) |

The ground is levelled under the site with a grassy bank, a raised path runs to the road, and plants keep clear of both. `npm test` checks that each pad is level and above the sea, that the footprint stays at least 6 m clear of the road edge, and that nothing grows on it.
