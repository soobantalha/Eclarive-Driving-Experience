> Baseline documentation from before the reconstruction. See [current results and limitations](RECONSTRUCTION.md) for the active build.

# ÉCLARIVE 1.1 — RESEARCH AND TECHNICAL DECISIONS

**Release:** 1.1.0 — *Beyond Every Horizon.*
**Developer:** Sooban Talha Technologies
**Baseline:** ÉCLARIVE 1.0.0 (git tag `v1.0.0-checkpoint`)

---

## 1. Research sources

| Area | Source | What it told us |
|---|---|---|
| Three.js WebGPURenderer | https://threejs.org/manual/pages/webgpurenderer | WebGPURenderer is the next-generation renderer with automatic WebGL 2 fallback, but the manual still describes it as experimental and warns that some scenes get fewer features or lower performance than `WebGLRenderer`. |
| Three.js WebGPU post-processing | https://threejs.org/manual/pages/webgpu-postprocessing.html | The new `RenderPipeline` (TSL node passes) replaces `EffectComposer`. It is a different API that does not accept `ShaderMaterial`. |
| Three.js r170 changelog | https://threejs.org/changelog/?r170 | The pinned runtime in this project is r170 (October 2024). |
| `EffectComposer` docs | https://github.com/mrdoob/three.js/blob/dev/docs/pages/EffectComposer.html.md | `EffectComposer` works only with `WebGLRenderer`; `OutputPass` extracts tone mapping and colour-space settings from the renderer. |
| `UnrealBloomPass` docs | https://threejs.org/docs/pages/UnrealBloomPass.html | Bloom needs tone mapping enabled on the renderer. |
| Three.js migration guide | https://github.com/mrdoob/three.js/wiki/Migration-Guide | With post-processing, `OutputPass` must apply tone mapping and sRGB conversion. |
| Independent WebGPU vs WebGL benchmarks | https://3d-asset.com/guides/threejs-webgpurenderer-vs-webglrenderer-benchmark, https://blitzwreck.com/devlog/destruction-cars-why-we-stayed-on-webgl, https://browsergaming.com/guides/webgpu-vs-webgl-performance | For scenes built from many meshes and stock PBR materials, classic `WebGLRenderer` has lower CPU cost per frame and faster first frame. The WebGPURenderer WebGL 2 fallback can be slower than classic WebGL. |
| HUD design research | https://eprints.goldsmiths.ac.uk/id/eprint/39439/1/1187.pdf, https://link.springer.com/chapter/10.1007/978-3-031-92578-8_6, https://www.gamedeveloper.com/production/user-interface-design-in-horizon-chase-a-natural-evolution- | Racing HUDs work best when they show a small number of changing values in the periphery and keep the road clear. |
| Racing game design | https://gamedesign.gg/articles/racing-game-design | Cameras and HUD must be readable at speed. Controls and sliders must change the model, not just the UI. |
| Game UI basics | https://unity.com/blog/video-game-ui-ux-basics | Inputs and outputs first; instant feedback on every input; remove what does not earn its place. |
| Web Audio best practices | https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices | Audio contexts must start from a user gesture. Volume and mute controls are required. |
| Web Audio case study | https://web.dev/case-studies/racer-sound | Sample-based loops are leaner than heavy synthesis on mobile; procedural synthesis is the next best option when no licensed samples exist. |
| Gamepad API | https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API | Poll `navigator.getGamepads()` each frame in the game loop. |

No proprietary artwork, maps, vehicle models, logos or interface layouts from any commercial game were used.

---

## 2. Competing rendering approaches

| Option | Strength | Cost / Risk | Verdict |
|---|---|---|---|
| A. Keep `WebGLRenderer`, add HDR post-processing chain | Mature API; known behaviour on iOS Safari and Android; works with the existing materials, shaders, sky dome and procedural textures | Adds one HDR render target + bloom passes | **Selected** |
| B. Move to `WebGPURenderer` (TSL) | Real WebGPU, MRT, lower GPU overhead on very large scenes | Requires rewriting materials and the custom sky shader in TSL, breaking API changes between releases, no `EffectComposer`, slower fallback path on non-WebGPU devices | Rejected for 1.1 |
| C. Replace Three.js with Babylon.js | Strong built-in pipeline and inspector | Full rewrite of the engine, world managers, physics glue and vehicles; zero gain for the user | Rejected |
| D. Hybrid (WebGPU when present, WebGL otherwise) | Best of both in theory | Two renderers to test and maintain; the WebGL 2 backend of WebGPURenderer is not the classic fast path | Rejected for 1.1; revisit when the TSL pipeline is stable and the fleet is node-material ready |

