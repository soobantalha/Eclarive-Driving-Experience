import { Dynamics } from '../Dynamics';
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
  public brakeHeatGlow = 0;
  public chassisDent = 0;
  public lastSurface: RoadSurfaceQuery = roadGraph.queryRoadSurface(0, 48, 0);

  private dynamics = new Dynamics();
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
    this.dynamics = new Dynamics();
    this.nitro = 100;
    this.nitroActive = false;
    this.isDrifting = false;
    this.isBraking = false;
    this.integrity = 100;
    this.invulnTimer = 0;
    this.brakeHeatGlow = 0;
    this.chassisDent = 0;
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
    isDemoMode: boolean,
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
    this.lastSurface = roadGraph.queryRoadSurface(this.x, this.z, this.headingYaw);
    const rough = !this.lastSurface.onRoad;
    const motion = d.step(
      dt,
      input,
      vehicle,
      upgrades,
      this.speedMps,
      weatherGripMult * (rough ? 0.68 : 1),
      sensitivity,
      this.nitroActive,
      true,
      this.slopePitch,
      rough,
    );
    this.speedMps = motion.speed;
    this.headingYaw += motion.yawRate * 1.38 * dt;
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
      Math.min(1, dt * 10),
    );

    this.isDrifting = motion.drift;
    this.leanRad = -d.lean;
    this.pitch = d.pitch;
    this.roll = d.roll;
    this.frontSteerAngle = -motion.angle;
    this.suspensionY = d.travel;
    this.brakeHeatGlow = d.wheelTelemetry.brakeHeatGlow;
    this.chassisDent = THREE.MathUtils.clamp((100 - this.integrity) / 100, 0, 1) * 0.65;
    this.wheelSpinAngle -= (this.speedMps / vehicle.dimensions.wheelRadius) * dt;
    this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.6);
    return motion.telemetry;
  }

  public updateCamera(
    camera: THREE.PerspectiveCamera,
    dt: number,
    mode: CameraMode,
    vehicle: VehicleSpec,
    rig: PlayerVehicleRig | null,
    isDemoMode: boolean,
  ) {
    const isMoto = vehicle.kind === 'motorcycle';
    const speedAbs = Math.abs(this.speedMps);
    const speedNorm = THREE.MathUtils.clamp(speedAbs / 115, 0, 1.35);
    const shake = this.shakeIntensity + (speedNorm > 0.65 ? (speedNorm - 0.65) * 0.032 : 0);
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
        worldEyeZ + fz * 26,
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
      camera.lookAt(this.x + fx * 28, this.y + 1.05 + Math.sin(this.slopePitch) * 18, this.z + fz * 28);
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

    if (camera.aspect < 0.95 && mode !== 0 && mode !== 3) {
      distBehind *= 1 + 0.4 * THREE.MathUtils.clamp((0.95 - camera.aspect) / 0.5, 0, 1);
    }
    const desiredPos = new THREE.Vector3(
      this.x - fx * distBehind,
      this.y + heightUp - Math.sin(this.slopePitch) * 2.2,
      this.z - fz * distBehind,
    );
    const desiredLook = new THREE.Vector3(
      this.x + fx * lookAhead,
      this.y + 1.2 + Math.sin(this.slopePitch) * 10,
      this.z + fz * lookAhead,
    );

    this.camPos.lerp(desiredPos, 1 - Math.exp(-dt * 9.5));
    this.camLook.lerp(desiredLook, 1 - Math.exp(-dt * 12));
    camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    camera.lookAt(this.camLook);

    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, 1 - Math.exp(-dt * 6));
    camera.fov = this.currentFov;
    camera.updateProjectionMatrix();
  }
}
