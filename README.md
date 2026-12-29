# ÉCLARIVE 1.1 — Beyond Every Horizon

**Developer:** Sooban Talha Technologies
**Website** [?CLARIVE](https://eclarive.vercel.app)
**Email:** soobantalhatechnologies@gmail.com
**Version:** 1.1.0

---

**Playable reconstruction in progress.** See [current scope, setup, evidence and limitations](RECONSTRUCTION.md). Earlier release reports describe the baseline.

## Overview

ÉCLARIVE is a browser-based 3D driving game built with React 18, TypeScript, Vite, Zustand and Three.js (WebGL2). Version 1.1 brings a new "Horizon Carbon" game interface, an HDR post-processing pipeline with adaptive resolution, fixed 120 Hz vehicle stepping, multi-part city architecture in the open world, and a safe save migration from 1.0.

## Content preserved and present in 1.1

- **73 vehicles** in the runtime catalogue: 61 cars and 12 motorcycles across supercar, hypercar, sports, luxury, off-road and seven motorcycle categories.
- **Seven driving modes:** Career Chapters, Endless Highway, Open World Free Roam, Time Attack, High Speed Challenge, Zen Cruise and Night Drive.
- **Career campaign:** 10 chapters, 50 levels with medals, rewards and unlock rules.
- **Seven open-world regions:** Lumière City, Silverstone Suburbs, Alpine Frontier, Azure Coast, Greenwild Forests, Desert Expanse and Industrial Harbor.
- **Ten highway environments:** Metropolitan, Night City, Coastal, Mountain, Desert, Forest, Rainy, Luxury Boulevard, Industrial and Sunrise.
- **Five cameras:** Cockpit / Rider, Chase, Close Rear, Hood / Nose, Cinematic.
- **Garage:** 12 paint finishes, 5 rim designs, 5 decals, 5 upgrade tracks (Engine, Tires, Brakes, Handling, Nitro), camera presets and 3D showroom.
- **Player saves:** callsign-only profile, credits, XP, unlocks, upgrades, medals, records and settings. V1.0 saves migrate automatically.
- **Analytics:** optional, privacy-first, via `api/analytics.ts` and `Code.gs` with Vercel server-side secrets.

## What is new in 1.1 / 1.2 Engineering Pass

1. **Eight game modes** including **Horizon Rivals** (local AI point-to-point competition with 4 routes, 4 personalities, 4 difficulties, duels & championships, and tuned PID lane controller).
2. **AAA Engine Subsystems (WebGL2):**
   - `src/engine/physics/PacejkaTire.ts` — Pacejka-inspired Magic Formula grip curve, load transfer, anti-roll moment, Ackermann front steering pivots, aero downforce, brake rotor thermal glow, and visual chassis dent.
   - `src/engine/terrain/ProceduralNoise.ts` — deterministic Perlin/fBm/ridged/Voronoi/domain-warped noise, slope estimation, and Poisson disk sampling powering sculpted alpine snowline peaks and `24×24` biome-splat open-world sectors.
   - `src/engine/EnvironmentManager.ts` — Rayleigh + Mie sky scattering shader, drifting fBm clouds, additive golden-hour god rays, and animated Fresnel ocean/lake shader + GPU wind-sway foliage (`OpenWorldBuilder.ts`).
   - `src/engine/vfx/VehicleVFXManager.ts` — instanced persistent tire skid marks, twin taillight ribbon trails, and pooled spray/dust particles.
   - `src/engine/RenderPipeline.ts` — HDR `EffectComposer` → `UnrealBloomPass` → `CinemaSpeedShader` → `OutputPass` (ACES) on High/Ultra; direct forward render on Low/Medium.
   - `src/engine/SpatialHashGrid.ts`, `src/engine/ai/PIDController.ts`, `src/engine/ReplayBuffer.ts` (`KeyR` `0.35×` slow-mo replay), and surface-aware/Doppler Web Audio (`src/audio/AudioManager.ts`).
3. **Engineering Deliverables:** See [`REALISM_AUDIT.md`](./REALISM_AUDIT.md), [`KEYWORD_APPLICABILITY_MATRIX.csv`](./KEYWORD_APPLICABILITY_MATRIX.csv) (all 1,010 Appendix A terms), [`ASSET_INVENTORY.md`](./ASSET_INVENTORY.md), [`RENDERER_BENCHMARK.md`](./RENDERER_BENCHMARK.md), [`VEHICLE_PHYSICS_REPORT.md`](./VEHICLE_PHYSICS_REPORT.md), [`WORLD_AND_ROAD_DATA_REPORT.md`](./WORLD_AND_ROAD_DATA_REPORT.md), [`PERFORMANCE_MATRIX.md`](./PERFORMANCE_MATRIX.md), and [`QA_REPORT.md`](./QA_REPORT.md).

## Verification Commands

```bash
npm test                               # 73 vehicles, 6 alignments, determinism, wet stop, lean/grade
node tools/test-rivals.mjs             # Horizon Rivals AI & 0.367s lane snap checks
node tools/test-aaa.mjs                # Pacejka, Ackermann, noise, Poisson, SpatialHash, Replay, PID
node tools/generate-keyword-matrix.mjs # Regenerates 1,010-row KEYWORD_APPLICABILITY_MATRIX.csv
npm run build                          # TypeScript check + production Vite build
```

> Local browser benchmark (`node tools/verify-aaa.mjs`) expects Vite running on `http://127.0.0.1:5181` and Playwright in `qa-local/`.

## External vehicle model

Run `npm run import:r8` to convert the matching supplied KeyShot OBJ from Downloads. Development uses the local-only model with standard rims and no decals. Public builds use the concept body unless a separately cleared GLB with the expected wheel rig is supplied. See [vehicle inventory](vehicle-inventory.json).

## Local development

```bash
npm install
npm run dev       # Vite dev server
npm run build     # TypeScript check + production build
npm run preview   # Serve dist/
```

## Deployment (Vercel)

- `vercel.json` rewrites all non-`/api/` routes to `index.html`, so the client router handles `/`, `/play`, `/about`, `/contact`, `/privacy`, `/terms` and `/accessibility`.
- Server-only environment variables (see `.env.example`): `ANALYTICS_ENABLED`, `GOOGLE_APPS_SCRIPT_URL`, `ANALYTICS_SHARED_SECRET`. Never prefix these with `VITE_`.
- `api/analytics.ts` runs as a Vercel serverless function. `Code.gs` is the matching Google Apps Script receiver. See `GOOGLE_SHEETS_SETUP.md`.

## Known limitations

- The 73 garage entries retain concept models. One local R8 import has been tested.
- WebGPU is not used. The game runs on WebGL2 with ACES tone mapping and controlled bloom. No ray tracing or screen-space reflections are claimed.
- Garage, Settings, Challenges, Statistics, World Map and other secondary screens use the V1.0 layout with the new 1.1 theme layer.
- Mobile checks were done with browser emulation only, not on physical iOS or Android hardware.
- Draco, Meshopt and KTX2 compression are not implemented.

## Rollback

The clean Git checkpoint before the current work was `2aa3246`.
