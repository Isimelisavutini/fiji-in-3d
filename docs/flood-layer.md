# Flood layer

Issue #119. Code in `city/world/flood/`, panel in the HUD (**Flooding**).

![Nadi town at 450 mm of rain](flood-nadi-450mm.png)

## What it does now

- **Rain slider (mm in 24 hours).** The water rises above the rivers' normal level, 1.2 m for every 100 mm of rain. Presets: 100 mm heavy, 250 mm flood warning, 400 mm major.
- **Low ground fills first.** Water starts in the sea and in every mapped river, creek and lake (OpenStreetMap). It spreads only to ground lower than the water that is joined to it. A hollow behind a ridge stays dry until the water comes over the ridge. Heights are the Copernicus DEM already in the game.
- **No building colouring.** Murky see-through water stands round the buildings, so you watch the streets go under.
- **Rain** falls round the camera, heavier as the slider goes up.
- **River currents.** Arrows drift downhill with the flow. Pale blue is slow. Amber is fast, over about 2 m/s, where wading is dangerous.
- **Go to Nadi** jumps there and starts at 250 mm. It works anywhere on Viti Levu: the 6 km square round the camera is worked out again as you move.
- The panel reads back the water level and how many km² are under water.

It is an illustration on real ground heights, not an official flood forecast. The page says so.

## Limits of this first version

- It is a "fill to a level" picture. It has no water flowing over time, no drains, and no tide or storm surge.
- The rain-to-rise rule is a single illustrative number, not calibrated to Nadi's real floods.
- The DEM is 30 m, so small banks and drains don't show.

## Next steps (separate issues)

1. **VR.** Stand in a Nadi street in the headset as the water climbs past your knees, with rain and sound. This goes in the WebXR scene in `src/`.
2. **Into the river.** Wade, go under, and feel the current: fast at the bends and slow at the edges, with debris drifting the right way.
3. **Real flood data.** Calibrate against recorded Nadi flood heights or a hydraulic model from Fiji Met, NDMO or a partner. Then show the real flood extents from past events.
4. **Tap for depth.** `flood.depthAt(x, z)` is already there to read the depth at a building.
