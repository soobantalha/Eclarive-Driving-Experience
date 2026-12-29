import { getEffectiveVehicleStats, getEstimatedPowerPs } from '../data/vehicles';
import type { UpgradeLevels, VehicleSpec } from '../types/game';
import type { ControlInput } from './VehiclePhysics';
import {
  computePacejkaGripFactor,
  computeSuspensionState,
  FourWheelTelemetry,
} from './physics/PacejkaTire';
const clamp = (x: number, limit: number) => Math.max(-limit, Math.min(limit, x));
const gearLimits = [0.29, 0.43, 0.58, 0.73, 0.88, 1.04];

// SI units. Friction-circle + Pacejka-inspired tire grip curve & 4-wheel suspension telemetry.
export class Dynamics {
  gear = 1;
  shift = 0;
  steer = 0;
  lean = 0;
  pitch = 0;
  roll = 0;
  travel = 0;
  verticalSpeed = 0;
  acceleration = 0;
  distance = 0;
  brakeTempC = 32;
  wheelTelemetry: FourWheelTelemetry = {
    flLoadN: 0,
    frLoadN: 0,
    rlLoadN: 0,
    rrLoadN: 0,
    flTravelM: 0,
    frTravelM: 0,
    rlTravelM: 0,
    rrTravelM: 0,
    antiRollMomentNm: 0,
    weightTransferLongG: 0,
    weightTransferLatG: 0,
    slipAngleRad: 0,
    slipRatio: 0,
    lsdTorqueBiasFront: 0,
    aeroDownforceN: 0,
    brakeTempC: 32,
    brakeHeatGlow: 0,
  };
  step(
    dt: number,
    input: ControlInput,
    car: VehicleSpec,
    upgrades: UpgradeLevels | undefined,
    speed: number,
    grip: number,
    sensitivity: number,
    boost: boolean,
    reverse: boolean,
    grade: number,
    rough = false,
  ) {
    const stats = getEffectiveVehicleStats(car, upgrades);
    const bike = car.kind === 'motorcycle';
    const mass = car.stats.massKg + (bike ? 75 : 0);
    const { wheelbase, height, width } = car.dimensions;
    const v = Math.abs(speed);
    const limit = stats.maxSpeedMps;
    const ratio = v / limit;
    this.shift = Math.max(0, this.shift - dt);
    if (!this.shift) {
      const before = this.gear;
      if (this.gear < 6 && ratio > gearLimits[this.gear - 1] * 0.96) this.gear++;
      else if (this.gear > 1 && ratio < gearLimits[this.gear - 2] * 0.81) this.gear--;
      if (before !== this.gear) this.shift = bike ? 0.045 : 0.065;
    }
    const rpmRatio = Math.max(0.14, Math.min(1, ratio / gearLimits[this.gear - 1]));
    const transfer = clamp((this.acceleration * height * 0.4) / (9.81 * wheelbase), 0.28);
    const driven = bike || car.drivetrain === 'RWD' || car.drivetrain === '2WD' ? 0.72 + transfer : 1.05;
    const drag = 0.28 * (bike ? 0.32 : 0.24 * width * height * 0.85) * v * v;
    const load = 9.81 + (bike ? 0.00018 : 0.00048) * v * v;
    const estSlipAngle = Math.atan2(Math.abs(this.steer) * v * 0.08, Math.max(4.5, v));
    const pacejkaGrip = computePacejkaGripFactor(
      estSlipAngle,
      (mass * load) * 0.25,
      (mass * 9.81) * 0.25,
      grip
    );
    const maxForce = load * pacejkaGrip * (0.88 + 0.42 * stats.handlingGrip);
    const torque = 1 - 0.24 * (rpmRatio - 0.74) ** 2;
    const power =
      getEstimatedPowerPs(car, upgrades) *
      735.5 *
      1.28 *
      torque *
      (boost ? 1.85 : 1) *
      (this.shift ? 0.82 : 1);
    const drive = Math.min(maxForce * driven, stats.accelForce * 0.62 * (boost ? 1.48 : 1), power / (mass * Math.max(v, 7)));
    const braking = Math.min(maxForce, stats.brakeDecel * 0.34);
    const stopping =
      input.handbrake || (input.brake && (speed > 0.05 || !reverse)) || (input.accelerate && speed < -0.05);
    const resistance = 0.11 + drag / mass + (rough ? 1.25 : 0);
    const motor = input.accelerate ? drive : reverse && input.brake ? -Math.min(5, drive) : 0;
    const force = stopping ? -Math.sign(speed) * braking * (input.handbrake ? 0.7 : 1) : motor;
    const free = speed + (force - 9.81 * Math.sin(grade)) * dt;
    let next = Math.sign(free) * Math.max(0, Math.abs(free) - resistance * dt);
    if (stopping && next * speed <= 0) next = 0;
    next = Math.max(
      reverse ? -15 : 0,
      Math.min(next, Math.max(v - dt * 2, limit * (boost ? stats.nitroPower : 1))),
    );
    this.acceleration = (next - speed) / dt;
    const raw =
      Math.abs(input.analogSteer) > 0.05 ? input.analogSteer : Number(input.right) - Number(input.left);
    // Razor-fast steering ramp so directional changes respond immediately on tap or tilt
    this.steer += (clamp(raw * sensitivity, 1) - this.steer) * (1 - Math.exp(-dt * (bike ? 26 : 36)));
    const available = Math.sqrt(Math.max(0, maxForce ** 2 - Math.min(maxForce * 0.62, Math.abs(force)) ** 2));
    // Strong steering authority across all speeds (cars stay agile past 300+ km/h)
    const speedAtten = 1 / (1 + 0.00042 * v * v);
    const angle = this.steer * (bike ? 0.5 : 0.68) * Math.max(0.36, speedAtten);
    let lateral = clamp((v * v * Math.tan(angle)) / wheelbase, Math.max(available, 22.0 * grip));
    if (bike) {
      const target = clamp(Math.atan(lateral / 9.81), stats.maxLeanRad);
      this.lean += (target - this.lean) * (1 - Math.exp(-dt * 12));
      lateral = clamp(9.81 * Math.tan(this.lean), Math.max(available, 20.0 * grip));
    }
    const drift = !bike && input.handbrake && v > 13 && Math.abs(this.steer) > 0.18;
    const yawRate = (-lateral / Math.max(v, 1)) * Math.sign(speed) * (drift ? 1.25 : 1);
    this.pitch += (clamp((this.acceleration * height * 0.009) / wheelbase, 0.085) - this.pitch) * dt * 10;
    this.roll += ((bike ? 0 : (lateral * height * 0.006) / width) - this.roll) * dt * 9;
    this.distance += speed * dt;
    const road =
      (rough ? 0.025 : 0.005) * (Math.sin(this.distance * 0.91) + 0.45 * Math.sin(this.distance * 2.37));
    this.verticalSpeed += ((road - this.travel) * 220 - this.verticalSpeed * 20) * dt;
    this.travel += this.verticalSpeed * dt;
    const isAwd = car.drivetrain === 'AWD' || car.drivetrain === '4WD';
    this.wheelTelemetry = computeSuspensionState(
      mass,
      wheelbase,
      Math.max(0.75, width * 0.91),
      height * 0.42,
      this.acceleration,
      lateral,
      speed,
      bike,
      isAwd,
      this.brakeTempC,
      stopping,
      dt
    );
    this.brakeTempC = this.wheelTelemetry.brakeTempC;
    return {
      speed: next,
      angle,
      lateral,
      yawRate,
      available,
      drift,
      telemetry: { speedRatio: ratio, gear: next < -0.05 ? 0 : this.gear, rpmRatio },
      wheelTelemetry: this.wheelTelemetry,
    };
  }
}
