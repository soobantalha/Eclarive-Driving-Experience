import * as THREE from 'three';
import {
  AI_DIFFICULTIES,
  getCarsForClass,
  getRivalById,
  getRivalRoute,
  NAMED_RIVALS,
  pickAiRosterNames,
} from '../../data/rivals';
import { getVehicleById } from '../../data/vehicles';
import type { DecalStyle, RimStyle, VehicleSpec } from '../../types/game';
import type {
  RivalLiveHud,
  RivalPersonality,
  RivalRaceConfig,
  RivalRaceResults,
  RivalStandingEntry,
} from '../../types/rivals';
import { LANE_CENTERS, RoadSample } from '../RoadWorldManager';
import { buildPlayerVehicle, PlayerVehicleRig } from '../VehicleBuilder';
import { ObstacleSample, RivalAIController } from './RivalAIController';

const PERSONALITY_POOL: RivalPersonality[] = ['aggressive', 'defensive', 'technical', 'high_speed'];
const PAINT_POOL = ['#6387FF', '#B81D33', '#D97B29', '#141720', '#EAEFF5', '#2DD4A8', '#D4BC91', '#9271E8'];

interface RivalSlot {
  controller: RivalAIController;
  rig: PlayerVehicleRig;
}

export class HorizonRivalsManager {
  private container = new THREE.Group();
  private slots: RivalSlot[] = [];
  private active = false;
  private config: RivalRaceConfig | null = null;
  private sessionId = '';
  private raceStarted = false;
  private countdownElapsed = 0;
  private raceTimeSec = 0;
  private playerFinished = false;
  private playerFinishTimeSec: number | null = null;
  private playerCheckpointIdx = 0;
  private lastPlayerPos = 1;
  private overtakesGained = 0;
  private timesOvertaken = 0;
  private speedSampleSum = 0;
  private speedSampleCount = 0;
  private maxPlayerSpeedKmh = 0;
  private alertSeq = 0;
  private lastAlert: RivalLiveHud['overtakeAlert'] = null;
  private lastAlertClearTime = 0;
  private finishLineGroup = new THREE.Group();
  private playerName = 'DRIVER';

  constructor(scene: THREE.Scene) {
    this.buildFinishGantry();
    this.container.add(this.finishLineGroup);
    this.container.visible = false;
    scene.add(this.container);
  }

