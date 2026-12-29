# ÉCLARIVE — VEHICLE PHYSICS & HANDLING REPORT

**Date:** 2026-12-29  
**Source Modules:** `src/engine/Dynamics.ts`, `src/engine/physics/PacejkaTire.ts`, `src/engine/VehiclePhysics.ts`, `src/engine/openworld/OpenWorldPhysics.ts`, `src/engine/vehicles/CarBuilder.ts`, `src/engine/rivals/RivalAIController.ts`

---

## 1. Architecture Overview

Physics simulation is **decoupled from rendering** and runs in fixed sub-steps of **`dt = 1/120 s` (120 Hz)** inside `GameEngine.ts`. Same input produces **bit-identical** output at 30 Hz, 60 Hz, and 120 Hz (`assert.deepEqual` verified in `tools/test.mjs` across all 73 vehicles).

> **Calibration Honesty:** All vehicle mass, torque, tire, spring-rate, and aero parameters are **gameplay-calibrated engineering estimates** grounded in browser drivability — **not** licensed OEM telemetry or full multi-body Pacejka '96/MF-Tyre test rigs.

---

## 2. Implemented Physical Subsystems

1. **Pacejka-Inspired Tire Grip Curve (`PacejkaTire.ts`)**
   - Magic Formula evaluation: $F(\alpha) = D \sin(C \arctan(B\alpha - E(B\alpha - \arctan(B\alpha))))$ with baseline dry coefficients `B=9.2, C=1.48, D=1.0, E=-0.35`, `loadSensitivity=0.018/kN`.
   - Load-sensitive normal grip scaled dynamically by surface grip (`roadGripMult` from weather: dry, fog, rain).
   - Combined with a **friction-circle** constraint sharing total tire budget between longitudinal drive/brake force and lateral cornering force.
2. **4-Wheel Load Transfer, Spring/Damper & Anti-Roll Bar (`computeSuspensionState`)**
   - Computes per-wheel loads (`flLoadN`, `frLoadN`, `rlLoadN`, `rrLoadN`), raycast-equivalent suspension travel (`maxTravel = 0.11 m` cars, `0.13 m` bikes), spring rates (`38,000 N/m` cars, `19,500 N/m` bikes), anti-roll bar transfer bias (`0.35`), slip angle, slip ratio, AWD torque bias (`0.20–0.48`), and aerodynamic downforce (`0.62·v²` cars, `0.14·v²` bikes).
3. **Ackermann Steering Geometry (`computeAckermannAngles`)**
   - Front wheel pivots in `CarBuilder.ts` turn the **inner wheel sharper than the outer wheel** using true wheelbase and track width (`atan(L / (R ± W/2))`).
4. **Brake Rotor Thermal Glow & Chassis Impact Dent**
   - `brakeTempC` heats up under braking proportional to speed and cools via airflow (`32°C–860°C`); `brakeHeatGlow` drives per-car cloned emissive rotor glow (`#FF5A1F`) without contaminating other cars.
   - `setChassisDent` applies subtle bounded mesh compression proportional to chassis integrity damage.
5. **Fast, Critically-Damped Lateral Steering**
   - Steering ramp (`36/s` cars, `26/s` bikes) and velocity damping execute a full `3.6 m` lane change cleanly without reversal jolt or snapping.
6. **Separate Motorcycle Lean Dynamics**
   - Motorcycles compute physical lean angle (`atan(a_lat / 9.81)` clamped to `maxLeanRad`), keep chassis `roll === 0`, and apply rider-lean camera banking separately from car dynamics.
7. **PID AI Lane Controller (`PIDController.ts` → `RivalAIController.ts`)**
   - Tuned discrete PID with anti-windup and derivative low-pass filtering: `kp=0.76, ki=0.012, kd=0.18, integralClamp=0.5`.
   - Initial test caught `-0.0536 m` overshoot at `ki=0.04`; retuning reduced steady-state error to **`-0.0068 m` (`6.8 mm`)**.

---

## 3. Verified Test Measurements

### `npm test` (`tools/test.mjs` — 73 vehicles, 6 alignments)
- **Result:** `Passed 73 vehicles and 6 alignments` · `Passed lean, reverse, hill hold and grade checks`
- **Starter `Velox V10 Apex` (`velox_v10`):**
  - Dry (`grip = 1.0`): `0–100 km/h = 1.675 s`, `10 s max = 88.76 m/s`, `100–0 stop = 23.88 m`
  - Low grip / Wet (`grip = 0.65`): `0–100 km/h = 2.583 s`, `10 s max = 83.75 m/s`, `100–0 stop = 36.51 m` (`+52.9%` longer stop!)
- **Determinism:** `30 Hz === 60 Hz === 120 Hz` exact deep equality across all 73 vehicles.
- **Bike check:** `rider.lean > 0`, `lateral.yawRate < 0`, `rider.roll === 0`.
- **Grade / Hill hold / Reverse:** Brake holds `0` on `-4%` slope; reverse moves backward; uphill speed < downhill speed.

### `node tools/test-rivals.mjs` (AI Competition & Lane Response)
- `metropolitan_showdown` (`scurve`, `grip=1`): Legendary `43.7 s` vs Rookie `45.0 s`
- `azure_coast_sprint` (`coastal_bend`, `grip=1`): Legendary `49.4 s` vs Rookie `53.8 s`
- `alpine_apex` (`alpine`, `grip=1`): Legendary `46.6 s` vs Rookie `49.0 s`
- `midnight_express` (`scurve`, `grip=0.72`): Legendary `52.3 s` vs Rookie `56.2 s`
- **Lane snap (`3.6 m`):** `120 km/h → 0.367 s` (`x=3.79 m`), `180 km/h → 0.367 s` (`x=3.80 m`), `300 km/h → 0.367 s` (`x=3.80 m`).

### `node tools/test-aaa.mjs`
- `PacejkaPeak = 1.000`, `BrakeTemp = 327 C` (after 3 s heavy braking), `PoissonPts = 40`, `PIDErr = -0.0068 m`.

---

## 4. Deferred Physics Items
- Manual clutch / H-pattern shifting, toggleable ABS / ESC / Traction Control, tire wear & thermal grip fade, brake pad fade, soft-body mesh deformation, and per-wheel independent raycasts over stepped curbs.
