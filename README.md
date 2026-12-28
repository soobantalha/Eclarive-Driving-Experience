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

## What is new in 1.1

1. **New game interface system** (`src/styles/eclarive11.css`): chamfer-cut game controls, a carbon/amber/ice palette, Barlow Condensed and JetBrains Mono typography, and a screen layout built for driving games.
2. **Rebuilt screens:** loading, main menu, mode select, career campaign, pause, results and driver welcome.
3. **Rendering pipeline** (`src/engine/RenderPipeline.ts`): single-sample HDR render target, `UnrealBloomPass` and `OutputPass` on High/Ultra; direct forward render on Low/Medium.
4. **Performance fix:** quality settings only apply on change. V1.0 re-applied pixel ratio every frame.
5. **Adaptive resolution** between 100 % and 68 % of the selected render scale to hold frame rate.
6. **Fixed vehicle physics stepping** (≤ 1/120 s sub-steps) for frame-rate-independent handling.
7. **Open-world city architecture:** four seeded multi-part building archetypes replace single boxes in Lumière City.
8. **Version 1.1 identity** across metadata, title, Open Graph, loading, credits, legal pages, footer and about page. The official crest is unchanged.

See [`VERSION_1_1_RESEARCH_AND_TECHNICAL_DECISIONS.md`](./VERSION_1_1_RESEARCH_AND_TECHNICAL_DECISIONS.md), [`TESTING_REPORT.md`](./TESTING_REPORT.md), [`MIGRATION_V1.1.md`](./MIGRATION_V1.1.md) and [`ASSET_LICENSING_MANIFEST.md`](./ASSET_LICENSING_MANIFEST.md).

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
