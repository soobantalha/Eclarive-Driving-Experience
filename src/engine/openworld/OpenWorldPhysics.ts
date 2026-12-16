import * as THREE from 'three';
import { getEffectiveVehicleStats } from '../../data/vehicles';
import { CameraMode, UpgradeLevels, VehicleSpec } from '../../types/game';
import { PlayerVehicleRig } from '../VehicleBuilder';
import { ControlInput } from '../VehiclePhysics';
import { roadGraph, RoadSurfaceQuery } from './RoadGraphRuntime';

export class OpenWorldPhysics {
  public x = 0;
  public y = 0;
  public z = 48;
  public headingYaw = 0;
  public speedMps = 0;

  public roll = 0;
  public leanRad = 0;
  public pitch = 0;
  public slopePitch = 0;
  public suspensionY = 0;
  public wheelSpinAngle = 0;
  public frontSteerAngle = 0;

  public nitro = 100;
  public nitroActive = false;
  public isDrifting = false;
  public isBraking = false;
  public integrity = 100;
  public invulnTimer = 0;
  public lastSurface: RoadSurfaceQuery = roadGraph.queryRoadSurface(0, 48, 0);

  private bouncePhase = 0;
  private shakeIntensity = 0;
  private currentFov = 62;
  private camPos = new THREE.Vector3(0, 3.2, 56);
  private camLook = new THREE.Vector3(0, 1.2, 34);

  public reset(startX = 0, startZ = 48, startYaw = 0) {
    this.x = startX;
    this.z = startZ;
    this.headingYaw = startYaw;
    this.lastSurface = roadGraph.queryRoadSurface(startX, startZ, startYaw);
    this.y = this.lastSurface.surfaceY;
    this.speedMps = 0;
    this.roll = 0;
    this.leanRad = 0;
    this.pitch = 0;
    this.slopePitch = 0;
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

    const fx = -Math.sin(startYaw);
    const fz = -Math.cos(startYaw);
    this.camPos.set(startX - fx * 8, this.y + 3.2, startZ - fz * 8);
    this.camLook.set(startX + fx * 12, this.y + 1.2, startZ + fz * 12);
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
    weatherGripMult: number,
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
      accelInput = this.speedMps < 26 ? 1 : 0.2;
      brakeInput = 0;
      handbrake = false;
      wantNitro = false;
      steerInput = 0.24;
    }

    this.lastSurface = roadGraph.queryRoadSurface(this.x, this.z, this.headingYaw);
    const surfaceGrip = (this.lastSurface.onRoad ? 1.0 : 0.74) * weatherGripMult;

    if (wantNitro && this.nitro > 4 && accelInput > 0) {
      this.nitroActive = true;
      this.nitro = Math.max(0, this.nitro - (100 / stats.nitroDuration) * dt);
    } else {
      this.nitroActive = false;
      const rechargeBase = Math.abs(this.speedMps) > 22 ? 3.8 : 1.8;
      this.nitro = Math.min(100, this.nitro + rechargeBase * stats.nitroRecharge * dt);
    }

    const topSpeed =
      (this.nitroActive ? stats.maxSpeedMps * stats.nitroPower : stats.maxSpeedMps) *
      (this.lastSurface.onRoad ? 1.0 : 0.68);

    const speedAbs = Math.abs(this.speedMps);
    const speedRatio = THREE.MathUtils.clamp(speedAbs / topSpeed, 0, 1.15);

    if (accelInput > 0) {
      if (this.speedMps < -1) {
        this.speedMps += stats.brakeDecel * dt;
      } else {
        const curve = Math.max(0.18, 1 - Math.pow(speedRatio, isMoto ? 1.45 : 1.55));
        const boost = this.nitroActive ? 1.82 : 1.0;
        this.speedMps += stats.accelForce * curve * boost * dt;
      }
    } else if (brakeInput > 0) {
      if (this.speedMps > 1.2) {
        this.speedMps = Math.max(0, this.speedMps - stats.brakeDecel * surfaceGrip * dt);
      } else {
        this.speedMps = Math.max(-18, this.speedMps - 16 * dt);
      }
    } else {
      const drag = (this.lastSurface.onRoad ? 3.8 : 7.5) + 0.0018 * this.speedMps * speedAbs;
      if (speedAbs < drag * dt) {
        this.speedMps = 0;
      } else {
        this.speedMps -= Math.sign(this.speedMps) * drag * dt;
      }
    }

