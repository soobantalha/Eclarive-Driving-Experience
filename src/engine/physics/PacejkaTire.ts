/**
 * ÉCLARIVE — Calibrated Pacejka-inspired Tire, Ackermann Steering & Suspension Model
 *
 * NOTE (Engineering Honesty):
 * This is a real-time browser approximation informed by the Pacejka '89/'96 Magic Formula,
 * static/dynamic load transfer, anti-roll bars, and Ackermann steering geometry.
 * Coefficients are gameplay-tuned estimates — not licensed OEM tire test data.
 */

export interface PacejkaParams {
  B: number; // Stiffness factor
  C: number; // Shape factor
  D: number; // Peak grip coefficient scale
  E: number; // Curvature factor
  loadSensitivity: number; // Friction drop per kN above nominal
}

export const DEFAULT_PACEJKA_DRY: PacejkaParams = {
  B: 9.2,
  C: 1.48,
  D: 1.0,
  E: -0.35,
  loadSensitivity: 0.018,
};

export interface AckermannAngles {
  innerRad: number;
  outerRad: number;
  leftRad: number;
  rightRad: number;
}

export interface FourWheelTelemetry {
  flLoadN: number;
  frLoadN: number;
  rlLoadN: number;
  rrLoadN: number;
  flTravelM: number;
  frTravelM: number;
  rlTravelM: number;
  rrTravelM: number;
  antiRollMomentNm: number;
  weightTransferLongG: number;
  weightTransferLatG: number;
  slipAngleRad: number;
  slipRatio: number;
  lsdTorqueBiasFront: number;
  aeroDownforceN: number;
  brakeTempC: number;
  brakeHeatGlow: number; // 0..1 visual rotor emission factor
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Evaluates normalized Pacejka Magic Formula force factor in [-1, 1] scaled by D.
 * Input `slip` is slip angle in radians or slip ratio in [-1, 1].
 */
export function evaluatePacejka(slip: number, params: PacejkaParams = DEFAULT_PACEJKA_DRY): number {
  const bx = params.B * slip;
  return params.D * Math.sin(params.C * Math.atan(bx - params.E * (bx - Math.atan(bx))));
}

/**
 * Load-sensitive effective friction multiplier using Pacejka stiffness/shape response.
 * Returns a deterministic multiplier in [0.62, 1.18] safe for fixed-step dynamics.
 */
export function computePacejkaGripFactor(
  slipAngleRad: number,
  normalLoadN: number,
  nominalLoadN: number,
  surfaceGrip: number,
  params: PacejkaParams = DEFAULT_PACEJKA_DRY
): number {
  const loadDeltaKn = (normalLoadN - nominalLoadN) * 0.001;
  const loadSens = clamp(1 - loadDeltaKn * params.loadSensitivity, 0.78, 1.12);
  const absSlip = Math.min(0.45, Math.abs(slipAngleRad));
  // Smooth baseline traction at zero slip plus Pacejka curve envelope under lateral load
  const peakNorm = Math.max(0.01, evaluatePacejka(0.16, params));
  const curveFactor = absSlip < 0.01 ? 1.0 : clamp(evaluatePacejka(Math.max(0.08, absSlip), params) / peakNorm, 0.76, 1.1);
  return clamp(surfaceGrip * loadSens * curveFactor, 0.35, 1.25);
}

/**
 * True Ackermann steering geometry: inner front wheel turns sharper than outer front wheel
 * so both front wheel perpendicular axes intersect near the rear axle center line.
 */
export function computeAckermannAngles(
  centerSteerRad: number,
  wheelbaseM: number,
  trackWidthM: number
): AckermannAngles {
  if (Math.abs(centerSteerRad) < 1e-4) {
    return { innerRad: 0, outerRad: 0, leftRad: 0, rightRad: 0 };
  }
  const safeSteer = clamp(centerSteerRad, -0.78, 0.78);
  const turnRadius = wheelbaseM / Math.tan(Math.abs(safeSteer));
  const halfTrack = trackWidthM * 0.5;
  const inner = Math.atan(wheelbaseM / Math.max(0.4, turnRadius - halfTrack));
  const outer = Math.atan(wheelbaseM / (turnRadius + halfTrack));
  const sign = Math.sign(safeSteer);
  const innerRad = sign * inner;
  const outerRad = sign * outer;
  // Positive steer angle turns left (+Y yaw convention matched with CarBuilder pivots)
  if (sign > 0) {
    return { innerRad, outerRad, leftRad: innerRad, rightRad: outerRad };
  }
  return { innerRad, outerRad, leftRad: outerRad, rightRad: innerRad };
}

/**
 * Computes per-wheel vertical loads, raycast-equivalent suspension travel, anti-roll moment,
 * LSD torque split bias, and aerodynamic downforce from current motion state.
 */
export function computeSuspensionState(
  massKg: number,
  wheelbaseM: number,
  trackWidthM: number,
  cgHeightM: number,
  longAccelMps2: number,
  latAccelMps2: number,
  speedMps: number,
  isBike: boolean,
  isAwd: boolean,
  prevBrakeTempC: number,
  braking: boolean,
  dt: number
): FourWheelTelemetry {
  const g = 9.81;
  const weightN = massKg * g;
  const aeroDownforceN = (isBike ? 0.14 : 0.62) * speedMps * speedMps;
  const totalVerticalN = weightN + aeroDownforceN;

  // Longitudinal & lateral weight transfer
  const longTransferN = clamp((massKg * longAccelMps2 * cgHeightM) / Math.max(1.2, wheelbaseM), -weightN * 0.32, weightN * 0.32);
  const latTransferN = isBike ? 0 : clamp((massKg * latAccelMps2 * cgHeightM) / Math.max(0.8, trackWidthM), -weightN * 0.34, weightN * 0.34);

  // Anti-roll bar shifts part of roll stiffness to outer wheels to limit chassis roll
  const springRateNm = isBike ? 19500 : 38000;
  const antiRollBias = isBike ? 0 : 0.35;
  const arbMomentNm = Math.abs(latAccelMps2) * massKg * cgHeightM * antiRollBias;

  const frontBase = totalVerticalN * 0.48 - longTransferN;
  const rearBase = totalVerticalN * 0.52 + longTransferN;
  const halfLatFront = latTransferN * (0.52 + antiRollBias * 0.15);
  const halfLatRear = latTransferN * (0.48 - antiRollBias * 0.15);

  const flLoadN = Math.max(0, frontBase * 0.5 + halfLatFront);
  const frLoadN = Math.max(0, frontBase * 0.5 - halfLatFront);
  const rlLoadN = Math.max(0, rearBase * 0.5 + halfLatRear);
  const rrLoadN = Math.max(0, rearBase * 0.5 - halfLatRear);

  const maxTravel = isBike ? 0.13 : 0.11;
  const restCorner = weightN * 0.25;
  const toTravel = (load: number) => clamp((load - restCorner) / springRateNm, -maxTravel, maxTravel);

  const slipAngleRad = Math.atan2(latAccelMps2 * 0.032, Math.max(4.5, Math.abs(speedMps)));
  const slipRatio = clamp(longAccelMps2 / Math.max(6.0, Math.abs(speedMps) + 5.0), -0.45, 0.45);
  const lsdTorqueBiasFront = isAwd ? clamp(0.32 - (longAccelMps2 / g) * 0.08, 0.2, 0.48) : 0;

  // Brake rotor heating (C) under active braking & airflow cooling
  const ambientC = 32;
  const heatIn = braking && Math.abs(speedMps) > 4 ? (140 + Math.abs(speedMps) * 2.8) * dt : 0;
  const cooling = ((prevBrakeTempC - ambientC) * (0.28 + Math.abs(speedMps) * 0.012)) * dt;
  const brakeTempC = clamp(prevBrakeTempC + heatIn - cooling, ambientC, 860);
  const brakeHeatGlow = clamp((brakeTempC - 260) / 480, 0, 1);

  return {
    flLoadN,
    frLoadN,
    rlLoadN,
    rrLoadN,
    flTravelM: toTravel(flLoadN),
    frTravelM: toTravel(frLoadN),
    rlTravelM: toTravel(rlLoadN),
    rrTravelM: toTravel(rrLoadN),
    antiRollMomentNm: arbMomentNm,
    weightTransferLongG: longAccelMps2 / g,
    weightTransferLatG: latAccelMps2 / g,
    slipAngleRad,
    slipRatio,
    lsdTorqueBiasFront,
    aeroDownforceN,
    brakeTempC,
    brakeHeatGlow,
  };
}
