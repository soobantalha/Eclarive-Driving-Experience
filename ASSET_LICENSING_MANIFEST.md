> Baseline documentation from before the reconstruction. See [current results and limitations](RECONSTRUCTION.md) for the active build.

# ÉCLARIVE 1.1 — ASSET LICENSING MANIFEST

## Included assets (repository)

| Asset | Path | Origin | Licence / status |
|---|---|---|---|
| ÉCLARIVE crest / logo | `public/eclarive-logo.png` | Official ÉCLARIVE artwork by Sooban Talha Technologies | Proprietary — unchanged in 1.1 |
| App icon | `public/eclarive-icon-512.png`, `public/favicon.svg`, `public/icon-512.svg` | Sooban Talha Technologies | Proprietary |
| Open Graph image | `public/og-share.png`, `public/og-share.svg` | Sooban Talha Technologies | Proprietary |
| Vehicle geometry (73 vehicles) | Generated at runtime by `src/engine/vehicles/*` | Original procedural code | No third-party model data |
| City, terrain, road, sky, textures | Generated at runtime by `src/engine/OpenWorldBuilder.ts`, `RoadWorldManager.ts`, `EnvironmentManager.ts`, `ProceduralTextures.ts` | Original procedural code | No third-party map or asset data |
| Engine, UI and ambience audio | Synthesised at runtime by `src/audio/AudioManager.ts` | Original procedural code | No recorded samples used |
| Landing page hero scene | `src/components/site/HeroScene3D.tsx` | Original procedural code | — |

## Fonts (loaded from Google Fonts, SIL Open Font License 1.1)

| Font | Usage |
|---|---|
| Barlow Condensed (500–800) | Game display, controls, headings (new in 1.1) |
| JetBrains Mono (500, 700) | Telemetry numbers and chips (new in 1.1) |
| Manrope (400–800) | Body text |
| Space Grotesk (500–700) | Legacy UI and site headings |
| Cormorant Garamond (500, 600) | Public site editorial headings |

## Third-party code

| Package | Version | Licence |
|---|---|---|
| react / react-dom | ^18.3.1 | MIT |
| three | ^0.170.0 | MIT |
| zustand | ^5.0.2 | MIT |
| lucide-react | ^0.468.0 | ISC |
| vite, @vitejs/plugin-react, typescript | dev dependencies | MIT / Apache-2.0 |

## External vehicle model status

- `src/data/vehicles.ts` references `/models/audi-r8.glb` for the `audi_r8` entry.
- **No GLB file is present in `public/models/` in this repository.** The game uses the original procedural Audi R8 model.
- `VehicleAssetLoader` checks the `Content-Type` of the response and rejects HTML fallbacks, so a missing file never produces a broken model.
- If a licensed `audi-r8.glb` is added to `public/models/`, the loader will use it and keep its original materials.

## Not included

- No models, textures, maps, logos, audio recordings or interface artwork from GTA VI, Forza, Gran Turismo, Assetto Corsa, Need for Speed or any other commercial title.
- No recordings for engine profiles. Engine differentiation remains procedural (V10, V8, hyper, EV, GT, inline-four, twin, triple profiles in `AudioManager.ts`).