**Decision:** Option A. It improves image quality (HDR bloom, ACES tone mapping through `OutputPass`, multisampled render target) without risking blank canvases on iPhone Safari or mid-range Android devices.

---

## 3. Selected rendering architecture

```
GameEngine
 ├─ THREE.WebGLRenderer (WebGL2, antialias on Medium+, SRGB output, ACES filmic)
 ├─ RenderPipeline (src/engine/RenderPipeline.ts)
 │    ├─ High / Ultra : EffectComposer(HalfFloat + 4x MSAA target)
 │    │                  RenderPass → UnrealBloomPass → OutputPass
 │    └─ Low / Medium : direct forward render
 ├─ Adaptive resolution controller (resolution scale 1.0 → 0.68)
 ├─ EnvironmentManager (sky dome, stars, sun/hemi lights, fog, rain, time of day)
 ├─ RoadWorldManager / TrafficManager (curved highways)
 └─ OpenWorldBuilder / OpenWorldTraffic / OpenWorldPhysics (7 regions)
```

Key changes in 1.1:

1. **Post-processing chain** on High and Ultra only. Bloom threshold is high (0.86) so only emissive lights, headlights and bright sky rims bloom. Strength is 0.22 on High and 0.36 on Ultra.
2. **Correct tone mapping path.** When the composer is active, `OutputPass` performs ACES tone mapping and sRGB conversion. When it is not, `WebGLRenderer` performs it directly.
3. **Quality changes are applied only when a setting changes.** V1.0 called `renderer.setPixelRatio` and `renderer.setSize` every frame, which forced a canvas backbuffer reset on every frame. This was a clear performance defect and is fixed.
4. **Adaptive resolution.** Every 1.5 s the engine checks the measured FPS. Below 44 FPS it lowers internal resolution by 10 % (to a floor of 68 %). Above 57 FPS it restores 5 % steps. The setting never exceeds the user's chosen resolution scale.
5. **Semi-fixed physics stepping.** Physics updates run in sub-steps of at most 1/120 s (up to 4 sub-steps per frame), so handling does not change with frame rate. Camera interpolation stays on the render dt.
6. **MSAA** is requested on the HDR target for WebGL 2 contexts only.

Effects deliberately **not** claimed or faked: ray tracing, true screen-space reflections, volumetric light shafts, depth of field and motion blur. The wet-road look remains roughness/metalness response plus the existing streak texture.

---

## 4. Vehicle asset strategy

- The runtime catalogue has **73 vehicles** (61 cars, 12 motorcycles). Nothing was removed.
- All vehicles use the procedural builders (`CarBuilder.ts`, `MotorcycleBuilder.ts`, `WheelBuilder.ts`, `VehicleMaterials.ts`) with per-body-style silhouette profiles, paint/rim/decal systems and light behaviour. Procedural building is deterministic per vehicle; this keeps the licence clean and loading fast.
- `/models/audi-r8.glb` is still referenced by `audi_r8` but **is not packaged in this repository**. `VehicleAssetLoader` sends a `HEAD` request, rejects `text/html` responses (the SPA rewrite fallback) and falls back to the procedural R8. No external model is claimed to be installed.
- The supplied R8 FBX/OBJ archive mentioned in the brief was not present in this workspace, so conversion to GLB/KTX2/Meshopt could not be performed. The loader is ready for a drop-in GLB.
- Not delivered in 1.1: a full geometry rebuild of all 73 vehicles. This remains the main art gap (see Known Limitations).

---

## 5. City and environment construction strategy

- The highway modes keep the existing spline road system, curved/elevated road ribbons, tunnels, bridges and traffic.
- **Open-world Lumière City was reworked** in `OpenWorldBuilder.ts`: every city prop is now a multi-part building assembled from four seeded archetypes instead of a single scaled box:
  1. Glass curtain-wall skyscraper: podium, tower, four vertical steel fins, stepped crown, spire and warning beacon.
  2. Concrete office block: podium, two setback tiers, horizontal floor ledges and rooftop plant.
  3. Grand hotel: wide podium, entrance canopy, slim glass tower, illuminated rooftop sign frame.
  4. Residential tower: podium, stepped balcony slabs with warm illuminated strips and roof plant.
- All other regions (Silverstone, Alpine, Azure Coast, Greenwild, Desert, Industrial Harbor) keep their procedural prop sets. They were not rebuilt in this pass.
- Sector streaming (240 m sectors, 5×5 active grid) is unchanged, so the extra detail is built only for the active area.

---

## 6. UI and interaction direction

