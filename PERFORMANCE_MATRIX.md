# ÉCLARIVE — PERFORMANCE MATRIX & QUALITY TIERS

**Date:** 2026-12-29

---

## 1. Configured Adaptive Quality Tiers (`RenderPipeline.ts` & `GameEngine.ts`)

| Tier | Post-Processing Chain | Bloom | `CinemaSpeedShader` | Shadows | DPR Cap | Target Device Class |
|---|---|---|---|---|---|---|
| `low` | Direct forward render (disabled) | Off | Off | Off | `1.0` | Budget / older phones & integrated GPUs |
| `medium` | Direct forward render (disabled) | Off | Off | Optional | `1.25` | Mainstream mobile phones & tablets |
| `high` | `EffectComposer` (HalfFloat) → `UnrealBloomPass` → `CinemaSpeedShader` → `OutputPass` | `0.28` / `0.78` | Active (`settings.speedLines`) | Enabled | `1.65` | High-end mobile & laptops |
| `ultra` | `EffectComposer` (HalfFloat) → `UnrealBloomPass` → `CinemaSpeedShader` → `OutputPass` | `0.42` / `0.74` | Active (`settings.speedLines`) | Enabled | `2.0` | Desktop discrete GPUs |

**Adaptive Resolution Controller:** Every `1.5 s`, if measured FPS drops below `0.74 × fpsLimit`, internal resolution nudges down toward `0.68×`. Above `0.98 × fpsLimit`, it recovers `+0.05×` toward `1.0×`. When `adaptiveScale < 0.85`, post-processing steps down to `medium` direct render automatically.

---

## 2. Measured Performance Results

| Target | Resolution | Quality | Actual Renderer | Measured FPS | Median Frame | p95 Frame | JS Heap | Tested Status |
|---|---|---|---|---:|---:|---:|---:|---|
| Desktop — Rivals Sunset | `1280×720` | `high`/`ultra` | SwiftShader (CPU software) | 1.3 FPS | 900.0 ms | 950.3 ms | 61 MB | Measured (software GL) |
| Desktop — Open World | `1280×720` | `high`/`ultra` | SwiftShader (CPU software) | 1.7 FPS | 583.3 ms | 599.9 ms | 50 MB | Measured (software GL) |
| Desktop — Night Rain | `1280×720` | `high`/`ultra` | SwiftShader (CPU software) | 2.0 FPS | 516.7 ms | 533.4 ms | 50 MB | Measured (software GL) |
| Mobile Landscape | `844×390` | `medium` | SwiftShader (CPU software) | 3.0 FPS | 316.7 ms | 433.4 ms | 57 MB | Emulated viewport only |
| Discrete GPU Desktop | `1920×1080` | `ultra` | **Not tested** | — | — | — | — | **Untested** |
| Physical iPhone Safari | `390×844` / `844×390` | `medium`/`low` | **Not tested** | — | — | — | — | **Untested** |
| Physical Android Chrome | `412×915` / `915×412` | `medium`/`low` | **Not tested** | — | — | — | — | **Untested** |

---

## 3. Active Optimizations
- Fixed `120 Hz` physics substepping (`≤ 1/120 s`), decoupled from render FPS.
- `O(1)` `SpatialHashGrid` for traffic headway neighbor queries in `TrafficManager.ts`.
- Pooled traffic rigs (`34`), sprites (`72`), instanced skid quads (`120`), taillight ribbon buffers (`18×2`), spray points (`64`), and highway chunks (`18`).
- `Scenery.ts` static geometry batching & GPU vertex wind shader (`0` CPU loops per tree).
- `EffectComposer` allocated lazily only when High/Ultra is active; `dispose()` cleans up passes, VFX, open-world materials, and textures.
- `Document.hidden` pause guard skips rendering while tab is backgrounded.
