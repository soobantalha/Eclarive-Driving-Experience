# ÉCLARIVE — REALISM AUDIT

**Project:** ÉCLARIVE (`C:\Users\Sooban Talha\Desktop\ECLARIVE`)  
**Version:** 1.1.0 / Schema `1.2.0` (checkpoint tag `pre-aaa-upgrade` → commit `fbe4e99`)  
**Date:** 2026-12-29  
**Stack:** React 18.3.1, TypeScript 5.9.3, Vite 6.4.6, Zustand 5.1.0, Three.js `0.170.0` (WebGL2)

---

## 1. Executive Reality Check

ÉCLARIVE is a **playable 3D browser driving game** with 8 modes, 73 procedural vehicles (61 cars, 12 motorcycles), 7 fictional open-world regions, 10 highway environments, and local AI racing (*Horizon Rivals*). It is **not** a photorealistic Unreal Engine 5 / scanned-asset simulator.

This audit separates **what actually runs in code today**, **what was genuinely upgraded in this milestone**, and **what remains an honest gap** pending licensed 3D/audio/GIS assets or future WebGPU migration.

## 2. Implemented & Verified Systems (Current Build)

| Subsystem | Owner Files | What Actually Runs | Verified Evidence |
|---|---|---|---|
| **Vehicle Physics & Handling** | `src/engine/Dynamics.ts`, `src/engine/physics/PacejkaTire.ts`, `src/engine/VehiclePhysics.ts`, `src/engine/openworld/OpenWorldPhysics.ts` | Fixed 120 Hz substepping; friction-circle + Pacejka-inspired tire grip curve (`B=9.2, C=1.48, D=1.0, E=-0.35`, load-sensitive); slip angle & ratio; longitudinal/lateral weight transfer; anti-roll moment; AWD/RWD torque bias; aero drag & downforce; Ackermann front steering pivots; brake rotor thermal heating & emissive glow; visual chassis impact dent scale; separate motorcycle lean physics. | `npm test` (73 vehicles, 30/60/120 Hz determinism, lean/reverse/hill/grade); `tools/test-aaa.mjs` (`PacejkaPeak=1.000`, `BrakeTemp=327C`); `tools/test-rivals.mjs` (`0.367s` lane snap @ 120/180/300 km/h). |
| **Procedural Terrain & Roads** | `src/engine/terrain/ProceduralNoise.ts`, `src/engine/openworld/OpenWorldBuilder.ts`, `src/engine/RoadWorldManager.ts`, `src/engine/Alignment.ts` | Deterministic Perlin gradient noise, fBm, ridged multifractal, Worley/Voronoi cellular distance, domain-warped fBm, slope estimator, Bridson-style Poisson disk sampler. Sculpted vertex-colored snowline alpine peaks. `24×24` per-sector Open World heightfields with slope/height/biome vertex splatting. 18 pooled highway spline chunks (`frustumCulled = false` on deformed ribbons), tunnels, bridges, roundabouts, A* road graph. | `tools/test-aaa.mjs` (`PoissonPts=40`, slope exact); `03_alpine_mountains.png`, `04_openworld.png`. |
| **Lighting, Sky & Water Shaders** | `src/engine/EnvironmentManager.ts`, `src/engine/ProceduralTextures.ts`, `src/engine/openworld/OpenWorldBuilder.ts` | Equirectangular PMREM golden-hour HDR env map; Rayleigh + Henyey-Greenstein Mie sun-halo sky shader; 4-octave drifting fBm clouds; additive golden-hour god-ray shafts; dynamic `HemisphereLight` ground-bounce sync; animated dual-wave Fresnel ocean/lake `ShaderMaterial`; GPU vertex-sway wind shader (`onBeforeCompile`) on foliage; wet asphalt puddle roughness shader. | `02_rivals_sunset.png`, `03_alpine_mountains.png`, `04_openworld.png`, `05_night_rain.png`. |
| **VFX & Post-Processing** | `src/engine/vfx/VehicleVFXManager.ts`, `src/engine/RenderPipeline.ts`, `src/engine/TrafficManager.ts` | Pooled `InstancedMesh` tire skid marks (120 slots), twin additive taillight ribbon trails (18 segments), pooled spray/smoke/dust points (64 slots), nitro flames, traffic smoke/spark bursts. High/Ultra: `EffectComposer` (`HalfFloatType`) → `UnrealBloomPass` → `CinemaSpeedShader` (restrained edge radial blur, minimal chroma, vignette) → `OutputPass` (ACES). Low/Medium: direct forward render. | `tools/verify-aaa.mjs` (SwiftShader: High/Ultra vs Medium forward render measured). |
| **Audio, Spatial Hash, PID AI & Replay** | `src/audio/AudioManager.ts`, `src/engine/SpatialHashGrid.ts`, `src/engine/rivals/RivalAIController.ts`, `src/engine/ReplayBuffer.ts`, `src/engine/GameEngine.ts` | Native Web Audio multi-oscillator engine synth (7 profiles), gear-shift pop, surface-aware tire roll filter (`asphalt`, `wet`, `gravel`, `grass`), Doppler pass-by near-miss shift, wind noise. O(1) `SpatialHashGrid` integrated into `TrafficManager`. Anti-windup `PIDController` (`kp=0.76, ki=0.012, kd=0.18`) in `RivalAIController`. 300-frame `ReplayBuffer` with `KeyR` `0.35×` slow-mo playback (non-destructive). | `tools/test-aaa.mjs` (`PIDErr=-0.0068m`, ring cap 300); `tools/test-rivals.mjs`; `tools/verify-aaa.mjs`. |