    this.isBraking = brakeInput > 0 || handbrake;
    this.isDrifting = !isMoto && handbrake && speedAbs > 14 && Math.abs(steerInput) > 0.15;
    if (handbrake && speedAbs > 3) {
      this.speedMps -= Math.sign(this.speedMps) * Math.min(speedAbs, stats.brakeDecel * 0.45 * dt);
    }

    this.speedMps = THREE.MathUtils.clamp(this.speedMps, -18, stats.maxSpeedMps * 1.4);

    if (speedAbs > 0.35) {
      const dirSign = this.speedMps >= 0 ? 1 : -1;
      const lowSpeedBoost = THREE.MathUtils.clamp(speedAbs / 12, 0.25, 1.0);
      const highSpeedDamp = 1.0 - THREE.MathUtils.clamp((speedAbs - 40) / 85, 0, 0.48);
      const driftTurn = this.isDrifting ? 1.38 : 1.0;
      const turnRate =
        -steerInput *
        dirSign *
        (isMoto ? 2.15 : 1.95) *
        stats.handlingGrip *
        sensitivity *
        lowSpeedBoost *
        highSpeedDamp *
        driftTurn *
        surfaceGrip;
      this.headingYaw += turnRate * dt;
    }

    const fx = -Math.sin(this.headingYaw);
    const fz = -Math.cos(this.headingYaw);
    this.x += fx * this.speedMps * dt;
    this.z += fz * this.speedMps * dt;

    const maxBound = 1240;
    if (Math.abs(this.x) > maxBound) {
      this.x = Math.sign(this.x) * maxBound;
      this.speedMps *= 0.6;
    }
    if (Math.abs(this.z) > maxBound) {
      this.z = Math.sign(this.z) * maxBound;
      this.speedMps *= 0.6;
    }

    this.y = THREE.MathUtils.lerp(this.y, this.lastSurface.surfaceY, Math.min(1, dt * 16));
    this.slopePitch = THREE.MathUtils.lerp(
      this.slopePitch,
      this.lastSurface.slopePitch,
      Math.min(1, dt * 10)
    );

    const latForce = steerInput * THREE.MathUtils.clamp(speedAbs / 35, 0, 1);
    const targetRoll = isMoto ? 0 : -latForce * 0.055;
    const targetLean = isMoto ? THREE.MathUtils.clamp(-latForce * stats.maxLeanRad, -stats.maxLeanRad, stats.maxLeanRad) : 0;
    const targetBodyPitch =
      this.isBraking && this.speedMps > 3
        ? -0.04
        : accelInput > 0
          ? this.nitroActive
            ? 0.045
            : 0.02
          : 0;

    this.roll = THREE.MathUtils.lerp(this.roll, targetRoll, Math.min(1, dt * 9));
    this.leanRad = THREE.MathUtils.lerp(this.leanRad, targetLean, Math.min(1, dt * 9.5));
    this.pitch = THREE.MathUtils.lerp(this.pitch, targetBodyPitch, Math.min(1, dt * 8));
    this.frontSteerAngle = THREE.MathUtils.lerp(
      this.frontSteerAngle,
      -steerInput * (isMoto ? 0.24 : 0.36),
      Math.min(1, dt * 12)
    );

