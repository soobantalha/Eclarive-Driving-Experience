import * as THREE from 'three';
import { AI_DIFFICULTIES, AI_PERSONALITIES } from '../../data/rivals';
import type { RoadCurveProfile, VehicleSpec } from '../../types/game';
import type { RivalDifficulty, RivalPersonality } from '../../types/rivals';
import { Dynamics } from '../Dynamics';
import { PIDController } from '../ai/PIDController';
import { evaluateRoadSpline, LANE_CENTERS, ROAD_HALF_DRIVE_WIDTH } from '../RoadWorldManager';
import type { ControlInput } from '../VehiclePhysics';

export interface ObstacleSample {
  x: number;
  distanceMeters: number;
  width: number;
  length: number;
  speedMps: number;
  isTraffic: boolean;
}

export class RivalAIController {
  public readonly id: string;
  public readonly name: string;
  public readonly vehicle: VehicleSpec;
  public readonly personality: RivalPersonality;
  public readonly difficulty: RivalDifficulty;

  public distanceMeters = 0;
  public x = 0;
  public vx = 0;
  public speedMps = 0;
  public yaw = 0;
  public roll = 0;
  public pitch = 0;
  public wheelSpinAngle = 0;
  public frontSteerAngle = 0;
  public isBraking = false;
  public finished = false;
  public finishTimeSec: number | null = null;
  public checkpointsHit = 0;

  private dynamics = new Dynamics();
  private steerPid = new PIDController(0.76, 0.012, 0.18, 0.5);
  private targetLaneX = 0;
  private decisionTimer = 0;
  private mistakeTimer = 0;
  private offRoadTimer = 0;

  constructor(
    id: string,
    name: string,
    vehicle: VehicleSpec,
    personality: RivalPersonality,
    difficulty: RivalDifficulty,
    startX: number,
    startDist: number
  ) {
    this.id = id;
    this.name = name;
    this.vehicle = vehicle;
    this.personality = personality;
    this.difficulty = difficulty;
    this.x = startX;
    this.targetLaneX = startX;
    this.distanceMeters = startDist;
  }

  public reset(startX: number, startDist: number) {
    this.x = startX;
    this.targetLaneX = startX;
    this.vx = 0;
    this.speedMps = 0;
    this.yaw = 0;
    this.roll = 0;
    this.pitch = 0;
    this.distanceMeters = startDist;
    this.wheelSpinAngle = 0;
    this.frontSteerAngle = 0;
    this.isBraking = false;
    this.finished = false;
    this.finishTimeSec = null;
    this.checkpointsHit = 0;
    this.decisionTimer = Math.random() * 0.14;
    this.mistakeTimer = 0;
    this.offRoadTimer = 0;
    this.dynamics = new Dynamics();
    this.steerPid.reset();
  }