## 3. Honest Visual & Realism Gaps (Observed in Real Screenshots)

Inspecting `01_landing.png` through `08_garage.png` revealed the following concrete gaps:

1. **Hero & Fleet Vehicle Geometry (`08_garage.png`, `01_landing.png`) — #1 Realism Gap:**
   - All 73 runtime vehicles are **procedural extrusions** (`CarBuilder.ts`, `MotorcycleBuilder.ts`), **not** scanned or CAD-authored hero cars.
   - Visually visible defect in `08_garage.png`: the dark side-blade rectangle on the door side of `Velox V10 Apex` protrudes starkly; the transparent canopy reveals blocky interior seat prisms; the rear deck silhouette reads like a beveled concept box rather than contoured automotive sheet metal.
2. **Landing Hero Backdrop (`01_landing.png`):**
   - Four tall flat-faced tower blocks stand behind the hero car on a smooth flat ground plane. Needs architectural podiums, wet-ground depth cues, and tighter camera framing.
3. **Night Rain Asphalt Exposure (`05_night_rain.png`):**
   - Wet asphalt under bright city night emissives and sky bounce renders overly pale/salmon-tinted rather than dark obsidian specular asphalt reflecting warm/cool pools.
4. **Foreground Alpine Foliage (`03_alpine_mountains.png`):**
   - Roadside pine trees on the highway remain simple single cones rather than multi-tier branched trees or instanced needle cards.
5. **Road Surface Cross-Slope & Micro-Wear:**
   - Centerline elevation & curves are smooth, but road banking/camber/crown, potholes, cracked decals, sidewalks, and curbs are deferred.
6. **Hardware/Licensed Technologies Not Present:**
   - No photogrammetry/LiDAR vehicle scans, no Blender-rigged articulated doors/wipers/driver IK, no real-world GIS/OSM maps, no FMOD/Wwise SDKs, no DXR ray tracing, no DLSS/FSR/XeSS/FrameGen, no KTX2/Basis/Draco transcoding.
7. **Unverified Physical Mobile Hardware:**
   - Testing in this session used headless Chromium (`SwiftShader` software WebGL2) + viewport emulation (`390×844`, `844×390`). Physical iPhone Safari and Android Chrome frame rates and touch ergonomics remain untested.

## 4. Recommended Next Milestones (Highest ROI)

1. **Licensed Hero GLB Pipeline:** Source 3–5 legally cleared, CC/commercial-licensed GLB hero cars (with proper wheels, interiors, PBR maps, Draco/KTX2 optimization) before attempting to scale to 73 high-detail assets.
2. **CarBuilder Side-Blade & Canopy Polish:** Fix the protruding door side-blade geometry and darken/tint interior greenhouse glass opacity in `CarBuilder.ts` for cleaner silhouette on fallback procedural cars.
3. **Night Wet-Asphalt Color Balance:** Tune `night_city` `hemiLight.groundColor` and `roadMat` specular/diffuse darkness so wet night asphalt reads obsidian with crisp reflections instead of pale salmon.
4. **Landing Hero Stage Upgrade:** Replace the 4 backdrop boxes behind `HeroScene3D` with an architectural curved studio pavilion / mountain horizon matching the garage lighting quality.
5. **Physical Device Profiling:** Test Low/Medium/High presets on real iOS Safari and Android Chrome devices.