    this.bouncePhase += dt * (4 + speedAbs * 0.35);
    const offRoadRumble = this.lastSurface.onRoad ? 0.0004 : 0.0022;
    this.suspensionY = Math.sin(this.bouncePhase) * Math.min(0.05, speedAbs * offRoadRumble);
    this.wheelSpinAngle -= (this.speedMps / Math.max(0.28, vehicle.dimensions.wheelRadius)) * dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.6);

    return {
      speedRatio: THREE.MathUtils.clamp(speedAbs / stats.maxSpeedMps, 0, 1.35),
      gear:
        this.speedMps < -0.5
          ? 0
          : Math.min(6, Math.max(1, Math.ceil((speedAbs / stats.maxSpeedMps) * 6))),
      rpmRatio: THREE.MathUtils.clamp(((speedAbs % 16) / 16) * 0.65 + speedRatio * 0.35, 0.14, 1.0),
    };
  }

  public updateCamera(
    camera: THREE.PerspectiveCamera,
    dt: number,
    mode: CameraMode,
    vehicle: VehicleSpec,
    rig: PlayerVehicleRig | null,
    isDemoMode: boolean
  ) {
    const isMoto = vehicle.kind === 'motorcycle';
    const speedAbs = Math.abs(this.speedMps);
    const speedNorm = THREE.MathUtils.clamp(speedAbs / 90, 0, 1.2);
    const shake = this.shakeIntensity + (speedNorm > 0.72 ? (speedNorm - 0.72) * 0.028 : 0);
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake * 0.65;

    const fx = -Math.sin(this.headingYaw);
    const fz = -Math.cos(this.headingYaw);
    const rx = Math.cos(this.headingYaw);
    const rz = -Math.sin(this.headingYaw);

    if (isDemoMode) {
      const t = performance.now() * 0.00035;
      camera.position.set(this.x + Math.sin(t) * 7.2, this.y + 2.8, this.z + Math.cos(t) * 7.2);
      camera.lookAt(this.x, this.y + 0.9, this.z);
      camera.fov = 52;
      camera.updateProjectionMatrix();
      return;
    }

    if (mode === 0 && rig) {
      // First-Person Cockpit / Rider Cam
      const anchor = rig.cockpitCameraAnchor;
      const worldEyeX = this.x + rx * anchor.x - fx * anchor.z;
      const worldEyeZ = this.z + rz * anchor.x - fz * anchor.z;
      const worldEyeY = this.y + anchor.y + this.suspensionY * 0.4;
      camera.position.set(worldEyeX, worldEyeY, worldEyeZ);
      camera.lookAt(
        worldEyeX + fx * 26,
        this.y + anchor.y - 0.12 + Math.sin(this.slopePitch) * 20,
        worldEyeZ + fz * 26
      );
      if (isMoto) camera.rotation.z += this.leanRad * 0.35;
      this.currentFov = THREE.MathUtils.lerp(this.currentFov, 68 + speedNorm * 14, Math.min(1, dt * 7));
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
      return;
    }

    if (mode === 3 && rig) {
      // Hood / Nose Cam
      const anchor = rig.hoodCameraAnchor;
      const worldX = this.x - fx * anchor.z;
      const worldZ = this.z - fz * anchor.z;
      camera.position.set(worldX, this.y + anchor.y, worldZ);
      camera.lookAt(
        this.x + fx * 28,
        this.y + 1.05 + Math.sin(this.slopePitch) * 18,
        this.z + fz * 28
      );
      this.currentFov = THREE.MathUtils.lerp(this.currentFov, 68 + speedNorm * 15, Math.min(1, dt * 7));
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
      return;
    }

    let distBehind = isMoto ? 5.2 : 7.4;
    let heightUp = isMoto ? 2.2 : 3.05;
    let lookAhead = 15;
    let targetFov = 62 + speedNorm * 13 + (this.nitroActive ? 8 : 0);

    if (mode === 2) {
      distBehind = isMoto ? 3.2 : 4.8;
      heightUp = isMoto ? 1.5 : 1.95;
      targetFov = 66 + speedNorm * 14;
    } else if (mode === 4) {
      distBehind = isMoto ? 7.8 : 11.0;
      heightUp = isMoto ? 3.4 : 4.4;
      lookAhead = 16;
      targetFov = 58 + speedNorm * 12;
    }

    const desiredPos = new THREE.Vector3(
      this.x - fx * distBehind,
      this.y + heightUp - Math.sin(this.slopePitch) * 2.2,
      this.z - fz * distBehind
    );
    const desiredLook = new THREE.Vector3(
      this.x + fx * lookAhead,
      this.y + 1.2 + Math.sin(this.slopePitch) * 10,
      this.z + fz * lookAhead
    );

    this.camPos.lerp(desiredPos, Math.min(1, dt * 8.5));
    this.camLook.lerp(desiredLook, Math.min(1, dt * 12));
    camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    camera.lookAt(this.camLook);

    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, Math.min(1, dt * 6));
    camera.fov = this.currentFov;
    camera.updateProjectionMatrix();
  }
}
