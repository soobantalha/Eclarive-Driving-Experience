# ÉCLARIVE — RENDERER BENCHMARK & BACKEND DECISION

**Date:** 2026-12-29  
**Test Tool:** `tools/verify-aaa.mjs` (Playwright `playwright-core` + Headless Chrome 159)

---

## 1. Test Environment

| Property | Measured Value |
|---|---|
| OS | Windows (x64) |
| Browser | `HeadlessChrome/159.0.0.0` |
| WebGL2 Vendor | `Google Inc. (Google)` |
| WebGL2 Renderer | `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` *(software rasterizer — not discrete GPU)* |
| `EXT_color_buffer_float` | `true` |
| `navigator.gpu` (WebGPU API exposed) | `true` |
| Max Texture Anisotropy | `16` |
| Production Bundle (`vite build`) | `dist/index.html` 2.69 kB · CSS 92.12 kB (gz 17.47 kB) · `react_vendor` 142.39 kB (gz 45.82 kB) · `three` 561.20 kB (gz 144.06 kB) · `index` 644.46 kB (gz 184.33 kB) |
| Build Time | `6.10 s` |
| Landing Load Time (`domContentLoaded` + 2.2s settle) | `3,558 ms` |
| `/play` Boot Time (callsign submit + engine mount) | `14,662 ms` *(includes SwiftShader shader compile)* |

---

## 2. Measured Scene Frame-Time Results (Software SwiftShader)

> **Important:** SwiftShader renders WebGL2 purely on CPU cores. Absolute FPS values below are **much lower than real GPUs**, but the **relative ratios** accurately show post-processing & shader cost differences.

| Scene / Preset | Viewport | Pipeline Path | Samples | Avg FPS | Median (ms) | p95 (ms) | JS Heap (MB) |
|---|---|---|---:|---:|---:|---:|---:|
| Horizon Rivals — Sunset (`metropolitan_showdown`, god-rays + HDR bloom + `CinemaSpeedShader`) | `1280×720` | `EffectComposer` (HalfFloat) → `UnrealBloomPass` → `CinemaSpeedShader` → `OutputPass` | 7 | **1.3** | 900.0 | 950.3 | 61 |
| Open World — Lumière City (`24×24` heightfields, wind sway, Fresnel water shader) | `1280×720` | `EffectComposer` (HalfFloat) → `UnrealBloomPass` → `CinemaSpeedShader` → `OutputPass` | 7 | **1.7** | 583.3 | 599.9 | 50 |
| Night City Rain (wet asphalt shader, rain particles, taillights, HDR bloom) | `1280×720` | `EffectComposer` (HalfFloat) → `UnrealBloomPass` → `CinemaSpeedShader` → `OutputPass` | 7 | **2.0** | 516.7 | 533.4 | 50 |
| Mobile Landscape — Horizon Rivals (`medium`) | `844×390` | Direct forward `WebGLRenderer.render()` (no `EffectComposer`) | 7 | **3.0** | 316.7 | 433.4 | 57 |

**Key Measurement Takeaway:** Switching from `High/Ultra` HDR post-processing to `Medium` direct forward render delivered **2.3× faster** frame time on SwiftShader (`900 ms → 316.7 ms` median) while keeping JS heap under `61 MB`.

---

## 3. Backend Evaluation Matrix

| Candidate | Pros | Risks / Blockers in Current Repo | Decision |
|---|---|---|---|
| **Three.js `0.170.0` `WebGLRenderer` (WebGL2)** *(active)* | Stable across Chrome, Firefox, iOS Safari, Android; full compatibility with `onBeforeCompile` wet-asphalt & wind shaders, `ShaderMaterial` sky/water, `EffectComposer`, and procedural materials; `EXT_color_buffer_float` supported; fast boot. | No compute shaders, no MDI, no native ray tracing, no DLSS/FSR/XeSS. | **KEEP (selected)** |
| **Three.js `0.170.0` `WebGPURenderer`** | Native WebGPU path on supporting browsers; future TSL node shaders & compute particles. | Experimental in r170; breaks `EffectComposer`, `ShaderPass`, `onBeforeCompile` wet/wind hooks, and custom GLSL `ShaderMaterial` sky/ocean; WebGL2 fallback can run slower than classic `WebGLRenderer`; iOS Safari support still maturing. | **DEFER** until Three.js r180+ TSL matures & hero GLB fleet replaces procedural meshes |
| **Babylon.js (WebGPU/WebGL2)** | Strong inspector & built-in node pipeline. | Full rewrite of 25+ engine files, physics glue, rival AI, open world, and 73 vehicle builders with zero asset-quality gain on procedural cars. | **REJECT** (migration cost unjustified) |

---

## 4. Known Renderer & Shader Limitations

- **No hardware ray tracing, Lumen, or Virtual Shadow Maps** (unsupported in WebGL2).
- **No true screen-space reflections (SSR) or planar puddle mirror cameras** — wet asphalt uses PMREM HDR cubemap reflection + procedural puddle roughness modulation (`applyWetAsphaltShader`).
- **No MSAA inside the HalfFloat `EffectComposer` target** (`samples: 0`) to preserve mobile/ANGLE compatibility.
- **No hardware GPU benchmark run** in this environment; real discrete-GPU and mobile-GPU FPS numbers still need measurement outside headless SwiftShader.
- **Prior `tools/benchmark.mjs` note:** `tools/benchmark.mjs` targets an optional local `/local-models/r8.glb` that is not shipped in `public/`; therefore `tools/verify-aaa.mjs` was used to benchmark the actual live ÉCLARIVE scenes.
