import * as THREE from 'three';
import { analyticsClient } from '../analytics/AnalyticsClient';
import { audioManager } from '../audio/AudioManager';
import { getLevelById } from '../data/levels';
import { EXPLORATION_MISSIONS, SCENIC_DISCOVERIES } from '../data/missions';
import { getModeConfig } from '../data/modes';
import { getRivalRoute } from '../data/rivals';
import { HorizonRivalsManager } from './rivals/HorizonRivalsManager';
import type { RivalLiveHud } from '../types/rivals';
import { getEffectiveVehicleStats, getVehicleById } from '../data/vehicles';
import { getRegionAt, REGIONS, WORLD_LANDMARKS } from '../data/worldMap';
import { useGameStore } from '../state/useGameStore';
import { CameraMode, DecalStyle, GraphicsQuality, MedalTier, RimStyle } from '../types/game';
import { EnvironmentManager } from './EnvironmentManager';
import { OpenWorldBuilder } from './openworld/OpenWorldBuilder';
import { OpenWorldPhysics } from './openworld/OpenWorldPhysics';
import { OpenWorldTraffic } from './openworld/OpenWorldTraffic';
import { roadGraph } from './openworld/RoadGraphRuntime';
import { getStudioEnvMap, getTextureBundle } from './ProceduralTextures';
import { RenderPipeline } from './RenderPipeline';
import { ReplayBuffer } from './ReplayBuffer';
import { RoadWorldManager } from './RoadWorldManager';
import { TrafficManager } from './TrafficManager';
import { buildPlayerVehicle, PlayerVehicleRig, tryLoadSuppliedVehicleGLB } from './VehicleBuilder';
import { CAMERA_LABELS, ControlInput, VehiclePhysics } from './VehiclePhysics';
import { VehicleVFXManager } from './vfx/VehicleVFXManager';

export class GameEngine {
  private renderer: THREE.WebGLRenderer;
  private pipeline: RenderPipeline;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private container: HTMLElement;

  // Quality / adaptive performance state
  private appliedQualityKey = '';
  private adaptiveScale = 1;
  private adaptiveTimer = 0;

  private envManager: EnvironmentManager;
  private roadManager: RoadWorldManager;
  private trafficManager: TrafficManager;
  private physics = new VehiclePhysics();

  private openWorldBuilder: OpenWorldBuilder;
  private openWorldTraffic: OpenWorldTraffic;
  private openPhysics = new OpenWorldPhysics();
  private rivalsManager: HorizonRivalsManager;
  private vfxManager: VehicleVFXManager;
  private replayBuffer = new ReplayBuffer();
  private elapsedWorldTime = 0;
  private lastRivalHud: RivalLiveHud | null = null;
  private lastRivalCountdown: string | null = null;

  private playerRig: PlayerVehicleRig | null = null;
  private studioEnvMap: THREE.Texture | null = null;
  private activeCarId = '';
  private activeCarColor = '';
  private activeRimStyle: RimStyle | '' = '';
  private activeCarDecal: DecalStyle | '' = '';
  private glbLoadToken = 0;

  private cameraMode: CameraMode = 1; // Third-Person Chase Cam default
  private rafId: number | null = null;
  private lastTime = 0;
  private hudSyncTimer = 0;
  private fpsFrames = 0;
  private fpsTimer = 0;
  private currentFps = 60;

  // Run telemetry
  private distanceMeters = 0;
  private score = 0;
  private maxSpeedKmh = 0;
  private nearMisses = 0;
  private collisionsCount = 0;
  private nearMissCombo = 0;
  private nearMissComboTimer = 0;
  private nearMissBannerId = 0;
  private runDuration = 0;
  private timeRemaining: number | null = null;
  private nextCheckpointMeters = 500;
  private highSpeedArmed = false;
  private lowSpeedWarningTimer: number | null = null;
  private sustainSpeedDist = 0;
  private activeRunKey = -1;

  // Missions & Discoveries
  private missionIdx = 0;
  private missionStartDist = 0;
  private missionStartNearMiss = 0;
  private missionToastId = 0;
  private nextDiscoveryDist = 650;
  private discoveryId = 0;
  private discoveryStep = 0;
  private lastRegionId = 'lumiere_city';
  private lastRouteDestId: string | null = null;
  private gpsRoutePoints: { x: number; z: number }[] = [];
  private gpsRecalcTimer = 0;

  // Inputs
  private keys: Record<string, boolean> = {};
  private touchInput: Partial<ControlInput> = {};
  private tiltSteer = 0;
  private gamepadBtnCamPrev = false;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;

