import * as THREE from 'three';
import { getEffectiveVehicleStats } from '../data/vehicles';
import { CameraMode, UpgradeLevels, VehicleSpec } from '../types/game';
import { ROAD_HALF_DRIVE_WIDTH, RoadSample } from './RoadWorldManager';
import { PlayerVehicleRig } from './VehicleBuilder';

export interface ControlInput {
  accelerate: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
  nitro: boolean;
  analogSteer: number;
}

export const CAMERA_LABELS: Record<CameraMode, string> = {
  0: 'Cockpit / Rider',
  1: 'Chase Cam',
  2: 'Close Rear',
  3: 'Hood / Nose',
  4: 'Cinematic',
};

export class VehiclePhysics {
  public x = 1.8;
  public vx = 0;
  public speedMps = 0;
  public yaw = 0;
  public roll = 0;
  public leanRad = 0;
  public pitch = 0;
  public suspensionY = 0;
  public wheelSpinAngle = 0;
  public frontSteerAngle = 0;

  public nitro = 100;
  public nitroActive = false;
  public isDrifting = false;
  public isBraking = false;
  public integrity = 100;
  public invulnTimer = 0;

  private bouncePhase = 0;
  private shakeIntensity = 0;
  private currentFov = 62;
  private camPos = new THREE.Vector3(1.8, 1.4, 2);
  private camTarget = new THREE.Vector3(1.8, 1.1, -24);

  public reset() {
    this.x = 1.8;
    this.vx = 0;
    this.speedMps = 19;
    this.yaw = 0;
    this.roll = 0;
    this.leanRad = 0;
    this.pitch = 0;
    this.suspensionY = 0;
    this.wheelSpinAngle = 0;
    this.frontSteerAngle = 0;
    this.nitro = 100;
    this.nitroActive = false;
    this.isDrifting = false;
    this.isBraking = false;
    this.integrity = 100;
    this.invulnTimer = 0;
    this.shakeIntensity = 0;
    this.camPos.set(1.8, 1.5, 4);
    this.camTarget.set(1.8, 1.1, -24);
  }

  public triggerShake(amount: number) {
    this.shakeIntensity = Math.max(this.shakeIntensity, amount);
  }