  public update(
    dt: number,
    raceStarted: boolean,
    roadProfile: RoadCurveProfile,
    roadGripMult: number,
    obstacles: ObstacleSample[],
    playerDist: number,
    playerX: number
  ) {
    if (!raceStarted) {
      this.isBraking = true;
      return;
    }

    const pCfg = AI_PERSONALITIES[this.personality];
    const dCfg = AI_DIFFICULTIES[this.difficulty];

    // Strategic tactical decisions run at lower frequency (reactionSeconds) rather than per frame
    this.decisionTimer -= dt;
    if (this.decisionTimer <= 0) {
      this.decisionTimer = Math.max(0.08, dCfg.reactionSeconds);
      this.evaluateTactics(obstacles, playerDist, playerX, pCfg, dCfg);
    }

    // Controlled mistake simulation (realistic rookie/pro variance without cheating!)
    if (this.mistakeTimer > 0) {
      this.mistakeTimer = Math.max(0, this.mistakeTimer - dt);
    } else if (Math.random() < dCfg.mistakeChancePerSec * dt) {
      this.mistakeTimer = 0.45 + Math.random() * 0.4;
    }

    // Real road curvature lookahead proportional to speed
    const lookDist = THREE.MathUtils.clamp(18 + this.speedMps * 0.85, 22, 95);
    const spNow = evaluateRoadSpline(this.distanceMeters, roadProfile);
    const spAhead = evaluateRoadSpline(this.distanceMeters + lookDist, roadProfile);
    const curvature = Math.abs(spAhead.dxds - spNow.dxds) / Math.max(10, lookDist);

    // Safe corner target speed influenced by grip, personality, difficulty
    const baseMax = 40 + (this.vehicle.stats.topSpeed / 100) * 74;
    const cornerGrip = Math.max(0.65, roadGripMult);
    const curveLimit =
      curvature > 0.0004
        ? Math.sqrt((16.5 * cornerGrip) / Math.max(0.0006, curvature)) * pCfg.cornerConfidence * dCfg.cornerPrecision
        : baseMax;
    let targetSpeed = Math.min(baseMax * (this.finished ? 0.62 : 1.0), curveLimit);

    // Check closest obstacle directly inside our lane ahead
    let aheadGap = 999;
    let aheadSpeed = targetSpeed;
    for (const o of obstacles) {
      const ds = o.distanceMeters - this.distanceMeters;
      if (ds <= 0.5 || ds > pCfg.preferredGapM * 3.8 + this.speedMps * 0.5) continue;
      if (Math.abs(o.x - this.x) < (o.width + this.vehicle.dimensions.width) * 0.58) {
        if (ds < aheadGap) {
          aheadGap = ds;
          aheadSpeed = o.speedMps;
        }
      }
    }
    if (aheadGap < pCfg.preferredGapM * 1.45 + this.speedMps * 0.25) {
      const brakeMargin = pCfg.brakingMargin * dCfg.brakingPrecision;
      targetSpeed = Math.min(targetSpeed, Math.max(8, aheadSpeed + (aheadGap - pCfg.preferredGapM) * (0.9 / brakeMargin)));
    }
    if (this.mistakeTimer > 0) {
      targetSpeed *= 0.88;
    }

    const dxToLane = this.targetLaneX - this.x;
    const steerCmd = this.steerPid.update(dxToLane * dCfg.lineAccuracy, dt, 1.0);

    const input: ControlInput = {
      accelerate: this.speedMps < targetSpeed - 0.8 && this.mistakeTimer <= 0.15,
      brake: this.speedMps > targetSpeed + 4.5,
      left: steerCmd < -0.1,
      right: steerCmd > 0.1,
      handbrake: false,
      nitro: false,
      analogSteer: steerCmd,
    };

    const grade = Math.atan(spNow.dyds);
    const motion = this.dynamics.step(
      dt,
      input,
      this.vehicle,
      undefined,
      this.speedMps,
      roadGripMult,
      1.0,
      false,
      false,
      grade,
      Math.abs(this.x) > ROAD_HALF_DRIVE_WIDTH - 1.2
    );

    this.speedMps = motion.speed;
    this.isBraking = input.brake;

    // Lateral lane response (matches player VehiclePhysics stability)
    const targetVx = this.dynamics.steer * Math.min(18, Math.max(8.5, this.speedMps * 0.36));
    const ax = THREE.MathUtils.clamp((targetVx - this.vx) * 8.5, -15 * roadGripMult, 15 * roadGripMult);
    this.vx += ax * dt;
    this.x += this.vx * dt;

    // Off-road detection & natural steering recovery (never teleports to leader!)
    const maxEdge = ROAD_HALF_DRIVE_WIDTH - this.vehicle.dimensions.width * 0.55;
    if (Math.abs(this.x) > maxEdge) {
      this.offRoadTimer += dt;
      this.x = Math.sign(this.x) * maxEdge;
      this.vx *= -0.25;
      this.targetLaneX = Math.sign(this.x) * (LANE_CENTERS[2] * 0.5);
      if (this.offRoadTimer > 0.5) {
        this.speedMps *= 0.96;
      }
    } else {
      this.offRoadTimer = 0;
    }

    this.distanceMeters += this.speedMps * dt;
    this.yaw = -Math.atan2(this.vx, Math.max(12, this.speedMps)) * 0.72;
    this.pitch = this.dynamics.pitch;
    this.roll = this.dynamics.roll;
    this.frontSteerAngle = -motion.angle;
    this.wheelSpinAngle -= (this.speedMps / this.vehicle.dimensions.wheelRadius) * dt;
  }

  private evaluateTactics(
    obstacles: ObstacleSample[],
    playerDist: number,
    playerX: number,
    pCfg: (typeof AI_PERSONALITIES)[RivalPersonality],
    dCfg: (typeof AI_DIFFICULTIES)[RivalDifficulty]
  ) {
    // Score all 4 lanes based on clear forward distance, overtaking gain & defensive pressure
    let bestLaneX = this.targetLaneX;
    let bestScore = -9999;

    const currentLaneIdx = LANE_CENTERS.reduce(
      (best, cx, idx) => (Math.abs(cx - this.x) < Math.abs(LANE_CENTERS[best] - this.x) ? idx : best),
      0
    );

    for (let li = 0; li < LANE_CENTERS.length; li++) {
      const lx = LANE_CENTERS[li];
      let score = 0;
      let laneClear = true;

      for (const o of obstacles) {
        const ds = o.distanceMeters - this.distanceMeters;
        if (Math.abs(o.x - lx) > (o.width + this.vehicle.dimensions.width) * 0.62) continue;
        // Don't merge straight into a vehicle right beside us!
        if (ds > -6 && ds < 7) {
          laneClear = false;
          score -= 1200;
        } else if (ds >= 7 && ds < 68) {
          const penalty = (70 - ds) * (o.isTraffic ? 4.2 : 2.8);
          score -= penalty;
        }
      }

      if (!laneClear && li !== currentLaneIdx) continue;

      // Stay smooth: small inertia preference for current lane unless overtaking pays off
      const shiftCost = Math.abs(li - currentLaneIdx) * (16 - pCfg.overtakeAggression * 10);
      score -= shiftCost;

      // Defensive personality nudges slightly toward blocking a fast-closing player behind
      const playerBehindDist = this.distanceMeters - playerDist;
      if (playerBehindDist > 6 && playerBehindDist < 34 && pCfg.defensiveStrength > 0.7) {
        if (Math.abs(lx - playerX) < 1.8) {
          score += 20 * pCfg.defensiveStrength * dCfg.lineAccuracy;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestLaneX = lx;
      }
    }

    this.targetLaneX = bestLaneX;
  }
}