  private buildFinishGantry() {
    const steel = new THREE.MeshStandardMaterial({ color: '#181E2C', roughness: 0.35, metalness: 0.85 });
    const glow = new THREE.MeshBasicMaterial({ color: '#D4BC91' });
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 9.2, 0.65), steel);
    pL.position.set(-9.6, 4.6, 0);
    const pR = pL.clone();
    pR.position.x = 9.6;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.9, 0.9), steel);
    beam.position.set(0, 8.9, 0);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.18, 0.96), glow);
    strip.position.set(0, 8.5, 0);
    this.finishLineGroup.add(pL, pR, beam, strip);
    this.finishLineGroup.visible = false;
  }

  public setVisible(visible: boolean) {
    this.container.visible = visible;
    if (!visible) {
      this.active = false;
      this.finishLineGroup.visible = false;
    }
  }

  public isRaceStarted(): boolean {
    return this.raceStarted;
  }

  public isCountdownActive(): boolean {
    return this.active && !this.raceStarted;
  }

  public getSessionId(): string {
    return this.sessionId;
  }

  public getConfig(): RivalRaceConfig | null {
    return this.config;
  }

  public clearSlots() {
    for (const s of this.slots) {
      this.container.remove(s.rig.root);
    }
    this.slots = [];
  }

  public initRace(
    config: RivalRaceConfig,
    playerName: string,
    playerVehicle: VehicleSpec
  ): { startX: number; startDist: number } {
    this.clearSlots();
    this.config = config;
    this.playerName = playerName || 'DRIVER';
    this.sessionId = `hr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    this.active = true;
    this.raceStarted = false;
    this.countdownElapsed = 0;
    this.raceTimeSec = 0;
    this.playerFinished = false;
    this.playerFinishTimeSec = null;
    this.playerCheckpointIdx = 0;
    this.overtakesGained = 0;
    this.timesOvertaken = 0;
    this.speedSampleSum = 0;
    this.speedSampleCount = 0;
    this.maxPlayerSpeedKmh = 0;
    this.lastAlert = null;
    this.container.visible = true;

    const total = config.subMode === 'duel' ? 2 : config.gridSize;
    const aiCount = total - 1;
    const classCars = getCarsForClass(config.vehicleClass);
    const rosterNames = pickAiRosterNames(aiCount, this.playerName);

    // Build staggered zero-overlap starting grid (player starts near back-mid for thrilling overtakes!)
    const gridSlots: { x: number; dist: number }[] = [];
    for (let i = 0; i < total; i++) {
      const row = Math.floor(i / 2);
      const laneIdx = i % 2 === 0 ? 1 : 2;
      gridSlots.push({
        x: LANE_CENTERS[laneIdx],
        dist: 18 + (total - 1 - row * 2) * 8.5,
      });
    }

    const playerGrid = gridSlots[total - 1];
    this.lastPlayerPos = total;

    for (let i = 0; i < aiCount; i++) {
      let id = `ai_${i}_${this.sessionId}`;
      let name = rosterNames[i] ?? `Rival ${i + 1}`;
      let personality = PERSONALITY_POOL[i % PERSONALITY_POOL.length];
      let difficulty = config.difficulty;
      let spec = classCars[i % classCars.length] ?? playerVehicle;
      let color = PAINT_POOL[i % PAINT_POOL.length];
      let decal: DecalStyle = i % 2 === 0 ? 'stripes' : 'apex';
      let rim: RimStyle = spec.defaultRim;

      if (config.subMode === 'duel' && i === 0) {
        const named = getRivalById(config.rivalId);
        id = named.id;
        name = named.name;
        personality = named.personality;
        difficulty = named.difficulty;
        spec = getVehicleById(named.vehicleId);
        color = named.vehicleColor;
        decal = 'number_01';
      } else if (i < NAMED_RIVALS.length && config.subMode === 'championship') {
        const nr = NAMED_RIVALS[i];
        name = nr.name;
        personality = nr.personality;
      }

      const slotGrid = gridSlots[i];
      const ctrl = new RivalAIController(id, name, spec, personality, difficulty, slotGrid.x, slotGrid.dist);
      const rig = buildPlayerVehicle(spec, color, rim, decal);
      rig.root.visible = true;
      this.container.add(rig.root);
      this.slots.push({ controller: ctrl, rig });
    }

    return { startX: playerGrid.x, startDist: playerGrid.dist };
  }

  public update(
    dt: number,
    playerDist: number,
    playerX: number,
    playerSpeedMps: number,
    playerWidth: number,
    playerLength: number,
    roadGripMult: number,
    nightFactor: number,
    sampleRoadAtZ: (zLocal: number) => RoadSample,
    trafficObstacles: ObstacleSample[] = []
  ): {
    collided: boolean;
    impactPushX: number;
    playerJustFinished: boolean;
    hud: RivalLiveHud;
  } {
    const emptyHud: RivalLiveHud = {
      sessionId: this.sessionId,
      subMode: this.config?.subMode ?? 'quick_race',
      routeName: '',
      position: 1,
      totalParticipants: 1,
      gapToLeaderMeters: 0,
      gapToLeaderSec: 0,
      gapAheadSec: null,
      gapBehindSec: null,
      routeLengthMeters: 4200,
      checkpointIndex: 0,
      checkpointTotal: 4,
      nextCheckpointMeters: 1050,
      raceTimeSec: 0,
      countdownPhase: null,
      overtakeAlert: null,
      standings: [],
    };
    if (!this.active || !this.config) {
      return { collided: false, impactPushX: 0, playerJustFinished: false, hud: emptyHud };
    }

    const route = getRivalRoute(this.config.routeId);
    let countdownPhase: RivalLiveHud['countdownPhase'] = null;

    if (!this.raceStarted) {
      this.countdownElapsed += dt;
      if (this.countdownElapsed < 0.7) countdownPhase = 'grid';
      else if (this.countdownElapsed < 1.35) countdownPhase = '3';
      else if (this.countdownElapsed < 2.0) countdownPhase = '2';
      else if (this.countdownElapsed < 2.65) countdownPhase = '1';
      else {
        countdownPhase = 'GO';
        this.raceStarted = true;
      }
    } else {
      this.raceTimeSec += dt;
      const kmh = Math.max(0, playerSpeedMps * 3.6);
      this.speedSampleSum += kmh;
      this.speedSampleCount++;
      if (kmh > this.maxPlayerSpeedKmh) this.maxPlayerSpeedKmh = kmh;
    }

    // Build shared obstacle list (player + rivals + ambient traffic) for smart mutual avoidance
    const baseObstacles: ObstacleSample[] = [
      {
        x: playerX,
        distanceMeters: playerDist,
        width: playerWidth,
        length: playerLength,
        speedMps: playerSpeedMps,
        isTraffic: false,
      },
      ...this.slots.map((s) => ({
        x: s.controller.x,
        distanceMeters: s.controller.distanceMeters,
        width: s.controller.vehicle.dimensions.width,
        length: s.controller.vehicle.dimensions.length,
        speedMps: s.controller.speedMps,
        isTraffic: false,
      })),
      ...trafficObstacles,
    ];

    let collided = false;
    let impactPushX = 0;

    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      const ctrl = slot.controller;
      const otherObs = baseObstacles.filter((_, idx) => idx !== i + 1);
      ctrl.update(dt, this.raceStarted, route.roadProfile, roadGripMult, otherObs, playerDist, playerX);

      if (!ctrl.finished && ctrl.distanceMeters >= route.lengthMeters) {
        ctrl.finished = true;
        ctrl.finishTimeSec = this.raceTimeSec;
      }

      // Position AI 3D rig relative to player distance & spline curvature
      const zLocal = playerDist - ctrl.distanceMeters;
      const visible = zLocal > -380 && zLocal < 95;
      slot.rig.root.visible = visible;
      if (visible) {
        const road = sampleRoadAtZ(zLocal);
        slot.rig.root.position.set(road.x + ctrl.x, road.y, zLocal);
        slot.rig.root.rotation.order = 'YXZ';
        slot.rig.root.rotation.y = road.yaw + ctrl.yaw;
        slot.rig.root.rotation.x = road.pitch;
        slot.rig.bodyGroup.rotation.x = ctrl.pitch;
        slot.rig.bodyGroup.rotation.z = ctrl.roll;
        for (const w of slot.rig.wheels) w.rotation.x = ctrl.wheelSpinAngle;
        slot.rig.setSteeringVisual(ctrl.frontSteerAngle);
        slot.rig.setLightsIntensity(nightFactor, ctrl.isBraking);
      }

      // Physical player-vs-rival bumper contact check
      if (this.raceStarted && Math.abs(zLocal) < (playerLength + ctrl.vehicle.dimensions.length) * 0.45) {
        const dx = Math.abs(playerX - ctrl.x);
        const minW = (playerWidth + ctrl.vehicle.dimensions.width) * 0.46;
        if (dx < minW) {
          collided = true;
          impactPushX = playerX < ctrl.x ? -1 : 1;
          ctrl.x += -impactPushX * 0.65;
          ctrl.vx += -impactPushX * 4.0;
        }
      }
    }

    // Finish-line gantry visual positioning
    const finishZ = playerDist - route.lengthMeters;
    this.finishLineGroup.visible = finishZ > -420 && finishZ < 45;
    if (this.finishLineGroup.visible) {
      const fRoad = sampleRoadAtZ(finishZ);
      this.finishLineGroup.position.set(fRoad.x, fRoad.y, finishZ);
      this.finishLineGroup.rotation.y = fRoad.yaw;
    }

    // Ordered Checkpoint progression
    let playerJustFinished = false;
    if (this.raceStarted && !this.playerFinished) {
      const nextCp = route.checkpointsMeters[this.playerCheckpointIdx];
      if (nextCp !== undefined && playerDist >= nextCp) {
        this.playerCheckpointIdx++;
        if (this.playerCheckpointIdx >= route.checkpointsMeters.length) {
          this.playerFinished = true;
          this.playerFinishTimeSec = this.raceTimeSec;
          playerJustFinished = true;
        } else {
          this.pushAlert(`CHECKPOINT ${this.playerCheckpointIdx}/${route.checkpointsMeters.length}`, 'checkpoint');
        }
      }
    }

    // Build accurate live standings sorted by finish time (if finished) then route distance
    const entries: RivalStandingEntry[] = [
      {
        id: 'player',
        name: this.playerName,
        isPlayer: true,
        vehicleId: 'player',
        vehicleName: 'YOU',
        position: 1,
        distanceMeters: Math.floor(playerDist),
        speedKmh: Math.round(playerSpeedMps * 3.6),
        gapToLeaderMeters: 0,
        gapToLeaderSec: 0,
        finished: this.playerFinished,
        finishTimeSec: this.playerFinishTimeSec,
      },
      ...this.slots.map((s) => ({
        id: s.controller.id,
        name: s.controller.name,
        isPlayer: false,
        vehicleId: s.controller.vehicle.id,
        vehicleName: s.controller.vehicle.name,
        personality: s.controller.personality,
        position: 1,
        distanceMeters: Math.floor(s.controller.distanceMeters),
        speedKmh: Math.round(s.controller.speedMps * 3.6),
        gapToLeaderMeters: 0,
        gapToLeaderSec: 0,
        finished: s.controller.finished,
        finishTimeSec: s.controller.finishTimeSec,
      })),
    ];

    entries.sort((a, b) => {
      if (a.finished && b.finished) return (a.finishTimeSec ?? 0) - (b.finishTimeSec ?? 0);
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.distanceMeters - a.distanceMeters;
    });

    const leaderDist = entries[0]?.distanceMeters ?? 0;
    const avgMps = Math.max(25, playerSpeedMps || 45);
    entries.forEach((e, idx) => {
      e.position = idx + 1;
      e.gapToLeaderMeters = Math.max(0, leaderDist - e.distanceMeters);
      e.gapToLeaderSec = Number((e.gapToLeaderMeters / avgMps).toFixed(2));
    });

    const playerEntry = entries.find((e) => e.isPlayer)!;
    const curPos = playerEntry.position;

    // Anti-noise genuine overtake detection
    if (this.raceStarted && this.raceTimeSec > 1.2 && curPos !== this.lastPlayerPos) {
      if (curPos < this.lastPlayerPos) {
        const delta = this.lastPlayerPos - curPos;
        this.overtakesGained += delta;
        this.pushAlert(curPos === 1 ? 'RACE LEADER — P1!' : `OVERTAKE! P${curPos}`, curPos === 1 ? 'lead' : 'gain');
      } else {
        this.timesOvertaken += curPos - this.lastPlayerPos;
        this.pushAlert(`DROPPED TO P${curPos}`, 'loss');
      }
      this.lastPlayerPos = curPos;
    }

    if (this.raceTimeSec > this.lastAlertClearTime) {
      this.lastAlert = null;
    }

    const ahead = entries[curPos - 2];
    const behind = entries[curPos];
    const namedRival = this.config.subMode === 'duel' ? this.slots[0]?.controller : undefined;

    const hud: RivalLiveHud = {
      sessionId: this.sessionId,
      subMode: this.config.subMode,
      routeName: route.name,
      position: curPos,
      totalParticipants: entries.length,
      gapToLeaderMeters: playerEntry.gapToLeaderMeters,
      gapToLeaderSec: playerEntry.gapToLeaderSec,
      gapAheadSec: ahead ? Number((Math.max(0, ahead.distanceMeters - playerEntry.distanceMeters) / avgMps).toFixed(2)) : null,
      gapBehindSec: behind ? Number((Math.max(0, playerEntry.distanceMeters - behind.distanceMeters) / avgMps).toFixed(2)) : null,
      routeLengthMeters: route.lengthMeters,
      checkpointIndex: this.playerCheckpointIdx,
      checkpointTotal: route.checkpointsMeters.length,
      nextCheckpointMeters: route.checkpointsMeters[Math.min(this.playerCheckpointIdx, route.checkpointsMeters.length - 1)],
      raceTimeSec: this.raceTimeSec,
      countdownPhase,
      overtakeAlert: this.lastAlert,
      standings: entries,
      rivalName: namedRival?.name,
      rivalDistanceMeters: namedRival ? Math.floor(namedRival.distanceMeters) : undefined,
    };

    return { collided, impactPushX, playerJustFinished, hud };
  }

  private pushAlert(text: string, kind: NonNullable<RivalLiveHud['overtakeAlert']>['kind']) {
    this.alertSeq++;
    this.lastAlert = { id: this.alertSeq, text, kind };
    this.lastAlertClearTime = this.raceTimeSec + 2.0;
  }

  public finalizeResults(
    playerVehicleId: string,
    collisions: number,
    lastHud: RivalLiveHud
  ): RivalRaceResults {
    const cfg = this.config!;
    const route = getRivalRoute(cfg.routeId);
    const diffMult = AI_DIFFICULTIES[cfg.difficulty].rewardMultiplier;
    const pos = lastHud.position;
    const total = lastHud.totalParticipants;
    const cleanDriving = collisions === 0;
    const avgSpeedKmh = this.speedSampleCount > 0 ? Math.round(this.speedSampleSum / this.speedSampleCount) : 0;
    const finishTime = this.playerFinishTimeSec ?? this.raceTimeSec;
    const winEntry = lastHud.standings[0];
    const winningTimeSec =
      winEntry?.finished && winEntry.finishTimeSec != null
        ? winEntry.finishTimeSec
        : Math.max(10, finishTime - lastHud.gapToLeaderSec);

    // Fair transparent rewards scaled by position, difficulty, and clean driving
    const posBonus = Math.max(0.25, 1.35 - (pos - 1) * 0.16);
    const baseCredits = Math.round(900 * posBonus * diffMult + (cleanDriving ? 450 : 0) + this.overtakesGained * 120);
    const baseXp = Math.round(180 * posBonus * diffMult + (cleanDriving ? 90 : 0) + this.overtakesGained * 25);

    const duelProfile = cfg.subMode === 'duel' ? getRivalById(cfg.rivalId) : undefined;
    const creditsEarned = duelProfile && pos === 1 ? baseCredits + duelProfile.rewardCredits : baseCredits;
    const xpEarned = duelProfile && pos === 1 ? baseXp + duelProfile.rewardXp : baseXp;
    const champPts = [15, 12, 10, 8, 6, 4, 2, 1][pos - 1] ?? 1;

    return {
      sessionId: this.sessionId,
      subMode: cfg.subMode,
      routeId: cfg.routeId,
      routeName: route.name,
      difficulty: cfg.difficulty,
      vehicleClass: cfg.vehicleClass,
      vehicleId: playerVehicleId,
      position: pos,
      totalParticipants: total,
      raceTimeSec: Number(finishTime.toFixed(2)),
      winningTimeSec: Number(winningTimeSec.toFixed(2)),
      timeGapSec: Number(Math.max(0, finishTime - winningTimeSec).toFixed(2)),
      overtakesGained: this.overtakesGained,
      timesOvertaken: this.timesOvertaken,
      collisions,
      cleanDriving,
      avgSpeedKmh,
      maxSpeedKmh: Math.round(this.maxPlayerSpeedKmh),
      checkpointsHit: this.playerCheckpointIdx,
      checkpointsTotal: route.checkpointsMeters.length,
      creditsEarned,
      xpEarned,
      championshipId: cfg.championshipId,
      championshipEventIndex: cfg.championshipEventIndex,
      championshipPointsEarned: cfg.subMode === 'championship' ? champPts : undefined,
      rivalId: duelProfile?.id,
      rivalName: duelProfile?.name,
      rivalQuote: duelProfile ? (pos === 1 ? duelProfile.winQuote : duelProfile.lossQuote) : undefined,
      standings: lastHud.standings,
      timestamp: Date.now(),
    };
  }
}
