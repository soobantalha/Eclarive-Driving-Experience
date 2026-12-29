# ÉCLARIVE — ASSET INVENTORY & PROVENANCE

**Date:** 2026-12-29  
**Policy:** Zero unauthorized model rips, zero unverified OEM trademark claims in public builds, zero paid assets purchased.

---

## 1. Runtime Vehicle Catalogue (73 Entries)

| Category | Count | Asset Type | Runtime Builder | Quality Status | Provenance / License |
|---|---:|---|---|---|---|
| Cars (Supercar, Hypercar, Sports, Luxury, Off-Road/SUV) | 61 | **Procedural** (extruded chassis, lathe wheels, rotors, calipers, lights, simplified interior) | `src/engine/vehicles/CarBuilder.ts`, `WheelBuilder.ts`, `VehicleMaterials.ts` | Concept / Prototype (validated dimensions & wheels via `npm test`; **not** photogrammetry or CAD) | Original code by Sooban Talha Technologies (no third-party mesh data) |
| Motorcycles (Superbike, Sport, Naked, Touring, Adventure, Café, Sport-Tour) | 12 | **Procedural** (two-wheel frame, fairing, swingarm, forks, seat, handlebars) | `src/engine/vehicles/MotorcycleBuilder.ts`, `WheelBuilder.ts` | Concept / Prototype (validated lean physics & proportions via `npm test`) | Original code by Sooban Talha Technologies |
| **Total Playable Fleet** | **73** | **Procedural** | `src/engine/VehicleBuilder.ts` | Playable, clearly labelled procedural | Clean IP; no OEM badges claimed |

### Local-Only Reference Archive (`vehicle-inventory.json`)
- An external `r8` archive (`r8.obj`, `r8.fbx`, `r8.dwg`, `r8.3ds`, `r8.skp`, `r8.stl`, `r8.bip`, `r8.mtl`, `r8.textures.rar` — 72,202 triangles converted locally) exists in `vehicle-inventory.json` metadata with **`rights: "Unknown. Local preview only"`**.
- **Not shipped** in `public/models/` in this repository. Public builds run the original fictional starter vehicle **`Velox V10 Apex`** (`velox_v10`).
- `VehicleAssetLoader.ts` checks HTTP `Content-Type` and skips missing or HTML-fallback responses cleanly so no broken mesh ever loads.

---

## 2. Textures & PBR Maps

| Texture / Map | Source | Type / Size | Color Space / Sampling | License |
|---|---|---|---|---|
| `roadMap`, `roadRoughnessMap`, `wetRoadRoughnessMap` | `src/engine/ProceduralTextures.ts` | Runtime `CanvasTexture` | sRGB albedo / linear roughness, mipmaps, max anisotropy (`16` measured in Chrome) | Original procedural |
| `buildingDayMap`, `buildingEmissiveMap` | `src/engine/ProceduralTextures.ts` | Runtime `CanvasTexture` | sRGB, tiled emissive night windows | Original procedural |
| `carbonMap`, `cockpitDashMap`, `gantrySignMap` | `src/engine/ProceduralTextures.ts` | Runtime `CanvasTexture` | sRGB weave/UI maps | Original procedural |
| `glowSpriteMap`, `smokeSpriteMap` | `src/engine/ProceduralTextures.ts` | Runtime radial `CanvasTexture` | sRGB sprite billboards | Original procedural |
| Studio HDR Env Map | `getStudioEnvMap()` (`PMREMGenerator`) | `1024×512` equirectangular canvas → PMREM | Filtered IBL cubemap | Original procedural |
| Brand Graphics | `public/eclarive-logo.png`, `eclarive-icon-512.png`, `og-share.png`, `favicon.svg` | Static PNG/SVG | Official crest & Open Graph | Proprietary — Sooban Talha Technologies |
| Mode & World Art Cards | `public/art/*.jpg` (12 files: 7 mode cards, 5 world cards) | Static JPEG thumbnails | UI cards only (not 3D scene textures) | Supplied project artwork |

---

## 3. Audio Assets

| Audio Element | Source | Samples? | License |
|---|---|---|---|
| Engine synths (7 profiles: `v10`, `v8`, `hyper`, `ev`, `gt`, `inline4`, `twin`, `triple`) | `src/audio/AudioManager.ts` (Web Audio API oscillators + filters) | None — 100% real-time synthesis | Original code |
| Tire roll / skid / surface filter (`asphalt`, `wet`, `gravel`, `grass`) | White-noise buffer + bandpass filter | None — procedural | Original code |
| Doppler near-miss, gear-shift pop, collision, UI clicks, achievement chime | Procedural oscillators + noise | None — procedural | Original code |
| External recordings / FMOD / Wwise banks | **None shipped** | — | — |

---

## 4. Fonts & Third-Party Libraries

- **Fonts (Google Fonts, SIL OFL 1.1):** Barlow Condensed, JetBrains Mono, Manrope, Space Grotesk, Cormorant Garamond.
- **NPM Runtime Packages:** `react` / `react-dom` 18.3.1 (MIT), `three` 0.170.0 (MIT), `zustand` 5.1.0 (MIT), `lucide-react` 0.468.0 (ISC).
- **Dev Tools:** `typescript` 5.9.3 (Apache-2.0), `vite` 6.4.6 (MIT), `esbuild` (MIT), `playwright-core` in `qa-local/` (Apache-2.0, local QA only).

---

## 5. Missing Assets Required for True Photorealism

To move from procedural concept quality to photorealistic presentation:
1. Licensed hero car GLBs (CC0 / commercial rights verified, clean quads, separated wheel/steering/door rigs, interior cabin, PBR texture sets packed to KTX2/WebP + Draco/Meshopt).
2. Licensed PBR surface scan packs (dry/wet/cracked asphalt, concrete, gravel, rock, bark — e.g. Poly Haven / ambientCG CC0).
3. Properly licensed recorded multi-RPM engine loop banks (if moving beyond procedural Web Audio synthesis).
4. Optional real-world GIS/DEM data **with** verified ODbL/commercial attribution if non-fictional cities are ever desired.
