# Virtual City — Landscape Realism Improvement Plan

This documentation folder outlines the architecture, visual upgrades, and drop-in code modules required to transform the landscape of **`agfiji100-journey`** into a grounded, realistic Fijian environment spanning the 1926–2026 centennial timeline.

---

## Folder Structure

| File | Purpose |
| :--- | :--- |
| `docs/README.md` | High-level assessment, Fiji geographic benchmarks, era mood table, and phased checklist. |
| `docs/landscape-implementation-guide.md` | Production-ready code modules (Three.js / WebGL shaders, lighting, ocean water, instanced flora, and era controller). |

---

## 1. Core Realism Pillars for Fiji

To avoid a generic "procedural island" look, every visual layer should reflect Fiji's real-world tropical geography:

1. **Volcanic Topography (Viti Levu & Vanua Levu):** Replace smooth sine-wave hills with Digital Elevation Model (DEM) heightmaps or ridged multi-fractal noise to capture sharp volcanic peaks (e.g., Korobaba, Joske's Thumb) and steep river valleys.
2. **Tri-Zone Slope Texturing:** Automatically blend surface materials by elevation and slope angle:
   * **0 m – 3 m (Coast):** Warm coral sand and wet shoreline rock.
   * **3 m – 300 m (Lowlands & Mid-slopes):** Dense, deep-emerald tropical canopy.
   * **Steep Slopes ($> 35^\circ$) & Ridges:** Exposed dark volcanic basalt rock.
3. **Reef-to-Ocean Water Depth:** Transition water color dynamically from translucent sandy turquoise near the shore, to vibrant aqua over coral shelves, to deep Pacific navy offshore—finished with animated shore foam.
4. **Tropical Atmosphere:** Pair warm directional sunlight with cool sky-blue hemisphere fill light and warm-blue exponential distance fog (aerial perspective) to create scale.
5. **Biome-Clustered Vegetation:** Group palms along sandy beaches, mangroves along river mouths, and dense broad-leaf rainforest inland using GPU instancing (`InstancedMesh`) so frame rates stay smooth on mobile and desktop.

---

## 2. Era-Based Landscape Mood Matrix (1926–2026)

Tie the landscape's lighting, fog, and environmental props directly to the centennial timeline scroll or chapter state:

| Era | Milestone Context | Lighting & Sky Mood | Fog / Atmosphere | Landscape Anchors |
| :--- | :--- | :--- | :--- | :--- |
| **1926** | Arrival & Early Pioneers | Golden hour, low sun angle, warm sepia-amber tint | Soft misty horizon | Untouched dense coast, wooden wharf, dirt footpaths |
| **1950s–1970s** | Growth & Consolidation | Clear tropical morning, crisp shadows | Light coastal haze | Timber halls, gravel roads, expanding coastal villages |
| **1980s–1990s** | National Expansion | Bright high midday sun, vivid greens & blues | Crisp blue aerial perspective | Concrete block buildings, sealed highways, town centers |
| **2000s–2026** | Centennial & Future | Radiant late-afternoon sunlight, rich dynamic range | Warm golden-blue horizon glow | Modern Suva skyline silhouettes, outer-island connectivity |

---

## 3. Phased Implementation Checklist

### Phase 1: Atmosphere & Lighting (Highest Immediate Impact)
- [ ] Replace flat ambient lighting with a `DirectionalLight` (sun) + `HemisphereLight` (sky/ground bounce).
- [ ] Enable `ACESFilmicToneMapping` and sRGB output encoding on the renderer.
- [ ] Add `THREE.FogExp2` matched to the horizon color of a custom sky gradient dome.

### Phase 2: Terrain & Coastal Water
- [ ] Load a real Fiji DEM heightmap (PNG/GeoTIFF converted to 16-bit grayscale) or apply ridged volcanic terrain displacement.
- [ ] Apply the slope-and-elevation blending shader from `docs/landscape-implementation-guide.md`.
- [ ] Implement the depth-aware tropical ocean shader with animated shoreline foam and sun specular glints.

### Phase 3: Vegetation & Grounding
- [ ] Replace individual tree meshes with `THREE.InstancedMesh` for palms and canopy clusters.
- [ ] Add ground clutter (coral boulders, wooden jetties, pathways) around focal landmarks so buildings sit naturally on the terrain.

### Phase 4: Timeline Integration & Performance
- [ ] Connect the `EraMoodController` to your scroll progress or chapter state.
- [ ] Compress textures to `.webp` or `.ktx2` (Basis Universal) and clamp `devicePixelRatio` to `Math.min(window.devicePixelRatio, 2)`.