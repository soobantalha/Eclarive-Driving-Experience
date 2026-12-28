> Baseline documentation from before the reconstruction. See [current results and limitations](RECONSTRUCTION.md) for the active build.

# ÉCLARIVE 1.1 — TESTING REPORT

**Date:** 2026-12-23
**Build:** `npm run build` (`tsc -b && vite build`) — passed with 0 TypeScript errors.
Production bundle sizes: app JS 564 kB (155 kB gzip), three.js 559 kB (143 kB gzip), CSS 44 kB (9.4 kB gzip).

## Environment used for browser checks

- Packaged Chromium browser on the Windows host (desktop), against `vite preview` serving the production build at `http://127.0.0.1:4173`.
- Viewports: 1280 × 720 and a resized 390 × 844 portrait viewport.
- **Not tested:** physical iPhone Safari, Android Chrome, Firefox, Edge, Safari on macOS, tablets, gamepad hardware, tilt sensors, audio output, and touch input. These remain unverified.

## What was checked in the running browser

| Check | Result |
|---|---|
| Loading screen renders with crest, V1.1 tag, progress bar | Pass (seen) |
| Welcome dialog: enter callsign, press Enter, open menu; save created | Pass (seen) |
| Main menu: layout, all eight nav items visible at 1280×720, credits/level display | Pass (seen) |
| Mode Select: seven mode cards, route/time/weather selects | Pass (seen) |
| Endless Highway launch from Mode Select | Pass (seen) — gameplay HUD live: speed, gear, RPM, nitro, chassis, score, objective |
| Pause with Escape, pause dialog buttons visible | Pass (seen) |
| Garage screen opens from Pause: 73 vehicles listed, 3/73 owned, specs panel, camera preset buttons | Pass (seen, DOM + screenshot) |
| Open World Free Roam launch: city scene renders, HUD shows region, road name and minimap | Pass (seen) |
| New multi-part city buildings render in Open World | Pass (seen in screenshot) |
| V1.0 save migration: seeded a save without `saveVersion`, with `credits 98765`, `xp 4000`, `completedLevels [1,2,3]`, old consent version | Pass — credits, XP, levels, medals and consent all retained after reload |
| Console errors | Only `POST /api/analytics → 404`. This is expected on local `vite preview`, where the Vercel serverless function in `api/analytics.ts` is not mounted. No WebGL, React or runtime errors were logged. |
| Portrait 390 × 844 main menu | Layout measured in DOM: last nav item bottom 728 px, footer bottom 832 px, both inside the 844 px viewport. The screenshot tool returned a cropped frame, so visual review on a real phone is still needed. |

## Button and interaction audit matrix

| Screen | Control | Expected action | Tested | Result |
|---|---|---|---|---|
| Welcome | Driver callsign field | Accepts text | Yes | Pass |
| Welcome | ENTER THE COCKPIT / Enter key | Save name, close dialog | Yes | Pass |
| Main menu | START ENGINE / START YOUR ENGINE | Start selected mode or career stage | No (menu nav tested instead) | Not verified |
| Main menu | QUICK DRIVE | Open Mode Select | Yes | Pass |
| Main menu | CAREER / GARAGE / COLLECTION / CHALLENGES / STATISTICS / SETTINGS | Open matching screen | No (individual buttons not clicked) | Not verified |
| Main menu | Profile, credits, fullscreen, brand site, sound, credits buttons | Display or toggle | No | Not verified |
| Mode Select | Mode card click | Select mode | Yes (implicitly) | Pass |
| Mode Select | SELECT / RACE button | Launch mode | Yes (Endless + Open World) | Pass |
| Mode Select | MENU / OPEN CAREER / LAUNCH MODE | Navigate | No | Not verified |
| Mode Select | Route / time / weather selects | Change settings | No | Not verified |
| Career | Chapter rail, stage RACE buttons | Open chapter / start stage | No | Not verified |
| Pause | Escape key | Open pause | Yes | Pass |
| Pause | GARAGE | Open garage | Yes | Pass |
| Pause | Resume, World Map, Missions, Settings, Restart, Main Menu | Actions | No | Not verified |
| Garage | Filter buttons, camera presets, tabs, SELECTED, DRIVE NOW | Actions | No (rendered and visible only) | Not verified |
| Gameplay HUD | Camera cycle, HUD theme, map, settings, pause | Actions | No | Not verified |
| Mobile controls | Touch steering, throttle, brake, nitro | Drive | No touch device | Not verified |

This matrix is partial. A full audit of every control in Section 28 of the brief was **not** completed.

## Known limitations found during this pass

1. **Engine behaviour under hidden tab.** The render loop uses `requestAnimationFrame`, so gameplay pauses when the tab is hidden. The loading screen was changed to an interval timer so it always completes.
2. **Analytics 404 in local preview.** `/api/analytics` exists only on Vercel. Local preview logs a 404 for that endpoint.
3. **Legacy-styled screens.** Garage, Settings, Challenges, Statistics, How To Play, World Map, Missions, Credits and HUD keep their V1.0 internal markup with a new theme layer. They are coherent in colour and controls but were not rebuilt screen by screen.
4. **No external GLB model installed.** The R8 uses the procedural fallback.
