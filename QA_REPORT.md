# ÉCLARIVE — QA & VERIFICATION REPORT

**Date:** 2026-12-29  
**Checkpoint Tag:** `pre-aaa-upgrade` (`fbe4e99`)  
**Build Artifact:** `dist/assets/index-B49hxAjl.js` (`644.46 kB`, built in `6.10 s`)

---

## 1. Automated Unit, Integration & Build Tests

| Suite | Command | Result | Key Metrics |
|---|---|---|---|
| Physics & Alignments | `npm test` (`tools/test.mjs`) | **PASS** | 73 vehicles, 6 alignments, 30/60/120 Hz determinism, `Velox V10 Apex` dry stop `23.88 m` vs wet stop `36.51 m`, lean/reverse/hill-hold/grade |
| Horizon Rivals & Steering | `node tools/test-rivals.mjs` | **PASS** | All 4 routes (`legendary` < `rookie`); `3.6 m` lane snap `0.367 s` @ 120 / 180 / 300 km/h |
| AAA Subsystems | `node tools/test-aaa.mjs` | **PASS** | `PacejkaPeak=1.000`, `BrakeTemp=327C`, `PoissonPts=40` (min distance guaranteed), `SpatialHashGrid` hits, `ReplayBuffer` 300-frame cap & `0.35×` interpolation, `PIDController` steady-state error **`-0.0068 m`** |
| Consent Migration | `test-consent-migration.mjs` (bundled `useGameStore.ts`) | **PASS** | All 6 cases (poisoned `1.1-opt-in` restored, `1.0` preserved, explicit opt-out locked, re-enable cleared, new user `pending`, legacy key migrated) |
| Keyword Matrix Integrity | `node tools/generate-keyword-matrix.mjs` | **PASS** | Exact **1,010** contiguous rows (`1..1010`), all **24** sections verbatim (`IMPLEMENT: 359`, `DEFER: 300`, `OPTIONAL: 127`, `NOT_APPLICABLE: 113`, `MAP_TO_EQUIVALENT: 89`, `BLOCKED: 22`) |
| TypeScript & Production Build | `npm run build` (`tsc -b && vite build`) | **PASS** | 0 TS errors, 1,671 modules bundled cleanly |

---

## 2. Browser Functional & Visual QA (`tools/verify-aaa.mjs`, Headless Chrome 159)

| Check | Status | Actual Output |
|---|---|---|
| Zero uncaught runtime errors (`pageErrors`) | **PASS** | `pageErrors: []` |
| Console 404 errors during `vite dev` | **DEFECT (minor/dev-only)** | `18` HTTP `404` console messages (exact URLs were not logged by `verify-aaa.mjs`; likely unserved `/api/analytics` POSTs on plain `vite dev` without Vercel serverless proxy and/or optional model probes) |
| All 8 modes boot & advance distance | **PASS** | `horizon_rivals` (`dist: 26`, still in countdown at capture), `endless_mountain` (`163 km/h`), `open_world` (`116 km/h`, `Lumière City`), `night_drive` (`193 km/h`, `Rain`), `career` (`129 km/h`), `time_attack` (`129 km/h`), `high_speed` (`129 km/h`), `zen` (`134 km/h`) |
| Camera cycling (`KeyC`) | **PASS** | `Chase Cam -> Close Rear` |
| Replay slow-mo toggle (`KeyR`) | **PASS** | Toggled without page errors (visual orbit replay verified only via code path + unit test) |
| Pause (`Escape`) | **PASS** | `pauseWorks: true` |
| Mobile portrait horizontal overflow (`390×844`) | **PASS** | `mobilePortraitOverflow: false` |

### Visual Screenshot Inspection Results
All 8 screenshots in `scratch/aaa-shots/` were visually inspected:
- `01_landing.png`: Clean typography & CTAs; **defect:** 4 plain rectangular towers behind hero car on flat plane.
- `02_rivals_sunset.png`: **Strong pass** — god-rays, Rayleigh/Mie sunset glow, wet road reflection, skyline windows, crisp Horizon Rivals `P3/4` HUD & countdown lights.
- `03_alpine_mountains.png`: **Pass** — sculpted vertex-colored snowline peaks, drifting fBm clouds, tunnel arch ahead; minor note: foreground pine cones remain basic.
- `04_openworld.png`: **Pass** — Lumière City roundabout, GPS minimap, multi-part buildings, clear road contact.
- `05_night_rain.png`: **Pass w/ tuning note** — rain particles, night emissives, tunnel & `181 km/h` HUD clean; road surface renders slightly pale/salmon under night ambient bounce.
- `06_mobile_portrait.png`: **Pass** — crisp mobile landing, zero overflow.
- `07_mobile_landscape.png`: **Pass** — compact `844×390` Horizon Rivals HUD, readable buttons, zero clipping.
- `08_garage.png`: **Defect (known procedural asset limit)** — `Velox V10 Apex` dark side-blade rectangle looks stuck out on door side; translucent canopy reveals blocky seats.

---

## 3. Defects & Untested Areas

1. **Defect D1 (High — Visual Realism):** Procedural `CarBuilder.ts` side-blade geometry and canopy transparency (`08_garage.png`).
2. **Defect D2 (Medium — Lighting Balance):** Night rain asphalt appears overly pale/salmon (`05_night_rain.png`).
3. **Defect D3 (Medium — Hero Stage):** `01_landing.png` backdrop uses 4 simple tower blocks.
4. **Defect D4 (Low — Dev Console Hygiene):** `18` HTTP `404` console responses under `vite dev` — verify URLs against `/api/analytics` and optional `/models/*` probes; confirm 0 unexpected 404s on deployed Vercel origin.
5. **Untested Devices & Scenarios:** Physical iPhone Safari, physical Android Chrome, discrete desktop GPU FPS, actual Web Audio acoustic listening test, multi-hour memory leak soak test, WebGL context-loss recovery test, and live Google Sheets write verification from production `fbe4e99`.
