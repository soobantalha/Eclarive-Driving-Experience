import { Dynamics } from './Dynamics';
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
  public brakeHeatGlow = 0;
  public chassisDent = 0;
  public slipAngleRad = 0;
  public aeroDownforceN = 0;

  private dynamics = new Dynamics();
  private shakeIntensity = 0;
  private currentFov = 62;
  private camBank = 0;
  private camPos = new THREE.Vector3(1.8, 1.4, 2);
  private camTarget = new THREE.Vector3(1.8, 1.1, -24);

  public reset() {
    this.x = 1.8;
    this.vx = 0;
    this.speedMps = 32;
    this.yaw = 0;
    this.roll = 0;
    this.leanRad = 0;
    this.pitch = 0;
    this.suspensionY = 0;
    this.wheelSpinAngle = 0;
    this.frontSteerAngle = 0;
    this.dynamics = new Dynamics();
    this.nitro = 100;
    this.nitroActive = false;
    this.isDrifting = false;
    this.isBraking = false;
    this.integrity = 100;
    this.invulnTimer = 0;
    this.brakeHeatGlow = 0;
    this.chassisDent = 0;
    this.slipAngleRad = 0;
    this.aeroDownforceN = 0;
    this.shakeIntensity = 0;
    this.camBank = 0;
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
    isDemoMode: boolean,
    grade = 0,
  ) {
    const stats = getEffectiveVehicleStats(vehicle, upgrades);

    const d = this.dynamics;
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (isDemoMode)
      input = {
        accelerate: this.speedMps < 32,
        brake: false,
        handbrake: false,
        left: false,
        right: false,
        nitro: false,
        analogSteer: 0,
      };
    this.nitroActive = input.nitro && input.accelerate && this.nitro > (this.nitroActive ? 0 : 5);
    this.nitro = Math.max(
      0,
      Math.min(
        100,
        this.nitro + dt * (this.nitroActive ? -100 / stats.nitroDuration : 3.5 * stats.nitroRecharge),
      ),
    );
    this.isBraking = input.brake || input.handbrake;
    const motion = d.step(
      dt,
      input,
      vehicle,
      upgrades,
      this.speedMps,
      roadGripMult,
      sensitivity,
      this.nitroActive,
      false,
      grade,
    );
    this.speedMps = motion.speed;
    // Silky-smooth critically-damped lateral steering (~0.33s full lane transition, zero jolt/snap)
    const rawDir = Math.abs(input.analogSteer) > 0.05 ? input.analogSteer : Number(input.right) - Number(input.left);
    const steerInputActive = Math.abs(rawDir) > 0.04;
    const targetVx = d.steer * Math.min(28, Math.max(18.5, this.speedMps * 0.54));
    const response = motion.drift ? 5.2 : steerInputActive ? 20 : 21;
    const latLimit = Math.max(motion.available, 54 * Math.max(0.75, roadGripMult));
    const ax = THREE.MathUtils.clamp((targetVx - this.vx) * response, -latLimit, latLimit);
    this.vx += ax * dt;
    if (!steerInputActive && Math.abs(this.vx) < 0.14) this.vx = 0;
    this.x += this.vx * dt;
    const edge = ROAD_HALF_DRIVE_WIDTH - vehicle.dimensions.width * 0.5;
    if (Math.abs(this.x) > edge) {
      this.x = Math.sign(this.x) * edge;
      if (Math.abs(this.vx) > 1) {
        this.triggerShake(0.16);
        this.speedMps *= 0.95;
      }
      this.vx *= -0.25;
    }
    this.yaw = -Math.atan2(this.vx, Math.max(12, this.speedMps)) * (motion.drift ? 1.42 : 0.78);

    this.isDrifting = motion.drift;
    this.leanRad = -d.lean;
    this.pitch = d.pitch;
    this.roll = d.roll;
    this.frontSteerAngle = -motion.angle;
    this.suspensionY = d.travel;
    this.brakeHeatGlow = d.wheelTelemetry.brakeHeatGlow;
    this.slipAngleRad = d.wheelTelemetry.slipAngleRad;
    this.aeroDownforceN = d.wheelTelemetry.aeroDownforceN;
    this.chassisDent = THREE.MathUtils.clamp((100 - this.integrity) / 100, 0, 1) * 0.65;
    this.wheelSpinAngle -= (this.speedMps / vehicle.dimensions.wheelRadius) * dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.6);
    return motion.telemetry;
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
    camOptions?: { baseFov?: number; shakeEnabled?: boolean },
  ) {
    const isMoto = vehicle.kind === 'motorcycle';
    const speedNorm = THREE.MathUtils.clamp(speedMps / 115, 0, 1.35);
    const shakeOn = camOptions?.shakeEnabled ?? true;
    const subtleShake = shakeOn
      ? this.shakeIntensity + (speedNorm > 0.65 ? (speedNorm - 0.65) * 0.032 : 0)
      : 0;
    const sx = (Math.random() - 0.5) * subtleShake;
    const sy = (Math.random() - 0.5) * subtleShake * 0.65;
    const fovBias = (camOptions?.baseFov ?? 64) - 64;

    let targetCamX = this.x * 0.88;
    let targetCamY = isMoto ? 2.0 : 2.38;
    let targetCamZ = (isMoto ? 4.8 : 6.2) + speedNorm * 0.85 + (this.nitroActive ? 0.55 : 0);
    let lookX = aheadRoad.x * 0.55 + this.x * 0.9;
    let lookY = aheadRoad.y * 0.5 + (isMoto ? 1.05 : 1.2);
    let lookZ = -26;
    let targetFov = 58 + speedNorm * 19 + (this.nitroActive ? 8.5 : 0);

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
    if (!isFirstPerson && camera.aspect < 0.95) {
      const narrow = THREE.MathUtils.clamp((0.95 - camera.aspect) / 0.5, 0, 1);
      targetCamZ *= 1 + 0.42 * narrow;
      targetCamY += 0.55 * narrow;
      targetCamX = this.x + Math.tan(currentRoadYaw) * targetCamZ;
      lookX = this.x + Math.tan(currentRoadYaw) * lookZ;
      targetFov += 5 * narrow;
    }
    const followRate = isFirstPerson ? 1 : 1 - Math.exp(-dt * 12);
    camera.position.x =
      THREE.MathUtils.lerp(camera.position.x, targetCamX, followRate) + (isFirstPerson ? sx * 0.25 : sx);
    camera.position.y =
      THREE.MathUtils.lerp(camera.position.y, targetCamY, followRate) + (isFirstPerson ? sy * 0.25 : sy);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCamZ, followRate);

    this.camTarget.x = THREE.MathUtils.lerp(
      this.camTarget.x,
      lookX,
      isFirstPerson ? 1 - Math.exp(-dt * 18) : 1 - Math.exp(-dt * 13),
    );
    this.camTarget.y = THREE.MathUtils.lerp(this.camTarget.y, lookY, 1 - Math.exp(-dt * 9));
    this.camTarget.z = lookZ;

    this.currentFov = THREE.MathUtils.lerp(
      this.currentFov,
      THREE.MathUtils.clamp(targetFov + fovBias, 48, 100),
      1 - Math.exp(-dt * 5.5),
    );
    camera.fov = this.currentFov;
    camera.updateProjectionMatrix();

    camera.lookAt(this.camTarget);
    const targetBank = !isDemoMode ? THREE.MathUtils.clamp(-this.vx * 0.0022, -0.045, 0.045) : 0;
    this.camBank = THREE.MathUtils.lerp(this.camBank, targetBank, 1 - Math.exp(-dt * 8.5));
    camera.rotation.z += this.camBank;
    if (mode === 0 && isMoto && !isDemoMode) {
      camera.rotation.z += this.leanRad * 0.35;
    } else if (!isFirstPerson) {
      camera.rotation.z += -this.vx * 0.004;
    }
  }
}