**Identity: "Horizon Carbon".** A motorsport pit-wall language, distinct from the V1.0 navy/glass website style and from the landing page.

- **Palette:** near-black carbon `#07090C`, graphite panels, signal amber `#F5B53F` (primary), ice cyan `#6FE3EE` (secondary), signal red `#FF4B5C`, green `#3FE0A0`, violet `#A58BFF`.
- **Type:** *Barlow Condensed* for game display and controls, *JetBrains Mono* for telemetry numbers, Manrope for body text, Cormorant Garamond and Space Grotesk stay on the public site.
- **Controls:** `.e11-btn` is a chamfer-cut game control with primary / ice / danger / ghost variants, a light sweep on hover, pressed and disabled states, visible keyboard focus and a 46 px minimum height on coarse pointers. No generic rounded website buttons remain in the rebuilt game screens.
- **Rebuilt from scratch in 1.1:** Loading screen, Main Menu, Mode Select, Career Campaign, Pause menu, Results screen, Driver welcome dialog.
- **Re-skinned through the shared class layer:** Garage, Settings, Challenges, Statistics, How To Play, World Map, Missions, Credits, Orientation dialog, gameplay HUD and mobile controls. Their V1.0 layout and inline styles remain, mapped onto the new palette and control shapes. This is deliberate scope control, not a claim that every screen was redesigned.
- **Gameplay HUD** is unchanged in structure: it still reads live `LiveHudState` only, with speed, gear, RPM, nitro, chassis, score, objective and minimap, plus three HUD themes (`neon`, `sim`, `sport`).

---

## 7. Mobile graphics strategy

- Low quality: no post-processing, no shadows, DPR cap 1, direct render.
- Medium quality: direct render, no MSAA target, DPR cap 1.25, basic shadows if enabled.
- High/Ultra: HDR composer path, DPR caps 1.65/2.
- Adaptive resolution protects the frame rate on all presets.
- The composer is only created when the user first selects High or Ultra, so low-end phones never allocate the HDR targets.
- iOS Safari orientation: `enterLandscapeFullscreen()` still reports honest failure. No fake rotation.

---

## 8. Performance plan

| Mechanism | State in 1.1 |
|---|---|
| Per-frame quality re-apply removed | Done (quality key cache) |
| Adaptive internal resolution | Done |
| Physics sub-stepping for frame-rate independence | Done |
| FPS cap (30/60/120) | Kept |
| Shadow toggles and map type per quality | Kept |
| Post-processing limited to High/Ultra | Done |
| Background tab: engine pauses naturally via `requestAnimationFrame`; loader uses an interval timer so it cannot stall | Done |
| Memory disposal of composer passes | Done in `dispose()` |
| Asset streaming with Draco/KTX2/Meshopt | **Not implemented** — procedural assets have no external geometry/texture payload to compress |
| GPU instancing / batching pass | **Not implemented** — remains a follow-up |

---

## 9. Migration risks

| Risk | Mitigation |
|---|---|
| Losing V1.0 player saves | Storage key `eclarive_save_v1` unchanged; new `saveVersion: "1.1.0"` field is additive; merge with defaults |
| Older `velocity_x_save_v1` saves | Legacy fallback key still read |
| Analytics consent version | `analyticsConsentVersion` updated to `1.1` in memory; no re-consent forced |
| Post-processing failure on an old GPU | Composer only on High/Ultra; direct render path is the default fallback; users can switch to Medium |
| CSS conflicts between old and new systems | New rules live in `src/styles/eclarive11.css`, loaded after `index.css`; legacy classes are overridden, not deleted |
| Rollback | `git checkout v1.0.0-checkpoint` returns the exact pre-1.1 tree |

---

## 10. Reasons behind important decisions

1. **WebGL2 + classic `WebGLRenderer` instead of WebGPU.** Sources show WebGPURenderer is still experimental, has a slower WebGL 2 fallback and breaks API compatibility between releases. The existing game depends on GLSL shaders and stock materials. Reliability on iPhone Safari matters more than a feature the user cannot see on most hardware.
2. **Bloom is subtle and thresholded.** Racing games need crisp road markings and readable signs at speed. Over-bloom destroys readability.
3. **Amber replaces champagne in the game UI, not on the website.** The website is a brand presentation; the game is an instrument panel. They share the crest, the wordmark and the tagline, not the layout.
4. **Rebuild the screens the player uses every session first** (loading, main menu, modes, career, pause, results, welcome). Re-skin the rest with the shared class layer to keep one coherent identity within the available time.
5. **Do not claim features that were not implemented.** The test report lists exactly what was inspected and what was not.