  public update(
    dt: number,
    input: ControlInput,
    vehicle: VehicleSpec,
    upgrades: UpgradeLevels | undefined,
    sensitivity: number,
    roadGripMult: number,
    isDemoMode: boolean
  ) {
    const stats = getEffectiveVehicleStats(vehicle, upgrades);
    const isMoto = vehicle.kind === 'motorcycle';
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    let steerInput = input.analogSteer;
    if (Math.abs(steerInput) < 0.05) {
      steerInput = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    }

    let accelInput = input.accelerate ? 1 : 0;
    let brakeInput = input.brake ? 1 : 0;
    let handbrake = input.handbrake;
    let wantNitro = input.nitro;

    if (isDemoMode) {
      accelInput = this.speedMps < 46 ? 1 : 0.25;
      brakeInput = 0;
      handbrake = false;
      wantNitro = false;
      steerInput = Math.sin(performance.now() * 0.00055) * 0.28;
    }

    if (wantNitro && this.nitro > 4 && accelInput > 0) {
      this.nitroActive = true;
      const drainRate = 100 / stats.nitroDuration;
      this.nitro = Math.max(0, this.nitro - drainRate * dt);
    } else {
      this.nitroActive = false;
      const speedBonus = this.speedMps > 25 ? 3.5 : 1.5;
      this.nitro = Math.min(100, this.nitro + speedBonus * stats.nitroRecharge * dt);
    }

    const topSpeed = this.nitroActive ? stats.maxSpeedMps * stats.nitroPower : stats.maxSpeedMps;
    const speedRatio = THREE.MathUtils.clamp(this.speedMps / topSpeed, 0, 1.15);

    if (accelInput > 0) {
      const powerCurve = Math.max(0.18, 1 - Math.pow(speedRatio, isMoto ? 1.45 : 1.58));
      const boostMult = this.nitroActive ? 1.82 : 1.0;
      this.speedMps += stats.accelForce * powerCurve * boostMult * dt;
    } else {
      const drag = (isMoto ? 4.8 : 4.1) + 0.0018 * this.speedMps * this.speedMps;
      this.speedMps = Math.max(0, this.speedMps - drag * dt);
    }

    this.isBraking = brakeInput > 0 || handbrake;
    if (brakeInput > 0) {
      this.speedMps = Math.max(0, this.speedMps - stats.brakeDecel * roadGripMult * dt);
    }

    this.isDrifting = !isMoto && handbrake && this.speedMps > 16 && Math.abs(steerInput) > 0.15;
    if (handbrake && this.speedMps > 5) {
      this.speedMps = Math.max(0, this.speedMps - stats.brakeDecel * 0.42 * dt);
    }

    this.speedMps = THREE.MathUtils.clamp(this.speedMps, 0, stats.maxSpeedMps * 1.38);

    // Category-differentiated steering response
    const speedFactor = THREE.MathUtils.clamp(this.speedMps / 14, 0.22, 1.0);
    const highSpeedStability = 1.0 - THREE.MathUtils.clamp((this.speedMps - 55) / 90, 0, 0.25);
    const driftTurnBoost = this.isDrifting ? 1.32 : 1.0;
    const motoAgility = isMoto ? 1.16 : 1.0;

    const lateralTargetSpeed =
      steerInput *
      14.5 *
      stats.handlingGrip *
      sensitivity *
      speedFactor *
      highSpeedStability *
      driftTurnBoost *
      motoAgility *
      roadGripMult;

    const lateralResponsiveness = this.isDrifting
      ? 5.2
      : (isMoto ? 13.5 : 11.2) * stats.handlingGrip;
    this.vx = THREE.MathUtils.lerp(this.vx, lateralTargetSpeed, Math.min(1, dt * lateralResponsiveness));
    this.x += this.vx * dt;

    const maxLat = ROAD_HALF_DRIVE_WIDTH - vehicle.dimensions.width * 0.5;
    if (this.x < -maxLat) {
      this.x = -maxLat;
      this.vx = Math.abs(this.vx) * 0.35;
      this.speedMps *= 0.96;
      this.triggerShake(0.16);
    } else if (this.x > maxLat) {
      this.x = maxLat;
      this.vx = -Math.abs(this.vx) * 0.35;
      this.speedMps *= 0.96;
      this.triggerShake(0.16);
    }

    const targetYaw = -this.vx * (this.isDrifting ? 0.032 : isMoto ? 0.014 : 0.017);
    const targetRoll = isMoto ? 0 : -this.vx * 0.013;
    const targetLean = isMoto
      ? THREE.MathUtils.clamp(-this.vx * 0.044, -stats.maxLeanRad, stats.maxLeanRad)
      : 0;
    const targetPitch =
      this.isBraking && this.speedMps > 4
        ? isMoto
          ? -0.055
          : -0.04
        : accelInput > 0
          ? this.nitroActive
            ? isMoto
              ? 0.065
              : 0.045
            : 0.022
          : 0;

    this.yaw = THREE.MathUtils.lerp(this.yaw, targetYaw, Math.min(1, dt * 10));
    this.roll = THREE.MathUtils.lerp(this.roll, targetRoll, Math.min(1, dt * 9));
    this.leanRad = THREE.MathUtils.lerp(this.leanRad, targetLean, Math.min(1, dt * 9.5));
    this.pitch = THREE.MathUtils.lerp(this.pitch, targetPitch, Math.min(1, dt * 8));
    this.frontSteerAngle = THREE.MathUtils.lerp(
      this.frontSteerAngle,
      -steerInput * (isMoto ? 0.24 : 0.32),
      Math.min(1, dt * 12)
    );

    this.bouncePhase += dt * (4 + this.speedMps * 0.35);
    this.suspensionY = Math.sin(this.bouncePhase) * Math.min(0.022, this.speedMps * 0.00042);

    this.wheelSpinAngle -= (this.speedMps / Math.max(0.28, vehicle.dimensions.wheelRadius)) * dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.6);