    const quality = useGameStore.getState().save.settings.graphicsQuality;
    this.renderer = new THREE.WebGLRenderer({
      antialias: quality !== 'low',
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.studioEnvMap = getStudioEnvMap(this.renderer);
    this.scene.environment = useGameStore.getState().save.settings.reflectionsEnabled
      ? this.studioEnvMap
      : null;

    this.camera = new THREE.PerspectiveCamera(
      64,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.15,
      1250,
    );
    this.pipeline = new RenderPipeline(this.renderer, this.scene, this.camera);
    this.applyQualitySettings(
      quality,
      useGameStore.getState().save.settings.shadowsEnabled,
      useGameStore.getState().save.settings.resolutionScale ?? 1,
      useGameStore.getState().save.settings.reflectionsEnabled ?? true,
    );

    const shadows =
      useGameStore.getState().save.settings.shadowsEnabled && quality !== 'low' && this.adaptiveScale > 0.75;
    this.envManager = new EnvironmentManager(this.scene, shadows);

    this.roadManager = new RoadWorldManager(this.scene);
    this.trafficManager = new TrafficManager(this.scene);
    this.openWorldBuilder = new OpenWorldBuilder(this.scene);
    this.openWorldTraffic = new OpenWorldTraffic(this.scene);
    this.rivalsManager = new HorizonRivalsManager(this.scene);
    this.vfxManager = new VehicleVFXManager(this.scene);

    this.syncPlayerVehicleMesh();
    this.resetRunState();

    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    window.visualViewport?.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('blur', this.onFocusLost);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('deviceorientation', this.onDeviceOrientation);

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public applyQualitySettings(
    quality: GraphicsQuality,
    shadowsEnabled: boolean,
    resolutionScale = 1,
    reflectionsEnabled = true,
  ) {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const key = `${quality}|${shadowsEnabled}|${resolutionScale}|${reflectionsEnabled}|${this.adaptiveScale.toFixed(2)}|${w}x${h}`;
    if (key === this.appliedQualityKey) return;
    this.appliedQualityKey = key;

    const dpr = window.devicePixelRatio || 1;
    const cap = quality === 'low' ? 1 : quality === 'medium' ? 1.25 : quality === 'high' ? 1.65 : 2;
    const effectivePixelRatio = Math.min(dpr, cap) * resolutionScale * this.adaptiveScale;
    this.renderer.setPixelRatio(effectivePixelRatio);
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = shadowsEnabled && quality !== 'low';
    this.renderer.shadowMap.type =
      quality === 'ultra' || quality === 'high' ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
    this.renderer.toneMappingExposure = quality === 'ultra' ? 1.02 : quality === 'low' ? 1.12 : 1.06;
    if (this.scene && this.studioEnvMap) {
      this.scene.environment = reflectionsEnabled ? this.studioEnvMap : null;
    }
    if (this.envManager) {
      this.envManager.setShadowsEnabled(this.renderer.shadowMap.enabled);
    }
    this.pipeline.setQuality(this.adaptiveScale < 0.85 ? 'medium' : quality, effectivePixelRatio, w, h);
  }

  public setTouchInput(partial: Partial<ControlInput>) {
    this.touchInput = { ...this.touchInput, ...partial };
  }

  public cycleCameraMode() {
    this.cameraMode = ((this.cameraMode + 1) % 5) as CameraMode;
    useGameStore.getState().updateHud({
      cameraMode: this.cameraMode,
      cameraLabel: CAMERA_LABELS[this.cameraMode],
    });
  }

  private syncPlayerVehicleMesh() {
    const { save } = useGameStore.getState();
    const carId = save.selectedCarId;
    const spec = getVehicleById(carId);
    const color = save.carColors[carId] ?? spec.defaultColor;
    const rim = save.vehicleRims[carId] ?? spec.defaultRim;
    const decal = save.vehicleDecals?.[carId] ?? 'none';

    if (
      this.activeCarId !== carId ||
      this.activeRimStyle !== rim ||
      this.activeCarDecal !== decal ||
      !this.playerRig
    ) {
      if (this.playerRig) {
        this.scene.remove(this.playerRig.root);
      }
      this.playerRig = buildPlayerVehicle(spec, color, rim, decal);
      this.scene.add(this.playerRig.root);
      this.activeCarId = carId;
      this.activeCarColor = color;
      this.activeRimStyle = rim;
      this.activeCarDecal = decal;

      // Optional supplied GLB asset override (preserves external PBR materials when present)
      const token = ++this.glbLoadToken;
      if (spec.modelAsset && decal === 'none' && rim === spec.defaultRim) {
        tryLoadSuppliedVehicleGLB(spec).then((glbRig) => {
          if (this.disposed || token !== this.glbLoadToken || !glbRig) return;
          if (this.playerRig) this.scene.remove(this.playerRig.root);
          glbRig.setColor(this.activeCarColor || color);
          this.playerRig = glbRig;
          this.scene.add(glbRig.root);
        });
      }
    } else if (this.activeCarColor !== color) {
      this.playerRig.setColor(color);
      this.activeCarColor = color;
    }
  }

  private isOpenWorldActive(isPlaying: boolean): boolean {
    const mode = useGameStore.getState().selectedMode;
    return !isPlaying || mode === 'open_world';
  }

  private resetRunState() {
    const state = useGameStore.getState();
    const modeCfg = getModeConfig(state.selectedMode);
    const isCareer = state.selectedMode === 'career';
    const isRivals = state.selectedMode === 'horizon_rivals';
    const levelDef = isCareer ? getLevelById(state.activeLevelId) : null;
    const rivalRoute = isRivals ? getRivalRoute(state.rivalConfig.routeId) : null;

    this.physics.reset();
    this.openPhysics.reset(0, 48, 0);
    this.lastRivalHud = null;
    this.lastRivalCountdown = null;
    this.distanceMeters = 0;
    this.score = 0;
    this.maxSpeedKmh = 0;
    this.nearMisses = 0;
    this.collisionsCount = 0;
    this.nearMissCombo = 0;
    this.nearMissComboTimer = 0;
    this.runDuration = 0;
    this.sustainSpeedDist = 0;
    this.timeRemaining = levelDef?.objective.timeLimitSeconds ?? modeCfg.timeLimitSeconds ?? null;
    this.nextCheckpointMeters = 500;
    this.highSpeedArmed = false;
    this.lowSpeedWarningTimer = null;
    this.missionIdx = 0;
    this.missionStartDist = 0;
    this.missionStartNearMiss = 0;
    this.nextDiscoveryDist = 650;
    this.discoveryStep = 0;
    this.lastRegionId = 'lumiere_city';
    this.lastRouteDestId = null;
    this.gpsRoutePoints = [];

    const startEnv = rivalRoute
      ? rivalRoute.environment
      : levelDef
        ? levelDef.environment
        : state.save.settings.startingEnvironment;
    this.cameraMode = state.save.settings.defaultCameraMode ?? 1;
    this.envManager.reset(startEnv, state.selectedMode);
    if (rivalRoute) {
      this.roadManager.setRouteOptions(rivalRoute.roadProfile, rivalRoute.hasTunnels, rivalRoute.hasBridges);
      const grid = this.rivalsManager.initRace(
        state.rivalConfig,
        state.save.profile.driverName || 'DRIVER',
        getVehicleById(state.save.selectedCarId)
      );
      this.physics.x = grid.startX;
      this.physics.speedMps = 0;
      this.distanceMeters = grid.startDist;
    } else {
      this.rivalsManager.setVisible(false);
      if (levelDef) {
        this.roadManager.setRouteOptions(levelDef.roadProfile, levelDef.hasTunnels, levelDef.hasBridges);
      } else {
        this.roadManager.setRouteOptions(state.selectedMode === 'zen' ? 'coastal_bend' : 'scurve', true, true);
      }
    }
    this.roadManager.reset(startEnv === 'cycle' ? 'metropolitan' : startEnv);
    this.trafficManager.reset();
    this.openWorldTraffic.reset();
    this.vfxManager.reset();
    this.replayBuffer.reset();
    if (state.screen !== 'playing') {
      this.camera.position.set(4.4, 1.85, 5.8);
      this.camera.lookAt(1.8, 0.72, -2.2);
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
    }
  }

  private onResize = () => {
    if (!this.container || this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // The quality key includes viewport size, so the next frame re-sizes renderer + composer.
    this.appliedQualityKey = '';
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    this.keys[code] = true;

    const state = useGameStore.getState();
    if (state.screen === 'playing' && state.runActive) {
      if (code === 'Escape' || code === 'KeyP') {
        if (state.worldMapOpen) {
          state.setWorldMapOpen(false);
        } else if (state.missionsOpen) {
          state.setMissionsOpen(false);
        } else {
          const nextPaused = !state.paused;
          state.setPaused(nextPaused);
          analyticsClient.trackEvent(nextPaused ? 'game_paused' : 'game_resumed');
        }
        audioManager.playUiClick(520);
      } else if (code === 'KeyM' && !e.repeat) {
        if (state.selectedMode === 'open_world') {
          state.setWorldMapOpen(!state.worldMapOpen);
          audioManager.playUiClick(640);
        }
      } else if (code === 'KeyC' && !e.repeat) {
        this.cycleCameraMode();
        audioManager.playUiClick(740);
      } else if (code === 'KeyR' && !e.repeat) {
        const playing = this.replayBuffer.togglePlayback();
        audioManager.playUiClick(playing ? 460 : 700);
      }
    }
  };

  private onFocusLost = () => {
    this.keys = {};
    this.touchInput = {};
    const state = useGameStore.getState();
    if (state.screen === 'playing' && state.runActive) state.setPaused(true);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private onDeviceOrientation = (e: DeviceOrientationEvent) => {
    if (!useGameStore.getState().save.settings.tiltSteering) {
      this.tiltSteer = 0;
      return;
    }
    const raw = typeof e.gamma === 'number' ? e.gamma : 0;
    this.tiltSteer = THREE.MathUtils.clamp(raw / 28, -1, 1);
  };

  private gatherInput(): ControlInput {
    const k = this.keys;
    const t = this.touchInput;
    let analogSteer =
      typeof t.analogSteer === 'number' && Math.abs(t.analogSteer) > 0.05 ? t.analogSteer : this.tiltSteer;

    let gpAccel = false;
    let gpBrake = false;
    let gpNitro = false;
    let gpHandbrake = false;

    if (typeof navigator !== 'undefined' && navigator.getGamepads) {
      const pads = navigator.getGamepads();
      const gp = pads?.[0];
      if (gp) {
        const axisX = gp.axes[0] ?? 0;
        if (Math.abs(axisX) > 0.14) {
          analogSteer = THREE.MathUtils.clamp(axisX, -1, 1);
        }
        if ((gp.buttons[7]?.value ?? 0) > 0.15) gpAccel = true;
        if ((gp.buttons[6]?.value ?? 0) > 0.15) gpBrake = true;
        if (gp.buttons[0]?.pressed) gpNitro = true;
        if (gp.buttons[1]?.pressed) gpHandbrake = true;
        const camPressed = Boolean(gp.buttons[3]?.pressed);
        if (camPressed && !this.gamepadBtnCamPrev) {
          this.cycleCameraMode();
        }
        this.gamepadBtnCamPrev = camPressed;
      }
    }

    return {
      accelerate: Boolean(k['KeyW'] || k['ArrowUp'] || t.accelerate || gpAccel),
      brake: Boolean(k['KeyS'] || k['ArrowDown'] || t.brake || gpBrake),
      left: Boolean(k['KeyA'] || k['ArrowLeft'] || t.left),
      right: Boolean(k['KeyD'] || k['ArrowRight'] || t.right),
      handbrake: Boolean(k['Space'] || t.handbrake || gpHandbrake),
      nitro: Boolean(k['ShiftLeft'] || k['ShiftRight'] || k['KeyN'] || t.nitro || gpNitro),
      analogSteer,
    };
  }

  private recomputeGpsRoute(destId: string | null) {
    if (!destId) {
      this.gpsRoutePoints = [];
      return;
    }
    const lm = WORLD_LANDMARKS.find((l) => l.id === destId);
    if (!lm) {
      this.gpsRoutePoints = [];
      return;
    }
    const startNode = roadGraph.findNearestNode(this.openPhysics.x, this.openPhysics.z);
    const route = roadGraph.findAStarRoute(startNode.id, lm.nodeId);
    this.gpsRoutePoints = route ? route.points : [{ x: lm.x, z: lm.z }];
  }

  private computeLevelMedal(levelId: number): MedalTier {
    const lvl = getLevelById(levelId);
    const val =
      lvl.medals.metric === 'overtakes'
        ? this.nearMisses
        : lvl.medals.metric === 'distance'
          ? this.distanceMeters
          : this.score;
    if (val >= lvl.medals.gold) return 'gold';
    if (val >= lvl.medals.silver) return 'silver';
    return 'bronze';
  }

  private finishRun(reason: 'crash' | 'time_up' | 'too_slow' | 'level_complete' | 'level_failed') {
    const state = useGameStore.getState();
    if (!state.runActive) return;

    audioManager.setDrivingActive(false);
    const modeCfg = getModeConfig(state.selectedMode);
    const veh = getVehicleById(state.save.selectedCarId);
    const isCareer = state.selectedMode === 'career';
    const levelDef = isCareer ? getLevelById(state.activeLevelId) : null;
    const levelPassed = reason === 'level_complete';
    const medalEarned: MedalTier | undefined = isCareer
      ? levelPassed
        ? this.computeLevelMedal(state.activeLevelId)
        : 'none'
      : undefined;

    const baseCredits = Math.max(
      20,
      Math.round(
        (this.distanceMeters * 0.08 + this.score * 0.03 + this.nearMisses * 26) * modeCfg.creditMultiplier,
      ),
    );
    const levelBonus =
      levelDef && levelPassed
        ? Math.round(
            levelDef.rewards.credits *
              (medalEarned === 'gold' ? 1.35 : medalEarned === 'silver' ? 1.15 : 1.0),
          )
        : 0;
    const creditsEarned = baseCredits + levelBonus;
    const xpEarned =
      Math.round(this.distanceMeters * 0.05 + this.nearMisses * 12) +
      (levelDef && levelPassed ? levelDef.rewards.xp : 40);

    const prevBestDist = state.save.modeBestDistance[state.selectedMode] ?? 0;
    if (this.distanceMeters > prevBestDist && this.distanceMeters > 100) {
      analyticsClient.trackEvent('new_record_achieved', {
        distance_m: Math.round(this.distanceMeters),
        mode: state.selectedMode,
      });
    }

    analyticsClient.updateLiveRunStats(this.distanceMeters, this.score);
    analyticsClient.trackEvent('gameplay_ended', {
      reason,
      distance_m: Math.round(this.distanceMeters),
      score: Math.round(this.score),
      vehicle: veh.id,
      kind: veh.kind,
    });

    state.completeRun({
      mode: state.selectedMode,
      levelId: levelDef?.id,
      vehicleId: veh.id,
      vehicleKind: veh.kind,
      distanceMeters: Math.round(this.distanceMeters),
      score: Math.round(this.score),
      maxSpeedKmh: Math.round(this.maxSpeedKmh),
      nearMisses: this.nearMisses,
      collisions: this.collisionsCount,
      creditsEarned,
      xpEarned,
      durationSeconds: Math.round(this.runDuration),
      levelPassed,
      medalEarned,
      reason,
    });
  }

  private remainder = 0;
  private loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const state = useGameStore.getState();
    const fpsLimit = state.save.settings.fpsLimit ?? 60;
    if (now - this.lastTime < 1000 / fpsLimit - 0.55) {
      return;
    }

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (document.hidden || state.screen === 'garage' || state.screen === 'showroom') return;
    this.remainder += Math.min(0.1, Math.max(0, rawDt));
    const steps = Math.floor(this.remainder * 120 + 1e-9);
    this.fpsTimer += rawDt;
    if (!steps) return;
    const dt = steps / 120;
    this.remainder -= dt;

    this.fpsFrames++;
    if (this.fpsTimer >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsTimer);
      this.fpsFrames = 0;
      this.fpsTimer = 0;
    }

    const isPlaying = state.screen === 'playing' && state.runActive;
    const isDemoMode = !isPlaying;
    const openWorldMode = !isDemoMode && this.isOpenWorldActive(isPlaying);
    this.elapsedWorldTime += dt;

    if (isPlaying && state.runKey !== this.activeRunKey) {
      this.activeRunKey = state.runKey;
      this.syncPlayerVehicleMesh();
      this.resetRunState();
      audioManager.setDrivingActive(true);
      analyticsClient.trackEvent('gameplay_started', {
        mode: state.selectedMode,
        level_id: state.selectedMode === 'career' ? state.activeLevelId : 0,
        ...(state.selectedMode === 'horizon_rivals'
          ? {
              sub_mode: state.rivalConfig.subMode,
              route: state.rivalConfig.routeId,
              difficulty: state.rivalConfig.difficulty,
              grid: state.rivalConfig.subMode === 'duel' ? 2 : state.rivalConfig.gridSize,
            }
          : {}),
      });
    }

    if (!isPlaying) {
      audioManager.setDrivingActive(false);
    }

    this.syncPlayerVehicleMesh();

    const settings = state.save.settings;

    // Adaptive resolution: hold a stable frame rate by nudging internal resolution.
    this.adaptiveTimer += dt;
    if (this.adaptiveTimer >= 1.5) {
      this.adaptiveTimer = 0;
      if (!document.hidden) {
        if (this.currentFps > 0 && this.currentFps < fpsLimit * 0.74 && this.adaptiveScale > 0.68) {
          this.adaptiveScale = Math.max(0.68, this.adaptiveScale - 0.16);
        } else if (this.currentFps >= fpsLimit * 0.98 && this.adaptiveScale < 1) {
          this.adaptiveScale = Math.min(1, this.adaptiveScale + 0.05);
        }
      }
    }

    this.applyQualitySettings(
      settings.graphicsQuality,
      settings.shadowsEnabled,
      settings.resolutionScale ?? 1,
      settings.reflectionsEnabled ?? true,
    );

    if (isPlaying && (state.paused || state.worldMapOpen || state.missionsOpen)) {
      audioManager.setDrivingActive(false);
      this.pipeline.render();
      return;
    }

    // Non-destructive instant slow-motion replay playback (KeyR)
    if (isPlaying && this.replayBuffer.active) {
      const rf = this.replayBuffer.stepPlayback(dt);
      if (rf && this.playerRig) {
        const rig = this.playerRig;
        rig.root.position.set(rf.x, rf.y, rf.z);
        rig.root.rotation.order = 'YXZ';
        rig.root.rotation.y = rf.yaw;
        rig.root.rotation.x = rf.pitch;
        rig.leanGroup.rotation.z = rf.leanRad;
        rig.bodyGroup.position.y = rf.suspensionY;
        rig.bodyGroup.rotation.z = rf.roll;
        for (const w of rig.wheels) w.rotation.x = rf.wheelSpinAngle;
        rig.setSteeringVisual(rf.steerAngle);
        rig.setBrakeHeat?.(rf.brakeHeat);
        rig.setLightsIntensity(this.envManager.nightFactor, rf.isBraking);
        for (const flame of rig.nitroFlames) flame.visible = rf.nitroActive;
        const t = this.elapsedWorldTime * 0.45;
        this.camera.position.set(rf.x + Math.sin(t) * 6.2, rf.y + 2.2, rf.z + Math.cos(t) * 6.2);
        this.camera.lookAt(rf.x, rf.y + 0.85, rf.z);
      }
      this.pipeline.setSpeedFx(0.25, false, false);
      this.pipeline.render();
      return;
    }

    if (isPlaying) {
      audioManager.setDrivingActive(true);
    }

    this.openWorldBuilder.setVisible(openWorldMode);
    this.openWorldTraffic.setVisible(openWorldMode);
    this.roadManager.setVisible(!openWorldMode);
    this.trafficManager.setVisible(!openWorldMode);
    const isRivalsPlaying = isPlaying && state.selectedMode === 'horizon_rivals';
    this.rivalsManager.setVisible(isRivalsPlaying);

    const vehSpec = getVehicleById(state.save.selectedCarId);
    const upgrades = state.save.upgrades[vehSpec.id];
    const effStats = getEffectiveVehicleStats(vehSpec, upgrades);
    const modeCfg = getModeConfig(state.selectedMode);
    const isCareer = isPlaying && state.selectedMode === 'career';
    const levelDef = isCareer ? getLevelById(state.activeLevelId) : null;
    const input = this.gatherInput();

    let deltaDist = 0;
    let speedKmh = 0;
    let telem = { speedRatio: 0, gear: 1, rpmRatio: 0.15 };
    let collided = false;
    let heavyCollision = false;
    let nearMissTriggered = false;
    let impactPushX = 0;

    if (openWorldMode) {
      const region = getRegionAt(this.openPhysics.x, this.openPhysics.z);
      this.envManager.updateOpenWorld(
        dt,
        this.openPhysics.x,
        this.openPhysics.y,
        this.openPhysics.z,
        this.openPhysics.speedMps,
        settings.timeOfDay,
        settings.weather,
        region,
      );

      // Fixed sub-stepping keeps handling stable at any frame rate.
      const owSubSteps = steps;
      const owSubDt = dt / owSubSteps;
      for (let s = 0; s < owSubSteps; s++) {
        telem = this.openPhysics.update(
          owSubDt,
          input,
          vehSpec,
          upgrades,
          settings.steeringSensitivity,
          this.envManager.getRoadGripMultiplier(),
          isDemoMode,
        );
        deltaDist += Math.abs(this.openPhysics.speedMps) * owSubDt;
      }

      speedKmh = Math.abs(this.openPhysics.speedMps) * 3.6;

      const destLandmark = state.activeDestinationLandmarkId
        ? (WORLD_LANDMARKS.find((l) => l.id === state.activeDestinationLandmarkId) ?? null)
        : null;

      if (state.activeDestinationLandmarkId !== this.lastRouteDestId) {
        this.lastRouteDestId = state.activeDestinationLandmarkId;
        this.recomputeGpsRoute(this.lastRouteDestId);
      } else if (destLandmark) {
        this.gpsRecalcTimer += dt;
        if (this.gpsRecalcTimer >= 2.5) {
          this.gpsRecalcTimer = 0;
          this.recomputeGpsRoute(destLandmark.id);
        }
      }

      this.openWorldBuilder.update(
        this.openPhysics.x,
        this.openPhysics.z,
        this.envManager.nightFactor,
        this.envManager.currentWeather === 'rain',
        destLandmark ? { x: destLandmark.x, y: destLandmark.y, z: destLandmark.z } : null,
        this.elapsedWorldTime,
      );

      const owTraffic = this.openWorldTraffic.update(
        dt,
        this.openPhysics.x,
        this.openPhysics.z,
        this.openPhysics.speedMps,
        vehSpec.dimensions.width,
        vehSpec.dimensions.length,
        settings.trafficDensity,
        this.envManager.nightFactor,
        isDemoMode,
      );
      collided = owTraffic.collided;
      heavyCollision = owTraffic.heavyCollision;
      nearMissTriggered = owTraffic.nearMissTriggered;

      if (isPlaying) {
        if (region.id !== this.lastRegionId) {
          this.lastRegionId = region.id;
          state.recordRegionVisit(region.id);
          analyticsClient.trackEvent('region_entered', { region: region.id });
          this.discoveryId++;
          state.updateHud({
            discoveryBanner: {
              id: this.discoveryId,
              name: region.name,
              subtitle: region.subtitle,
            },
          });
        }

        for (const lm of WORLD_LANDMARKS) {
          const dLm = Math.hypot(this.openPhysics.x - lm.x, this.openPhysics.z - lm.z);
          if (dLm < 28) {
            const newlyDiscovered = state.recordLandmarkDiscovery(lm.id, lm.rewardVc);
            if (newlyDiscovered) {
              this.discoveryId++;
              this.score += lm.rewardVc * 2;
              audioManager.playAchievement();
              analyticsClient.trackEvent('scenic_location_discovered', { landmark: lm.name });
              state.updateHud({
                discoveryBanner: {
                  id: this.discoveryId,
                  name: `${lm.name} (+${lm.rewardVc} VC)`,
                  subtitle: lm.description,
                },
              });
            }

            if (lm.category === 'service' && this.openPhysics.integrity < 100) {
              this.openPhysics.integrity = 100;
              this.openPhysics.nitro = 100;
            }

            if (state.activeDestinationLandmarkId === lm.id) {
              state.setDestinationLandmark(null);
              this.gpsRoutePoints = [];
              state.awardMissionCredits(150);
              this.missionToastId++;
              analyticsClient.trackEvent('destination_reached', { destination: lm.name });
              audioManager.playAchievement();
              state.updateHud({
                missionCompletedToast: {
                  id: this.missionToastId,
                  title: `Arrived: ${lm.name}`,
                  rewardVc: 150,
                },
              });
            }
          }
        }
      }

      if (this.playerRig) {
        const rig = this.playerRig;
        rig.root.position.set(this.openPhysics.x, this.openPhysics.y, this.openPhysics.z);
        rig.root.rotation.order = 'YXZ';
        rig.root.rotation.y = this.openPhysics.headingYaw;
        rig.root.rotation.x = this.openPhysics.slopePitch;

        rig.leanGroup.rotation.z = this.openPhysics.leanRad;
        rig.bodyGroup.position.y = this.openPhysics.suspensionY;
        rig.bodyGroup.rotation.z = this.openPhysics.roll;
        rig.bodyGroup.rotation.x = this.openPhysics.pitch;

        const hideInFp =
          isPlaying && ((this.cameraMode === 0 && !vehSpec.hasCockpit) || this.cameraMode === 3);
        rig.root.visible =
          (this.openPhysics.invulnTimer <= 0 || Math.floor(this.openPhysics.invulnTimer * 14) % 2 === 0) &&
          !hideInFp;

        for (const w of rig.wheels) w.rotation.x = this.openPhysics.wheelSpinAngle;
        rig.setSteeringVisual(this.openPhysics.frontSteerAngle);
        rig.setBrakeHeat?.(this.openPhysics.brakeHeatGlow);
        rig.setChassisDent?.(this.openPhysics.chassisDent);
        rig.setLightsIntensity(this.envManager.nightFactor, this.openPhysics.isBraking);
        for (const flame of rig.nitroFlames) {
          flame.visible = this.openPhysics.nitroActive;
          if (this.openPhysics.nitroActive) {
            flame.scale.set(1, 1, 0.85 + Math.random() * 0.55);
          }
        }
      }

      this.openPhysics.updateCamera(this.camera, dt, this.cameraMode, vehSpec, this.playerRig, isDemoMode);
    } else {
      // Curved & Elevated Highway Subsystem (Career / Endless / Time Attack / High Speed / Zen / Night / Horizon Rivals)
      const rivalRoute = isRivalsPlaying ? getRivalRoute(state.rivalConfig.routeId) : null;
      if (isDemoMode) {
        this.roadManager.setRouteOptions('gentle', false, false);
      }
      const envSetting = isDemoMode
        ? 'metropolitan'
        : rivalRoute
          ? rivalRoute.environment
          : levelDef
            ? levelDef.environment
            : settings.startingEnvironment;
      const todSetting = isDemoMode
        ? 'sunset'
        : rivalRoute
          ? state.rivalConfig.timeOfDay ?? rivalRoute.timeOfDay
          : levelDef
            ? levelDef.timeOfDay
            : settings.timeOfDay;
      const weatherSetting = isDemoMode
        ? 'clear'
        : rivalRoute
          ? state.rivalConfig.weather ?? rivalRoute.weather
          : levelDef
            ? levelDef.weather
            : settings.weather;
      const densitySetting = rivalRoute
        ? rivalRoute.trafficDensity
        : levelDef
          ? levelDef.trafficDensity
          : settings.trafficDensity;
      const twoWay = rivalRoute ? rivalRoute.twoWayTraffic : levelDef ? levelDef.twoWayTraffic : false;

      const effectiveInput: ControlInput =
        isRivalsPlaying && this.rivalsManager.isCountdownActive()
          ? { accelerate: false, brake: true, left: false, right: false, handbrake: false, nitro: false, analogSteer: 0 }
          : input;

      this.envManager.update(
        dt,
        this.distanceMeters,
        this.physics.speedMps,
        envSetting,
        todSetting,
        weatherSetting,
        state.selectedMode,
      );

      const hwSubSteps = steps;
      const hwSubDt = dt / hwSubSteps;
      const grade = this.roadManager.getCurrentRoadSlopeAndCurve().pitch;
      for (let s = 0; s < hwSubSteps; s++) {
        telem = this.physics.update(
          hwSubDt,
          effectiveInput,
          vehSpec,
          upgrades,
          settings.steeringSensitivity,
          this.envManager.getRoadGripMultiplier(),
          isDemoMode,
          grade,
        );
        deltaDist += this.physics.speedMps * hwSubDt;
      }

      speedKmh = this.physics.speedMps * 3.6;

      this.roadManager.update(
        dt,
        deltaDist / dt,
        this.envManager.currentEnv,
        this.envManager.nightFactor,
        this.envManager.getRoadWetness(),
      );

      const trafficRes = this.trafficManager.update(
        dt,
        deltaDist / dt,
        this.physics.x,
        vehSpec.dimensions.width,
        vehSpec.dimensions.length,
        densitySetting,
        modeCfg.trafficMultiplier,
        this.distanceMeters,
        this.envManager.nightFactor,
        isDemoMode || !modeCfg.hasCollisions,
        twoWay,
        (z) => this.roadManager.getRoadAtLocalZ(z),
      );
      collided = trafficRes.collided;
      heavyCollision = trafficRes.heavyCollision;
      nearMissTriggered = trafficRes.nearMissTriggered;
      impactPushX = trafficRes.impactPushX;

      if (isRivalsPlaying) {
        const nextPlayerDist = this.distanceMeters + deltaDist;
        const rv = this.rivalsManager.update(
          dt,
          nextPlayerDist,
          this.physics.x,
          this.physics.speedMps,
          vehSpec.dimensions.width,
          vehSpec.dimensions.length,
          this.envManager.getRoadGripMultiplier(),
          this.envManager.nightFactor,
          (z) => this.roadManager.getRoadAtLocalZ(z),
          this.trafficManager.getObstacleSamples(nextPlayerDist),
        );
        this.lastRivalHud = rv.hud;
        if (rv.hud.countdownPhase && rv.hud.countdownPhase !== this.lastRivalCountdown) {
          this.lastRivalCountdown = rv.hud.countdownPhase;
          audioManager.playUiClick(rv.hud.countdownPhase === 'GO' ? 920 : 540);
        }
        if (rv.collided) {
          collided = true;
          impactPushX = rv.impactPushX;
        }
        if (rv.playerJustFinished) {
          audioManager.playAchievement();
          const finalDist = this.distanceMeters + deltaDist;
          this.distanceMeters = finalDist;
          const finalRes = this.rivalsManager.finalizeResults(vehSpec.id, this.collisionsCount, rv.hud);
          const beforeAch = new Set(state.save.unlockedAchievements);
          audioManager.setDrivingActive(false);
          state.completeRivalRace(finalRes);
          analyticsClient.updateLiveRunStats(finalDist, Math.max(this.score, finalRes.creditsEarned));
          analyticsClient.trackEvent('gameplay_ended', {
            reason: 'rivals_finish',
            sub: finalRes.subMode,
            route: finalRes.routeId,
            diff: finalRes.difficulty,
            pos: finalRes.position,
            n: finalRes.totalParticipants,
            t: finalRes.raceTimeSec,
            ov: finalRes.overtakesGained,
            clean: finalRes.cleanDriving,
            vc: finalRes.creditsEarned,
            d: Math.round(finalDist),
            ...(finalRes.rivalId ? { rival: finalRes.rivalId } : {}),
            ...(finalRes.championshipId ? { cup: finalRes.championshipId } : {}),
          });
          const afterAch = useGameStore.getState().save.unlockedAchievements;
          for (const achId of afterAch) {
            if (!beforeAch.has(achId)) {
              analyticsClient.trackEvent('achievement_unlocked', { achievement: achId });
            }
          }
          return;
        }
      }

      if (this.physics.isDrifting && Math.random() < 0.65) {
        this.trafficManager.emitBurst(this.physics.x - 0.75, 0.12, 1.5, '#D8E0EB', 1, 2.2);
        this.trafficManager.emitBurst(this.physics.x + 0.75, 0.12, 1.5, '#D8E0EB', 1, 2.2);
      }

      const roadSlope = this.roadManager.getCurrentRoadSlopeAndCurve();

      if (this.playerRig) {
        const rig = this.playerRig;
        rig.root.position.set(this.physics.x, 0, 0);
        rig.root.rotation.order = 'YXZ';
        rig.root.rotation.x = roadSlope.pitch;
        rig.root.rotation.y = roadSlope.yaw + this.physics.yaw;

        rig.leanGroup.rotation.z = this.physics.leanRad;
        rig.bodyGroup.position.y = this.physics.suspensionY;
        rig.bodyGroup.rotation.z = this.physics.roll;
        rig.bodyGroup.rotation.x = this.physics.pitch;

        const hideInHood = isPlaying && this.cameraMode === 3;
        rig.root.visible =
          (this.physics.invulnTimer <= 0 || Math.floor(this.physics.invulnTimer * 14) % 2 === 0) &&
          !hideInHood;

        for (const w of rig.wheels) w.rotation.x = this.physics.wheelSpinAngle;
        rig.setSteeringVisual(this.physics.frontSteerAngle);
        rig.setBrakeHeat?.(this.physics.brakeHeatGlow);
        rig.setChassisDent?.(this.physics.chassisDent);
        rig.setLightsIntensity(this.envManager.nightFactor, this.physics.isBraking);
        for (const flame of rig.nitroFlames) {
          flame.visible = this.physics.nitroActive;
          if (this.physics.nitroActive) {
            flame.scale.set(1, 1, 0.85 + Math.random() * 0.55);
          }
        }
      }

      const aheadRoad = this.roadManager.getRoadAtLocalZ(-26);
      this.physics.updateCamera(
        this.camera,
        dt,
        this.cameraMode,
        this.physics.speedMps,
        vehSpec,
        this.playerRig,
        aheadRoad,
        roadSlope.yaw,
        isDemoMode,
        { baseFov: settings.cameraFov, shakeEnabled: settings.cameraShake },
      );
    }

    // Gameplay Rules, Career Objectives, Collisions & Telemetry
    if (isPlaying) {
      this.runDuration += dt;
      this.distanceMeters += deltaDist;
      if (speedKmh > this.maxSpeedKmh) this.maxSpeedKmh = speedKmh;

      if (levelDef?.objective.type === 'speed_sustain' && levelDef.objective.minSpeedKmh) {
        if (speedKmh >= levelDef.objective.minSpeedKmh) {
          this.sustainSpeedDist += deltaDist;
        }
      }

      const speedBonusMult = 1 + Math.max(0, (speedKmh - 100) / 135);
      this.score += deltaDist * 1.5 * modeCfg.scoreMultiplier * speedBonusMult;
      analyticsClient.updateLiveRunStats(this.distanceMeters, this.score);

      if (this.nearMissComboTimer > 0) {
        this.nearMissComboTimer -= dt;
        if (this.nearMissComboTimer <= 0) this.nearMissCombo = 0;
      }

      if (nearMissTriggered) {
        this.nearMisses++;
        this.nearMissCombo++;
        this.nearMissComboTimer = 4.2;
        const pts = Math.round(160 * this.nearMissCombo * modeCfg.scoreMultiplier);
        this.score += pts;
        if (openWorldMode) {
          this.openPhysics.nitro = Math.min(100, this.openPhysics.nitro + 16);
        } else {
          this.physics.nitro = Math.min(100, this.physics.nitro + 16);
        }
        audioManager.playNearMiss(this.nearMissCombo, Math.max(25, speedKmh / 3.6));

        if (state.selectedMode === 'time_attack' && this.timeRemaining !== null) {
          this.timeRemaining = Math.min(120, this.timeRemaining + 1.5);
        }

        this.nearMissBannerId++;
        state.updateHud({
          nearMissBanner: { id: this.nearMissBannerId, points: pts, combo: this.nearMissCombo },
        });
      }

      const curInvuln = openWorldMode ? this.openPhysics.invulnTimer : this.physics.invulnTimer;
      if (collided && curInvuln <= 0 && (modeCfg.hasCollisions || openWorldMode)) {
        this.nearMissCombo = 0;
        this.collisionsCount++;

        if (levelDef?.objective.type === 'clean_run') {
          audioManager.playCollision(true);
          this.finishRun('level_failed');
          return;
        }

        const durability = effStats.collisionDurability;
        if (openWorldMode) {
          this.openPhysics.triggerShake(heavyCollision ? 0.55 : 0.3);
          audioManager.playCollision(heavyCollision);
          const dmg = Math.round((heavyCollision ? 44 : 22) / durability);
          this.openPhysics.integrity = Math.max(0, this.openPhysics.integrity - dmg);
          this.openPhysics.speedMps *= heavyCollision ? -0.25 : 0.55;
          this.openPhysics.invulnTimer = 1.1;
          if (this.openPhysics.integrity <= 0) {
            this.finishRun('crash');
          }
        } else {
          this.physics.triggerShake(heavyCollision ? 0.6 : 0.32);
          this.physics.vx = impactPushX * 8;
          {
            audioManager.playCollision(heavyCollision);
            const dmg = Math.round((heavyCollision ? 90 : 36) / durability);
            this.physics.integrity = isRivalsPlaying ? Math.max(15, this.physics.integrity - Math.round(dmg * 0.45)) : Math.max(0, this.physics.integrity - dmg);
            this.physics.speedMps = this.physics.speedMps * (isRivalsPlaying ? 0.78 : heavyCollision ? 0.3 : 0.62);
            this.physics.invulnTimer = 1.1;
            if (!isRivalsPlaying && this.physics.integrity <= 0) {
              this.finishRun(isCareer ? 'level_failed' : 'crash');
            }
          }
        }
      }

      // Career Level Progress & Completion Evaluation
      let levelProg = 0;
      if (levelDef) {
        switch (levelDef.objective.type) {
          case 'distance':
          case 'clean_run':
          case 'time_trial':
            levelProg = Math.floor(this.distanceMeters);
            break;
          case 'overtakes':
            levelProg = this.nearMisses;
            break;
          case 'score':
            levelProg = Math.floor(this.score);
            break;
          case 'speed_sustain':
            levelProg = Math.floor(this.sustainSpeedDist);
            break;
        }
        if (levelProg >= levelDef.objective.target) {
          audioManager.playAchievement();
          this.finishRun('level_complete');
          return;
        }
        if (this.timeRemaining !== null) {
          this.timeRemaining -= dt;
          if (this.timeRemaining <= 0) {
            this.timeRemaining = 0;
            this.finishRun('level_failed');
            return;
          }
        }
      }

      if (state.selectedMode === 'time_attack' && this.timeRemaining !== null) {
        this.timeRemaining -= dt;
        if (this.distanceMeters >= this.nextCheckpointMeters) {
          this.nextCheckpointMeters += 500;
          this.timeRemaining = Math.min(120, this.timeRemaining + 8);
        }
        if (this.timeRemaining <= 0) {
          this.timeRemaining = 0;
          this.finishRun('time_up');
        }
      }

      if (state.selectedMode === 'high_speed' && modeCfg.minSpeedKmh) {
        if (speedKmh >= modeCfg.minSpeedKmh) {
          this.highSpeedArmed = true;
          this.lowSpeedWarningTimer = null;
        } else if (this.highSpeedArmed) {
          this.lowSpeedWarningTimer = (this.lowSpeedWarningTimer ?? 5.0) - dt;
          if (this.lowSpeedWarningTimer <= 0) {
            this.finishRun('too_slow');
          }
        }
      }

      // Free-roam / Endless Exploration Missions
      const curMission = EXPLORATION_MISSIONS[this.missionIdx % EXPLORATION_MISSIONS.length];
      let mProgress = 0;
      if (curMission.type === 'distance') {
        mProgress = Math.floor(this.distanceMeters - this.missionStartDist);
      } else if (curMission.type === 'near_miss') {
        mProgress = this.nearMisses - this.missionStartNearMiss;
      } else if (curMission.type === 'speed') {
        mProgress = Math.round(speedKmh);
      }
      if (!isCareer && mProgress >= curMission.target) {
        state.awardMissionCredits(curMission.rewardVc);
        this.score += curMission.rewardVc * 2;
        this.missionToastId++;
        analyticsClient.trackEvent('mission_completed', { mission: curMission.title });
        state.updateHud({
          missionCompletedToast: {
            id: this.missionToastId,
            title: curMission.title,
            rewardVc: curMission.rewardVc,
          },
        });
        audioManager.playAchievement();
        this.missionIdx++;
        this.missionStartDist = this.distanceMeters;
        this.missionStartNearMiss = this.nearMisses;
      }

      if (!openWorldMode && this.distanceMeters >= this.nextDiscoveryDist) {
        this.nextDiscoveryDist += 820;
        const landmarks = SCENIC_DISCOVERIES[this.envManager.currentEnv] ?? SCENIC_DISCOVERIES.metropolitan;
        const spot = landmarks[this.discoveryStep % landmarks.length];
        this.discoveryStep++;
        this.discoveryId++;
        this.score += 120;
        analyticsClient.trackEvent('scenic_location_discovered', { landmark: spot.name });
        state.updateHud({
          discoveryBanner: {
            id: this.discoveryId,
            name: spot.name,
            subtitle: spot.subtitle,
          },
        });
      }

      const isBraking = openWorldMode ? this.openPhysics.isBraking : this.physics.isBraking;
      const isDrifting = openWorldMode ? this.openPhysics.isDrifting : this.physics.isDrifting;
      const nitroActive = openWorldMode ? this.openPhysics.nitroActive : this.physics.nitroActive;
      const curSpeedMps = openWorldMode ? this.openPhysics.speedMps : this.physics.speedMps;
      const wetness = this.envManager.getRoadWetness();
      const onRoadNow = openWorldMode ? this.openPhysics.lastSurface.onRoad : true;
      const surfaceType: 'asphalt' | 'wet' | 'gravel' | 'grass' = !onRoadNow
        ? openWorldMode && this.openPhysics.lastSurface.regionId === 'desert_expanse'
          ? 'gravel'
          : 'grass'
        : wetness > 0.35
          ? 'wet'
          : 'asphalt';

      this.vfxManager.setVisible(isPlaying);
      this.vfxManager.update({
        dt,
        playerX: openWorldMode ? this.openPhysics.x : this.physics.x,
        playerY: openWorldMode ? this.openPhysics.y : 0,
        playerZ: openWorldMode ? this.openPhysics.z : 0,
        playerYaw: openWorldMode ? this.openPhysics.headingYaw : this.physics.yaw,
        speedMps: curSpeedMps,
        halfTrack: vehSpec.dimensions.width * 0.45,
        rearZOffset: vehSpec.dimensions.length * 0.42,
        tailYOffset: vehSpec.kind === 'motorcycle' ? 0.88 : 0.72,
        isHighwayMode: !openWorldMode,
        isDrifting,
        isBraking,
        wetness,
        nightFactor: this.envManager.nightFactor,
        isMotorcycle: vehSpec.kind === 'motorcycle',
        onRoad: onRoadNow,
        nitroActive,
      });

      this.replayBuffer.record(dt, {
        x: openWorldMode ? this.openPhysics.x : this.physics.x,
        y: openWorldMode ? this.openPhysics.y : 0,
        z: openWorldMode ? this.openPhysics.z : 0,
        yaw: openWorldMode ? this.openPhysics.headingYaw : this.physics.yaw,
        pitch: openWorldMode ? this.openPhysics.pitch : this.physics.pitch,
        roll: openWorldMode ? this.openPhysics.roll : this.physics.roll,
        leanRad: openWorldMode ? this.openPhysics.leanRad : this.physics.leanRad,
        wheelSpinAngle: openWorldMode ? this.openPhysics.wheelSpinAngle : this.physics.wheelSpinAngle,
        steerAngle: openWorldMode ? this.openPhysics.frontSteerAngle : this.physics.frontSteerAngle,
        suspensionY: openWorldMode ? this.openPhysics.suspensionY : this.physics.suspensionY,
        speedMps: curSpeedMps,
        isBraking,
        nitroActive,
        brakeHeat: openWorldMode ? this.openPhysics.brakeHeatGlow : this.physics.brakeHeatGlow,
      });

      this.pipeline.setSpeedFx(telem.speedRatio, nitroActive, settings.speedLines);

      audioManager.updateDrivingTelemetry({
        speedRatio: telem.speedRatio,
        rpmRatio: telem.rpmRatio,
        throttle: input.accelerate ? 1 : 0,
        braking: isBraking,
        drifting: isDrifting,
        nitroActive,
        gear: telem.gear,
        soundProfile: vehSpec.soundProfile,
        isElectric: vehSpec.soundProfile === 'ev',
        surface: surfaceType,
      });
    } else {
      this.vfxManager.setVisible(false);
      this.pipeline.setSpeedFx(0, false, false);
    }

    // HUD Sync (~20Hz)
    this.hudSyncTimer += dt;
    if (isPlaying && this.hudSyncTimer >= 0.05) {
      this.hudSyncTimer = 0;
      const envCfg = this.envManager.getEnvironmentConfig();
      const activeM = EXPLORATION_MISSIONS[this.missionIdx % EXPLORATION_MISSIONS.length];
      const activeMProgress =
        activeM.type === 'distance'
          ? Math.min(activeM.target, Math.floor(this.distanceMeters - this.missionStartDist))
          : activeM.type === 'near_miss'
            ? Math.min(activeM.target, this.nearMisses - this.missionStartNearMiss)
            : Math.min(activeM.target, Math.round(speedKmh));

      let activeLevelProgress = 0;
      if (levelDef) {
        switch (levelDef.objective.type) {
          case 'distance':
          case 'clean_run':
          case 'time_trial':
            activeLevelProgress = Math.floor(this.distanceMeters);
            break;
          case 'overtakes':
            activeLevelProgress = this.nearMisses;
            break;
          case 'score':
            activeLevelProgress = Math.floor(this.score);
            break;
          case 'speed_sustain':
            activeLevelProgress = Math.floor(this.sustainSpeedDist);
            break;
        }
      }

      const owRegion = REGIONS[this.openPhysics.lastSurface.regionId] ?? REGIONS.lumiere_city;
      const destLm = state.activeDestinationLandmarkId
        ? (WORLD_LANDMARKS.find((l) => l.id === state.activeDestinationLandmarkId) ?? null)
        : null;

      state.updateHud({
        speedKmh: Math.round(speedKmh),
        distanceMeters: Math.floor(this.distanceMeters),
        score: Math.floor(this.score),
        nitro: Math.round(openWorldMode ? this.openPhysics.nitro : this.physics.nitro),
        nitroActive: openWorldMode ? this.openPhysics.nitroActive : this.physics.nitroActive,
        integrity: Math.round(openWorldMode ? this.openPhysics.integrity : this.physics.integrity),
        vehicleKind: vehSpec.kind,
        vehicleName: vehSpec.name,
        environment: envCfg.id,
        environmentName: openWorldMode ? owRegion.name.toUpperCase() : envCfg.name,
        weatherLabel: this.envManager.getWeatherLabel(),
        timeOfDayLabel: this.envManager.getTimeOfDayLabel(),
        timeRemaining: this.timeRemaining !== null ? Math.max(0, Math.ceil(this.timeRemaining)) : null,
        lowSpeedWarningTimer:
          this.lowSpeedWarningTimer !== null
            ? Math.max(0, Number(this.lowSpeedWarningTimer.toFixed(1)))
            : null,
        nearMissCombo: this.nearMissCombo,
        nearMissCount: this.nearMisses,
        collisionsCount: this.collisionsCount,
        cameraMode: this.cameraMode,
        cameraLabel: CAMERA_LABELS[this.cameraMode],
        fps: this.currentFps,
        isDrifting: openWorldMode ? this.openPhysics.isDrifting : this.physics.isDrifting,
        isBraking: openWorldMode ? this.openPhysics.isBraking : this.physics.isBraking,
        leanAngleDeg: Math.round(
          THREE.MathUtils.radToDeg(openWorldMode ? this.openPhysics.leanRad : this.physics.leanRad),
        ),
        gear: telem.gear,
        rpmRatio: telem.rpmRatio,
        activeLevel: levelDef
          ? {
              id: levelDef.id,
              chapter: levelDef.chapter,
              title: levelDef.title,
              objectiveLabel: levelDef.objective.label,
              progress: Math.min(levelDef.objective.target, activeLevelProgress),
              target: levelDef.objective.target,
              unit: levelDef.objective.unit,
            }
          : null,
        activeMission: isCareer
          ? null
          : {
              title: activeM.title,
              progress: Math.max(0, activeMProgress),
              target: activeM.target,
              unit: activeM.unit,
              rewardVc: activeM.rewardVc,
            },
        isOpenWorld: openWorldMode,
        playerX: this.openPhysics.x,
        playerZ: this.openPhysics.z,
        playerHeading: this.openPhysics.headingYaw,
        roadName: openWorldMode ? this.openPhysics.lastSurface.roadName : this.roadManager.routeName,
        speedLimitKmh: openWorldMode ? this.openPhysics.lastSurface.speedLimitKmh : 0,
        regionId: owRegion.id,
        regionName: owRegion.name,
        onRoad: openWorldMode ? this.openPhysics.lastSurface.onRoad : true,
        activeDestination: destLm
          ? {
              id: destLm.id,
              name: destLm.name,
              x: destLm.x,
              z: destLm.z,
              distanceMeters: Math.round(
                Math.hypot(destLm.x - this.openPhysics.x, destLm.z - this.openPhysics.z),
              ),
            }
          : null,
        gpsRoutePoints: this.gpsRoutePoints,
        rivalHud: isRivalsPlaying ? this.lastRivalHud : null,
      });
    }

    this.pipeline.render();
    if (state.screen === 'loading') state.setScreen('menu');
  };

  public dispose() {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.pipeline.dispose();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    window.visualViewport?.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('blur', this.onFocusLost);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('deviceorientation', this.onDeviceOrientation);
    audioManager.setDrivingActive(false);
    this.openWorldBuilder.dispose();
    this.vfxManager.dispose();
    this.renderer.dispose();
    getTextureBundle().dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
