# ÉCLARIVE — WORLD & ROAD DATA REPORT

**Date:** 2026-12-29  
**Source Modules:** `src/data/worldMap.ts`, `src/data/alignments.ts`, `src/data/environments.ts`, `src/data/rivals.ts`, `src/engine/Alignment.ts`, `src/engine/RoadWorldManager.ts`, `src/engine/openworld/OpenWorldBuilder.ts`, `src/engine/openworld/RoadGraphRuntime.ts`, `src/engine/terrain/ProceduralNoise.ts`

---

## 1. Geographic Data Sources & Attribution

- **Status:** **100% fictional, procedurally generated regions.**
- **No external GIS, OpenStreetMap, satellite imagery, DEM/DTM/DSM, or Street View tile data is used or scraped.** No third-party geographic attribution is required, and none of the fictional regions are represented as real-world cities.
- Note: Alignments in `src/data/alignments.ts` use parametric highway study names (e.g., `California 101 Study` label visible in HUD road subtitle) strictly as **mathematical curvature/profile studies**, not real-world road geometry imports.

---

## 2. Seven Open-World Fictional Regions

| Region ID | Display Name | Biome & Terrain Features | Key Assets |
|---|---|---|---|
| `lumiere_city` | Lumière City | Downtown grid, flat integrated terrain, night skyline | 4 multi-part building archetypes (glass skyscraper, office setback, hotel, residential balcony tower), roundabouts |
| `silverstone_suburbs` | Silverstone Suburbs | Gentle rolling terrain, civic loops | Detached houses with pitched roofs, broadleaf wind-sway trees |
| `alpine_frontier` | Alpine Frontier | High elevations, slope-blended rock + snowline splats (`>22 m`) | Ridged-fBm rock formations, wind-sway pine trees, mountain tunnels |
| `azure_coast` | Azure Coast | Shoreline beach sand splat (`wx > 855`), ocean border | Villas, multi-frond coastal palms, animated Fresnel ocean plane (`1600×2600`, `24×32` segs) |
| `greenwild_forests` | Greenwild Forests | Low wet mud/grass basin, Poisson-disk dense tree canopy | Wind-sway pine/broadleaf trees, scenic lake (`CircleGeometry(140, 32)`) |
| `desert_expanse` | Desert Expanse | Warm arid terrain | Red rock mesas, cacti |
| `industrial_harbor` | Industrial Harbor | Flat docklands | Warehouses, port cranes |

Streaming uses **`240 m × 240 m` sectors** with a `5 × 5` active window (`1,200 m × 1,200 m` around player) and **`24 × 24` heightfield subdivisions** per sector using deterministic `fbm2D`, `voronoi2D`, `estimateSlope`, and `poissonDisk2D` non-overlapping prop placement.

---

## 3. Highway & Horizon Rivals Route Coverage

- **10 Highway Environments:** Metropolitan, Night City, Coastal, Mountain, Desert, Forest, Rainy, Luxury Boulevard, Industrial, Sunrise.
- **4 Curated Point-to-Point Horizon Rivals Routes:**
  1. `metropolitan_showdown` — Urban expressway, sunset, clear, `scurve`
  2. `azure_coast_sprint` — Coastal highway, day, clear, `coastal_bend`
  3. `alpine_apex` — Mountain highway, dawn, light fog, `alpine` (sculpted ridged-fBm vertex-colored peaks)
  4. `midnight_express` — Night city, rain (`grip = 0.72`), `scurve`
- **6 Alignment Profiles** validated from `-800 m` to `+31,000 m` (`|dx/ds| < 0.31`, numerical derivative error `< 0.001`).
- **Road Integrity:** Deformed ribbon meshes (`roadMesh`, `barL`, `barR`, `groundMesh`, `oceanMesh`, `studRows`) enforce `frustumCulled = false`, `polygonOffset`, and `DoubleSide` so curved hills/bends never disappear or z-fight.

---

## 4. Known World/Road Gaps
- Road cross-slope **banking / camber / crown** is deferred to preserve symmetric lane physics.
- Sidewalks, curb meshes, painted parking lines, cracked/pothole road decals, and denser foreground branched trees remain future milestones.
- `OpenWorldBuilder` `createSector` runs synchronously on sector entry; large city density hikes could cause micro-hitches on older mobile CPUs.