    return {
      speedRatio: THREE.MathUtils.clamp(this.speedMps / stats.maxSpeedMps, 0, 1.35),
      gear: Math.min(6, Math.max(1, Math.ceil((this.speedMps / stats.maxSpeedMps) * 6))),
      rpmRatio: THREE.MathUtils.clamp(((this.speedMps % 16) / 16) * 0.65 + speedRatio * 0.35, 0.14, 1.0),
    };
  }

  public updateCamera(
    camera: THREE.PerspectiveCamera,
    dt: number,
    mode: CameraMode,
    speedMps: number,
    vehicle: VehicleSpec,
    rig: PlayerVehicleRig | null,
    aheadRoad: RoadSample,
    currentRoadYaw: number,
    isDemoMode: boolean,
    camOptions?: { baseFov?: number; shakeEnabled?: boolean }
  ) {
    const isMoto = vehicle.kind === 'motorcycle';
    const speedNorm = THREE.MathUtils.clamp(speedMps / 95, 0, 1.2);
    const shakeOn = camOptions?.shakeEnabled ?? true;
    const subtleShake = shakeOn
      ? this.shakeIntensity + (speedNorm > 0.72 ? (speedNorm - 0.72) * 0.028 : 0)
      : 0;
    const sx = (Math.random() - 0.5) * subtleShake;
    const sy = (Math.random() - 0.5) * subtleShake * 0.65;
    const fovBias = (camOptions?.baseFov ?? 64) - 64;

    let targetCamX = this.x * 0.88;
    let targetCamY = isMoto ? 2.15 : 2.95;
    let targetCamZ = isMoto ? 5.1 : 7.2;
    let lookX = aheadRoad.x * 0.55 + this.x * 0.9;
    let lookY = aheadRoad.y * 0.5 + (isMoto ? 1.05 : 1.25);
    let lookZ = -22;
    let targetFov = 62 + speedNorm * 13 + (this.nitroActive ? 7 : 0);

    if (isDemoMode) {
      const t = performance.now() * 0.00028;
      targetCamX = this.x + 2.6 + Math.sin(t) * 1.45;
      targetCamY = isMoto ? 1.42 : 1.72 + Math.cos(t * 0.8) * 0.22;
      targetCamZ = isMoto ? 4.4 : 5.8;
      lookX = this.x;
      lookY = isMoto ? 0.65 : 0.72;
      lookZ = -2.2;
      targetFov = 50;
    } else if (mode === 0 && rig) {
      // First-Person Cockpit / Rider Cam (Primary)
      const anchor = rig.cockpitCameraAnchor;
      const leanShiftX = isMoto ? -Math.sin(this.leanRad) * anchor.y * 0.65 : 0;
      const leanDropY = isMoto ? -(1 - Math.cos(this.leanRad)) * anchor.y * 0.45 : 0;
      targetCamX = this.x + anchor.x + leanShiftX;
      targetCamY = anchor.y + this.suspensionY * 0.4 + leanDropY;
      targetCamZ = anchor.z;
      lookX = aheadRoad.x * 0.75 + this.x + Math.sin(-currentRoadYaw - this.yaw) * 18;
      lookY = aheadRoad.y * 0.65 + anchor.y - 0.08;
      lookZ = -28;
      targetFov = (isMoto ? 72 : 66) + speedNorm * 14 + (this.nitroActive ? 8 : 0);
    } else if (mode === 2) {
      // Close Rear Cam
      targetCamX = this.x * 0.94;
      targetCamY = isMoto ? 1.52 : 1.95;
      targetCamZ = isMoto ? 3.2 : 4.9;
      lookZ = -22;
      targetFov = 66 + speedNorm * 14 + (this.nitroActive ? 7 : 0);
    } else if (mode === 3 && rig) {
      // Hood / Nose Cam
      const anchor = rig.hoodCameraAnchor;
      targetCamX = this.x + anchor.x;
      targetCamY = anchor.y;
      targetCamZ = anchor.z;
      lookX = aheadRoad.x * 0.75 + this.x + Math.sin(-currentRoadYaw - this.yaw) * 20;
      lookY = aheadRoad.y * 0.65 + 1.05;
      lookZ = -30;
      targetFov = 68 + speedNorm * 15 + (this.nitroActive ? 8 : 0);
    } else if (mode === 4) {
      // Far Cinematic Cam
      targetCamX = this.x * 0.74 + Math.sin(performance.now() * 0.0004) * 1.4;
      targetCamY = isMoto ? 3.3 : 4.2;
      targetCamZ = isMoto ? 7.4 : 10.2;
      lookZ = -18;
      targetFov = 58 + speedNorm * 12;
    }

    const isFirstPerson = (mode === 0 || mode === 3) && !isDemoMode;
    const followRate = isFirstPerson ? 1 : Math.min(1, dt * 11);
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetCamX, followRate) + (isFirstPerson ? sx * 0.25 : sx);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCamY, followRate) + (isFirstPerson ? sy * 0.25 : sy);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, followRate);

    this.camTarget.x = THREE.MathUtils.lerp(this.camTarget.x, lookX, isFirstPerson ? Math.min(1, dt * 14) : Math.min(1, dt * 10));
    this.camTarget.y = THREE.MathUtils.lerp(this.camTarget.y, lookY, Math.min(1, dt * 10));
    this.camTarget.z = lookZ;

    this.currentFov = THREE.MathUtils.lerp(
      this.currentFov,
      THREE.MathUtils.clamp(targetFov + fovBias, 48, 100),
      Math.min(1, dt * 6)
    );
    camera.fov = this.currentFov;
    camera.updateProjectionMatrix();

    camera.lookAt(this.camTarget);
    if (mode === 0 && isMoto && !isDemoMode) {
      camera.rotation.z += this.leanRad * 0.35;
    } else if (!isFirstPerson) {
      camera.rotation.z += -this.vx * 0.004;
    }
  }
}
