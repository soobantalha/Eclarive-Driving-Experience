import { create } from 'zustand';
import { sanitizeDisplayName } from '../analytics/visitorIdentity';
import { tryAutoMobileLandscape } from '../utils/mobileOrientation';
import { ACHIEVEMENTS } from '../data/achievements';
import { getLevelById } from '../data/levels';
import {
  createDefaultRivalSave,
  getRivalRoute,
  RIVAL_CHAMPIONSHIPS,
} from '../data/rivals';
import type {
  RivalRaceConfig,
  RivalRaceResults,
  RivalSaveData,
} from '../types/rivals';
import { DEFAULT_UPGRADES, getUpgradeCost, getVehicleById, VEHICLES } from '../data/vehicles';
import {
  AchievementDef,
  AnalyticsConsentState,
  DecalStyle,
  GameModeId,
  GameSettings,
  LiveHudState,
  MedalTier,
  PlayerProfile,
  RimStyle,
  RunSummary,
  SaveData,
  ScreenName,
  SiteRoute,
  UpgradeKey,
} from '../types/game';

const SAVE_KEY = 'eclarive_save_v1';
const LEGACY_SAVE_KEY = 'velocity_x_save_v1';
const TELEMETRY_OPT_OUT_KEY = 'eclarive_telemetry_opt_out';
const CONSENT_VERSION_ACTIVE = '1.2-notice';
const CONSENT_VERSION_RESTORED = '1.2-restored';
const CONSENT_VERSION_USER_OFF = '1.2-user-off';
/** V1.2 schema marker. The storage key stays the same so V1.0/V1.1 saves migrate in place. */
export const SAVE_SCHEMA_VERSION = '1.2.0';

const VALID_ROUTES: SiteRoute[] = [
  '/',
  '/play',
  '/website',
  '/about',
  '/contact',
  '/privacy',
  '/terms',
  '/accessibility',
];

export function parseRoute(pathname: string): SiteRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return (VALID_ROUTES.includes(clean as SiteRoute) ? clean : '/') as SiteRoute;
}

export function computePlayerLevel(xp: number): number {
  return Math.max(1, Math.floor(1 + Math.sqrt(Math.max(0, xp) / 220)));
}

export function computeFavoriteVehicleId(selections: Record<string, number>, fallback: string): string {
  let bestId = fallback;
  let bestCount = -1;
  for (const [id, count] of Object.entries(selections)) {
    if (count > bestCount) {
      bestCount = count;
      bestId = id;
    }
  }
  return bestId;
}

const DEFAULT_SETTINGS: GameSettings = {
  steeringSensitivity: 1.0,
  trafficDensity: 'medium',
  graphicsQuality: 'high',
  resolutionScale: 1,
  shadowsEnabled: true,
  reflectionsEnabled: true,
  fpsLimit: 60,
  weather: 'auto',
  timeOfDay: 'cycle',
  startingEnvironment: 'cycle',
  masterVolume: 0.75,
  engineVolume: 0.85,
  ambientVolume: 0.7,
  musicVolume: 0.42,
  sfxVolume: 0.85,
  muted: false,
  touchControls: 'auto',
  mobileControlMode: 'arrows',
  controlScale: 1.0,
  controlOpacity: 0.92,
  vibrationEnabled: true,
  hudTheme: 'neon',
  defaultCameraMode: 1,
  cameraFov: 64,
  cameraShake: true,
  units: 'kmh',
  hudVisible: true,
  minimapVisible: true,
  drivingAssist: true,
  tiltSteering: false,
  showFps: false,
  speedLines: true,
  language: 'en',
};

const DEFAULT_PROFILE: PlayerProfile = {
  driverName: '',
  analyticsConsent: 'pending',
  analyticsConsentVersion: CONSENT_VERSION_ACTIVE,
  analyticsConsentTimestamp: null,
};

const DEFAULT_SAVE: SaveData = {
  saveVersion: SAVE_SCHEMA_VERSION,
  credits: 2200,
  xp: 0,
  playerLevel: 1,
  selectedCarId: 'velox_v10',
  unlockedCars: ['velox_v10', 'solaris_coupe', 'strada_750'],
  carColors: {
    velox_v10: '#AEB7C5',
    solaris_coupe: '#18346E',
    strada_750: '#28303D',
  },
  vehicleRims: {
    velox_v10: 'y_spoke',
    solaris_coupe: 'track_5',
    strada_750: 'track_5',
  },
  vehicleDecals: {
    velox_v10: 'none',
    solaris_coupe: 'stripes',
    strada_750: 'apex',
  },
  vehicleSelections: { velox_v10: 1 },
  upgrades: {
    velox_v10: { ...DEFAULT_UPGRADES },
    solaris_coupe: { ...DEFAULT_UPGRADES },
    strada_750: { ...DEFAULT_UPGRADES },
  },
  bestDistance: 0,
  bestScore: 0,
  bestSpeedKmh: 0,
  totalDistance: 0,
  totalNearMisses: 0,
  totalPlaytimeSeconds: 0,
  totalRuns: 0,
  carDistanceMeters: 0,
  motorcycleDistanceMeters: 0,
  carTimeSeconds: 0,
  motorcycleTimeSeconds: 0,
  completedLevels: [],
  levelMedals: {},
  levelBestScores: {},
  modeBestDistance: {
    career: 0,
    open_world: 0,
    endless: 0,
    time_attack: 0,
    high_speed: 0,
    zen: 0,
    night_drive: 0,
    horizon_rivals: 0,
  },
  modeBestScore: {
    career: 0,
    open_world: 0,
    endless: 0,
    time_attack: 0,
    high_speed: 0,
    zen: 0,
    night_drive: 0,
    horizon_rivals: 0,
  },
  recentRuns: [],
  unlockedAchievements: [],
  discoveredLandmarks: [],
  visitedRegions: ['lumiere_city'],
  dailyChallengeDate: null,
  dailyChallengeCompleted: false,
  profile: { ...DEFAULT_PROFILE },
  settings: { ...DEFAULT_SETTINGS },
  rivals: createDefaultRivalSave(),
};

function loadSaveData(): SaveData {
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      raw = localStorage.getItem(LEGACY_SAVE_KEY);
    }
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const validIds = new Set(VEHICLES.map((v) => v.id));
    const mergedUnlocked = Array.from(
      new Set([
        'velox_v10',
        'solaris_coupe',
        'strada_750',
        ...(parsed.unlockedCars ?? []).filter((id) => validIds.has(id)),
      ])
    );
    const selectedId =
      parsed.selectedCarId && validIds.has(parsed.selectedCarId)
        ? parsed.selectedCarId
        : 'velox_v10';
    const xp = typeof parsed.xp === 'number' ? parsed.xp : 0;
    const rawSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
    };
    const migratedChase =
      typeof localStorage !== 'undefined' && localStorage.getItem('eclarive_chase_v2') === '1';
    if (typeof localStorage !== 'undefined' && !migratedChase) {
      rawSettings.defaultCameraMode = 1;
      rawSettings.mobileControlMode = 'arrows';
      try {
        localStorage.setItem('eclarive_chase_v2', '1');
      } catch {
        // ignore storage restrictions
      }
    }

    const hasDriverName = Boolean(parsed.profile?.driverName?.trim());
    const storedOptOut =
      typeof localStorage !== 'undefined' &&
      localStorage.getItem(TELEMETRY_OPT_OUT_KEY) === '1';
    const explicitOptOut =
      storedOptOut || parsed.profile?.analyticsConsentVersion === CONSENT_VERSION_USER_OFF;

    let resolvedConsent: AnalyticsConsentState = DEFAULT_PROFILE.analyticsConsent;
    let resolvedConsentVersion =
      parsed.profile?.analyticsConsentVersion || CONSENT_VERSION_ACTIVE;
    let resolvedConsentTimestamp = parsed.profile?.analyticsConsentTimestamp ?? null;
    let needsConsentPersist = false;

    if (explicitOptOut) {
      resolvedConsent = 'declined';
      resolvedConsentVersion = CONSENT_VERSION_USER_OFF;
    } else if (parsed.profile?.analyticsConsent === 'accepted') {
      resolvedConsent = 'accepted';
    } else if (hasDriverName) {
      // Recover existing 1.0/1.1 players whose telemetry was silently flipped
      // to 'declined' by the buggy 1.1-opt-in migration in commit c40a099.
      resolvedConsent = 'accepted';
      resolvedConsentVersion = CONSENT_VERSION_RESTORED;
      resolvedConsentTimestamp = new Date().toISOString();
      needsConsentPersist = true;
    } else {
      resolvedConsent = 'pending';
      resolvedConsentVersion = CONSENT_VERSION_ACTIVE;
    }

    const merged: SaveData = {
      ...DEFAULT_SAVE,
      ...parsed,
      saveVersion: SAVE_SCHEMA_VERSION,
      selectedCarId: selectedId,
      unlockedCars: mergedUnlocked,
      xp,
      playerLevel: computePlayerLevel(xp),
      modeBestDistance: {
        ...DEFAULT_SAVE.modeBestDistance,
        ...(parsed.modeBestDistance ?? {}),
      },
      modeBestScore: {
        ...DEFAULT_SAVE.modeBestScore,
        ...(parsed.modeBestScore ?? {}),
      },
      settings: rawSettings,
      unlockedAchievements: parsed.unlockedAchievements ?? [],
      discoveredLandmarks: parsed.discoveredLandmarks ?? [],
      visitedRegions: parsed.visitedRegions?.length ? parsed.visitedRegions : ['lumiere_city'],
      completedLevels: parsed.completedLevels ?? [],
      levelMedals: parsed.levelMedals ?? {},
      levelBestScores: parsed.levelBestScores ?? {},
      vehicleRims: { ...DEFAULT_SAVE.vehicleRims, ...(parsed.vehicleRims ?? {}) },
      vehicleDecals: { ...DEFAULT_SAVE.vehicleDecals, ...(parsed.vehicleDecals ?? {}) },
      vehicleSelections: { ...DEFAULT_SAVE.vehicleSelections, ...(parsed.vehicleSelections ?? {}) },
      profile: {
        ...DEFAULT_PROFILE,
        ...(parsed.profile ?? {}),
        analyticsConsent: resolvedConsent,
        analyticsConsentVersion: resolvedConsentVersion,
        analyticsConsentTimestamp: resolvedConsentTimestamp,
      },
      recentRuns: parsed.recentRuns ?? [],
      carColors: { ...DEFAULT_SAVE.carColors, ...(parsed.carColors ?? {}) },
      upgrades: { ...DEFAULT_SAVE.upgrades, ...(parsed.upgrades ?? {}) },
      rivals: {
        ...createDefaultRivalSave(),
        ...(parsed.rivals ?? {}),
        encounters: {
          ...createDefaultRivalSave().encounters,
          ...(parsed.rivals?.encounters ?? {}),
        },
        championships: { ...(parsed.rivals?.championships ?? {}) },
        processedSessionIds: parsed.rivals?.processedSessionIds ?? [],
        recentResults: parsed.rivals?.recentResults ?? [],
      },
    };
    if (needsConsentPersist) {
      persistSaveData(merged);
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

function persistSaveData(data: SaveData) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...data, saveVersion: SAVE_SCHEMA_VERSION }));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const INITIAL_HUD: LiveHudState = {
  speedKmh: 0,
  distanceMeters: 0,
  score: 0,
  bestDistanceMeters: 0,
  nitro: 100,
  nitroActive: false,
  integrity: 100,
  vehicleKind: 'car',
  vehicleName: 'Velox V10 Apex',
  environment: 'metropolitan',
  environmentName: 'METROPOLITAN HIGHWAY',
  weatherLabel: 'Clear',
  timeOfDayLabel: 'Daylight',
  timeRemaining: null,
  lowSpeedWarningTimer: null,
  nearMissCombo: 0,
  nearMissCount: 0,
  collisionsCount: 0,
  nearMissBanner: null,
  cameraMode: 1,
  cameraLabel: 'Chase Cam',
  fps: 60,
  isDrifting: false,
  isBraking: false,
  leanAngleDeg: 0,
  gear: 1,
  rpmRatio: 0.15,
  activeLevel: null,
  activeMission: null,
  missionCompletedToast: null,
  discoveryBanner: null,
  isOpenWorld: false,
  playerX: 0,
  playerZ: 48,
  playerHeading: 0,
  roadName: 'South Grand Expressway',
  speedLimitKmh: 110,
  regionId: 'lumiere_city',
  regionName: 'Lumière City',
  onRoad: true,
  activeDestination: null,
  gpsRoutePoints: [],
  rivalHud: null,
};

const DEFAULT_RIVAL_CONFIG: RivalRaceConfig = {
  subMode: 'quick_race',
  routeId: 'metropolitan_showdown',
  gridSize: 6,
  difficulty: 'professional',
  vehicleClass: 'super',
};

const MEDAL_RANK: Record<MedalTier, number> = { none: 0, bronze: 1, silver: 2, gold: 3 };

interface GameStoreState {
  siteRoute: SiteRoute;
  screen: ScreenName;
  selectedMode: GameModeId;
  activeLevelId: number;
  rivalConfig: RivalRaceConfig;
  lastRivalResults: RivalRaceResults | null;
  garageFilter: 'all' | 'car' | 'motorcycle';
  paused: boolean;
  worldMapOpen: boolean;
  missionsOpen: boolean;
  activeDestinationLandmarkId: string | null;
  runActive: boolean;
  runKey: number;
  lastRunSummary: RunSummary | null;
  creditsOpen: boolean;
  orientationModalOpen: boolean;
  orientationModalMessage: string | null;
  achievementToast: AchievementDef | null;
  save: SaveData;
  hud: LiveHudState;

  navigate: (route: SiteRoute, hash?: string) => void;
  syncRouteFromBrowser: () => void;
  setScreen: (screen: ScreenName) => void;
  setGarageFilter: (filter: 'all' | 'car' | 'motorcycle') => void;
  setSelectedMode: (mode: GameModeId) => void;
  setActiveLevelId: (levelId: number) => void;
  setRivalConfig: (partial: Partial<RivalRaceConfig>) => void;
  startRivalRace: (config?: RivalRaceConfig) => void;
  completeRivalRace: (results: RivalRaceResults) => void;
  claimChampionshipReward: (championshipId: string) => boolean;
  startGame: (mode?: GameModeId) => void;
  startCareerLevel: (levelId: number) => void;
  restartGame: () => void;
  setPaused: (paused: boolean) => void;
  setWorldMapOpen: (open: boolean) => void;
  setMissionsOpen: (open: boolean) => void;
  setDestinationLandmark: (landmarkId: string | null) => void;
  setDriverEntry: (name: string, consent: AnalyticsConsentState) => void;
  updateDriverName: (name: string) => void;
  setAnalyticsConsent: (consent: AnalyticsConsentState) => void;
  recordLandmarkDiscovery: (landmarkId: string, rewardVc: number) => boolean;
  recordRegionVisit: (regionId: string) => boolean;
  setCreditsOpen: (open: boolean) => void;
  setOrientationModal: (open: boolean, message?: string | null) => void;
  clearAchievementToast: () => void;
  updateHud: (partial: Partial<LiveHudState>) => void;
  awardMissionCredits: (amount: number) => void;

  selectCar: (carId: string) => void;
  purchaseCar: (carId: string) => boolean;
  setCarColor: (carId: string, hex: string) => void;
  setVehicleRim: (carId: string, rim: RimStyle) => void;
  setVehicleDecal: (carId: string, decal: DecalStyle) => void;
  upgradeCar: (carId: string, key: UpgradeKey) => boolean;
  updateSettings: (partial: Partial<GameSettings>) => void;
  resetSettings: () => void;
  resetProgress: () => void;

  unlockAchievement: (id: string) => void;
  completeRun: (summary: Omit<RunSummary, 'isNewBestDistance' | 'isNewBestScore' | 'timestamp'>) => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  siteRoute: typeof window !== 'undefined' ? parseRoute(window.location.pathname) : '/',
  screen: 'loading',
  selectedMode: 'horizon_rivals',
  activeLevelId: 1,
  rivalConfig: { ...DEFAULT_RIVAL_CONFIG },
  lastRivalResults: null,
  garageFilter: 'all',
  paused: false,
  worldMapOpen: false,
  missionsOpen: false,
  activeDestinationLandmarkId: null,
  runActive: false,
  runKey: 0,
  lastRunSummary: null,
  creditsOpen: false,
  orientationModalOpen: false,
  orientationModalMessage: null,
  achievementToast: null,
  save: loadSaveData(),
  hud: { ...INITIAL_HUD },

  navigate: (route, hash) => {
    const targetUrl = hash ? `${route}${hash}` : route;
    if (typeof window !== 'undefined') {
      if (window.location.pathname !== route || (hash && window.location.hash !== hash)) {
        window.history.pushState({}, '', targetUrl);
      }
      if (hash) {
        setTimeout(() => {
          const id = hash.replace('#', '');
          const el = document.getElementById(id);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
    set((s) => {
      const isGame = route === '/' || route === '/play';
      return {
        siteRoute: route,
        paused: false,
        runActive: isGame ? s.runActive : false,
        screen: isGame && s.screen === 'loading' ? 'loading' : isGame ? s.screen : 'menu',
      };
    });
  },

  syncRouteFromBrowser: () => {
    if (typeof window === 'undefined') return;
    const route = parseRoute(window.location.pathname);
    const isGame = route === '/' || route === '/play';
    set((s) => ({
      siteRoute: route,
      paused: false,
      runActive: isGame ? s.runActive : false,
    }));
  },

  setScreen: (screen) =>
    set((s) => ({
      screen,
      paused: screen === 'settings' ? s.runActive : screen === 'playing' && s.screen === 'settings' ? true : false,
      runActive: screen === 'playing' || screen === 'settings' ? s.runActive : false,
      lastRunSummary: screen === 'playing' ? s.lastRunSummary : null,
    })),

  setGarageFilter: (garageFilter) => set({ garageFilter }),
  setSelectedMode: (selectedMode) => set({ selectedMode }),
  setActiveLevelId: (activeLevelId) => set({ activeLevelId }),
  setRivalConfig: (partial) => set((s) => ({ rivalConfig: { ...s.rivalConfig, ...partial } })),

  startRivalRace: (config) => {
    const state = get();
    const cfg = config ?? state.rivalConfig;
    const route = getRivalRoute(cfg.routeId);
    // Keep car races cleanly separated from motorcycles
    let chosenId = state.save.selectedCarId;
    if (getVehicleById(chosenId).kind !== 'car') {
      const firstCar = state.save.unlockedCars.find((id) => getVehicleById(id).kind === 'car');
      if (firstCar) {
        chosenId = firstCar;
        get().selectCar(firstCar);
      }
    }
    const veh = getVehicleById(chosenId);
    tryAutoMobileLandscape();
    if (typeof window !== 'undefined' && window.location.pathname !== '/play') {
      window.history.pushState({}, '', '/play');
    }
    set((s) => ({
      siteRoute: '/play',
      selectedMode: 'horizon_rivals',
      rivalConfig: cfg,
      screen: 'playing',
      paused: false,
      runActive: true,
      runKey: s.runKey + 1,
      lastRunSummary: null,
      lastRivalResults: null,
      hud: {
        ...INITIAL_HUD,
        vehicleKind: veh.kind,
        vehicleName: veh.name,
        environment: route.environment,
        environmentName: route.name,
        rivalHud: null,
      },
    }));
  },

  completeRivalRace: (results) => {
    const { save } = get();
    const rSave: RivalSaveData = save.rivals ?? createDefaultRivalSave();
    // Idempotency guard: prevent duplicate rewards / points on refresh or double trigger
    if (rSave.processedSessionIds.includes(results.sessionId)) {
      set({ runActive: false, paused: false, lastRivalResults: results });
      return;
    }

    const won = results.position === 1;
    const podium = results.position <= 3;
    const nextXp = save.xp + results.xpEarned;
    const nextEncounters = { ...rSave.encounters };
    if (results.rivalId) {
      const prev = nextEncounters[results.rivalId] ?? {
        rivalId: results.rivalId,
        encounters: 0,
        playerWins: 0,
        rivalWins: 0,
        bestTimeSeconds: null,
        lastOutcome: null,
        lastEncounterAt: null,
      };
      nextEncounters[results.rivalId] = {
        ...prev,
        encounters: prev.encounters + 1,
        playerWins: prev.playerWins + (won ? 1 : 0),
        rivalWins: prev.rivalWins + (won ? 0 : 1),
        bestTimeSeconds:
          won && (prev.bestTimeSeconds == null || results.raceTimeSec < prev.bestTimeSeconds)
            ? results.raceTimeSec
            : prev.bestTimeSeconds,
        lastOutcome: won ? 'win' : 'loss',
        lastEncounterAt: Date.now(),
      };
    }

    const nextChamps = { ...rSave.championships };
    if (results.championshipId && results.championshipEventIndex != null) {
      const champDef = RIVAL_CHAMPIONSHIPS.find((c) => c.id === results.championshipId);
      const prevC = nextChamps[results.championshipId] ?? {
        championshipId: results.championshipId,
        completedEventIndices: [],
        pointsByDriver: {},
        rewardClaimed: false,
        finished: false,
      };
      const doneIdx = prevC.completedEventIndices.includes(results.championshipEventIndex)
        ? prevC.completedEventIndices
        : [...prevC.completedEventIndices, results.championshipEventIndex];
      const nextPts = { ...prevC.pointsByDriver };
      const ptsTable = champDef?.pointsTable ?? [15, 12, 10, 8, 6, 4, 2, 1];
      if (!prevC.completedEventIndices.includes(results.championshipEventIndex)) {
        for (const st of results.standings) {
          const key = st.isPlayer ? 'YOU' : st.name;
          nextPts[key] = (nextPts[key] ?? 0) + (ptsTable[st.position - 1] ?? 1);
        }
      }
      const isFinished = champDef ? doneIdx.length >= champDef.events.length : false;
      nextChamps[results.championshipId] = {
        ...prevC,
        completedEventIndices: doneIdx,
        pointsByDriver: nextPts,
        finished: isFinished,
      };
    }

    const nextRivals: RivalSaveData = {
      ...rSave,
      racesCompleted: rSave.racesCompleted + 1,
      wins: rSave.wins + (won ? 1 : 0),
      podiums: rSave.podiums + (podium ? 1 : 0),
      cleanRaces: rSave.cleanRaces + (results.cleanDriving ? 1 : 0),
      legendaryWins: rSave.legendaryWins + (won && results.difficulty === 'legendary' ? 1 : 0),
      processedSessionIds: [results.sessionId, ...rSave.processedSessionIds].slice(0, 60),
      encounters: nextEncounters,
      championships: nextChamps,
      recentResults: [results, ...rSave.recentResults].slice(0, 20),
    };

    const playerDistM = results.standings.find((s) => s.isPlayer)?.distanceMeters ?? 0;
    const raceScore = Math.max(
      0,
      Math.round(playerDistM * 1.6 + results.overtakesGained * 250 + (won ? 1500 : podium ? 750 : 250))
    );
    const next: SaveData = {
      ...save,
      credits: save.credits + results.creditsEarned,
      xp: nextXp,
      playerLevel: computePlayerLevel(nextXp),
      bestDistance: Math.max(save.bestDistance, playerDistM),
      bestScore: Math.max(save.bestScore, raceScore),
      bestSpeedKmh: Math.max(save.bestSpeedKmh, results.maxSpeedKmh),
      totalDistance: save.totalDistance + playerDistM,
      totalNearMisses: save.totalNearMisses + results.overtakesGained,
      totalRuns: save.totalRuns + 1,
      totalPlaytimeSeconds: save.totalPlaytimeSeconds + Math.round(results.raceTimeSec),
      carDistanceMeters: save.carDistanceMeters + playerDistM,
      carTimeSeconds: save.carTimeSeconds + Math.round(results.raceTimeSec),
      modeBestDistance: {
        ...save.modeBestDistance,
        horizon_rivals: Math.max(save.modeBestDistance.horizon_rivals ?? 0, playerDistM),
      },
      modeBestScore: {
        ...save.modeBestScore,
        horizon_rivals: Math.max(save.modeBestScore.horizon_rivals ?? 0, raceScore),
      },
      rivals: nextRivals,
    };

    persistSaveData(next);
    set({
      save: next,
      runActive: false,
      paused: false,
      lastRivalResults: results,
    });

    if (won) get().unlockAchievement('rivals_first_win');
    if (podium) get().unlockAchievement('rivals_first_podium');
    if (nextRivals.wins >= 5) get().unlockAchievement('rivals_five_wins');
    if (won && results.difficulty === 'legendary') get().unlockAchievement('rivals_legendary_win');
    if (won && results.subMode === 'duel') get().unlockAchievement('rivals_duel_champion');
    if (won && results.cleanDriving) get().unlockAchievement('rivals_clean_specialist');
  },

  claimChampionshipReward: (championshipId) => {
    const { save } = get();
    const rSave = save.rivals ?? createDefaultRivalSave();
    const def = RIVAL_CHAMPIONSHIPS.find((c) => c.id === championshipId);
    const prog = rSave.championships[championshipId];
    if (!def || !prog || !prog.finished || prog.rewardClaimed) return false;
    const nextXp = save.xp + def.completionXp;
    const nextRivals: RivalSaveData = {
      ...rSave,
      championshipsCompleted: rSave.championshipsCompleted + 1,
      championships: {
        ...rSave.championships,
        [championshipId]: { ...prog, rewardClaimed: true },
      },
    };
    const next: SaveData = {
      ...save,
      credits: save.credits + def.completionCredits,
      xp: nextXp,
      playerLevel: computePlayerLevel(nextXp),
      rivals: nextRivals,
    };
    persistSaveData(next);
    set({ save: next });
    get().unlockAchievement('rivals_first_championship');
    return true;
  },

  startGame: (mode) => {
    const state = get();
    const activeMode = mode ?? state.selectedMode;
    const bestForMode = state.save.modeBestDistance[activeMode] ?? 0;
    const veh = getVehicleById(state.save.selectedCarId);

    tryAutoMobileLandscape();

    if (typeof window !== 'undefined' && window.location.pathname !== '/play') {
      window.history.pushState({}, '', '/play');
    }
    set((s) => ({
      siteRoute: '/play',
      selectedMode: activeMode,
      screen: 'playing',
      paused: false,
      runActive: true,
      runKey: s.runKey + 1,
      lastRunSummary: null,
      hud: {
        ...INITIAL_HUD,
        vehicleKind: veh.kind,
        vehicleName: veh.name,
        bestDistanceMeters: bestForMode,
        isOpenWorld: activeMode === 'open_world',
      },
    }));
  },

  startCareerLevel: (levelId) => {
    const lvl = getLevelById(levelId);
    const state = get();
    // Auto-select compatible vehicle if current vehicle does not match restriction
    let chosenId = state.save.selectedCarId;
    const currentVeh = getVehicleById(chosenId);
    if (lvl.vehicleRestriction !== 'any' && currentVeh.kind !== lvl.vehicleRestriction) {
      const compatible = state.save.unlockedCars.find(
        (id) => getVehicleById(id).kind === lvl.vehicleRestriction
      );
      if (compatible) {
        chosenId = compatible;
        get().selectCar(compatible);
      }
    }
    const veh = getVehicleById(chosenId);
    tryAutoMobileLandscape();
    if (typeof window !== 'undefined' && window.location.pathname !== '/play') {
      window.history.pushState({}, '', '/play');
    }
    set((s) => ({
      siteRoute: '/play',
      selectedMode: 'career',
      activeLevelId: lvl.id,
      screen: 'playing',
      paused: false,
      runActive: true,
      runKey: s.runKey + 1,
      lastRunSummary: null,
      hud: {
        ...INITIAL_HUD,
        vehicleKind: veh.kind,
        vehicleName: veh.name,
        environment: lvl.environment,
        activeLevel: {
          id: lvl.id,
          chapter: lvl.chapter,
          title: lvl.title,
          objectiveLabel: lvl.objective.label,
          progress: 0,
          target: lvl.objective.target,
          unit: lvl.objective.unit,
        },
      },
    }));
  },

  restartGame: () => {
    const state = get();
    if (state.selectedMode === 'career') {
      state.startCareerLevel(state.activeLevelId);
      return;
    }
    state.startGame(state.selectedMode);
  },

  setPaused: (paused) => set({ paused }),
  setWorldMapOpen: (worldMapOpen) => set({ worldMapOpen }),
  setMissionsOpen: (missionsOpen) => set({ missionsOpen }),
  setDestinationLandmark: (activeDestinationLandmarkId) => set({ activeDestinationLandmarkId }),

  setDriverEntry: (rawName, consent) => {
    const clean = sanitizeDisplayName(rawName);
    if (!clean) return;
    if (typeof localStorage !== 'undefined') {
      try {
        if (consent === 'declined') localStorage.setItem(TELEMETRY_OPT_OUT_KEY, '1');
        else localStorage.removeItem(TELEMETRY_OPT_OUT_KEY);
      } catch {
        // ignore storage errors
      }
    }
    const { save } = get();
    const next: SaveData = {
      ...save,
      profile: {
        driverName: clean,
        analyticsConsent: consent,
        analyticsConsentVersion: consent === 'declined' ? CONSENT_VERSION_USER_OFF : CONSENT_VERSION_ACTIVE,
        analyticsConsentTimestamp: new Date().toISOString(),
      },
    };
    persistSaveData(next);
    set({ save: next });
  },

  updateDriverName: (rawName) => {
    const clean = sanitizeDisplayName(rawName);
    if (!clean) return;
    const { save } = get();
    const next: SaveData = {
      ...save,
      profile: { ...save.profile, driverName: clean },
    };
    persistSaveData(next);
    set({ save: next });
  },

  setAnalyticsConsent: (consent) => {
    if (typeof localStorage !== 'undefined') {
      try {
        if (consent === 'declined') localStorage.setItem(TELEMETRY_OPT_OUT_KEY, '1');
        else localStorage.removeItem(TELEMETRY_OPT_OUT_KEY);
      } catch {
        // ignore storage errors
      }
    }
    const { save } = get();
    const next: SaveData = {
      ...save,
      profile: {
        ...save.profile,
        analyticsConsent: consent,
        analyticsConsentVersion: consent === 'declined' ? CONSENT_VERSION_USER_OFF : CONSENT_VERSION_ACTIVE,
        analyticsConsentTimestamp: new Date().toISOString(),
      },
    };
    persistSaveData(next);
    set({ save: next });
  },

  recordLandmarkDiscovery: (landmarkId, rewardVc) => {
    const { save } = get();
    if (save.discoveredLandmarks.includes(landmarkId)) return false;
    const next: SaveData = {
      ...save,
      credits: save.credits + rewardVc,
      discoveredLandmarks: [...save.discoveredLandmarks, landmarkId],
    };
    persistSaveData(next);
    set({ save: next });
    return true;
  },

  recordRegionVisit: (regionId) => {
    const { save } = get();
    if (save.visitedRegions.includes(regionId)) return false;
    const next: SaveData = {
      ...save,
      visitedRegions: [...save.visitedRegions, regionId],
    };
    persistSaveData(next);
    set({ save: next });
    return true;
  },

  setCreditsOpen: (creditsOpen) => set({ creditsOpen }),
  setOrientationModal: (orientationModalOpen, message = null) =>
    set({ orientationModalOpen, orientationModalMessage: message }),
  clearAchievementToast: () => set({ achievementToast: null }),

  updateHud: (partial) =>
    set((s) => ({
      hud: { ...s.hud, ...partial },
    })),

  awardMissionCredits: (amount) => {
    const { save } = get();
    const next: SaveData = { ...save, credits: save.credits + amount };
    persistSaveData(next);
    set({ save: next });
  },

  selectCar: (carId) => {
    const { save } = get();
    if (!save.unlockedCars.includes(carId)) return;
    const prevCount = save.vehicleSelections[carId] ?? 0;
    const next: SaveData = {
      ...save,
      selectedCarId: carId,
      vehicleSelections: { ...save.vehicleSelections, [carId]: prevCount + 1 },
    };
    persistSaveData(next);
    set({ save: next });
  },

  purchaseCar: (carId) => {
    const { save } = get();
    if (save.unlockedCars.includes(carId)) {
      get().selectCar(carId);
      return true;
    }
    const car = getVehicleById(carId);
    if (save.credits < car.price) return false;
    const unlockedCars = [...save.unlockedCars, carId];
    const next: SaveData = {
      ...save,
      credits: save.credits - car.price,
      selectedCarId: carId,
      unlockedCars,
      carColors: { ...save.carColors, [carId]: car.defaultColor },
      vehicleRims: { ...save.vehicleRims, [carId]: car.defaultRim },
      vehicleSelections: {
        ...save.vehicleSelections,
        [carId]: (save.vehicleSelections[carId] ?? 0) + 1,
      },
      upgrades: {
        ...save.upgrades,
        [carId]: save.upgrades[carId] ?? { ...DEFAULT_UPGRADES },
      },
    };
    persistSaveData(next);
    set({ save: next });
    if (unlockedCars.length >= 6) {
      get().unlockAchievement('collector');
    }
    return true;
  },

  setCarColor: (carId, hex) => {
    const { save } = get();
    const next: SaveData = {
      ...save,
      carColors: { ...save.carColors, [carId]: hex },
    };
    persistSaveData(next);
    set({ save: next });
  },

  setVehicleRim: (carId, rim) => {
    const { save } = get();
    const next: SaveData = {
      ...save,
      vehicleRims: { ...save.vehicleRims, [carId]: rim },
    };
    persistSaveData(next);
    set({ save: next });
  },

  setVehicleDecal: (carId, decal) => {
    const { save } = get();
    const next: SaveData = {
      ...save,
      vehicleDecals: { ...save.vehicleDecals, [carId]: decal },
    };
    persistSaveData(next);
    set({ save: next });
  },

  upgradeCar: (carId, key) => {
    const { save } = get();
    if (!save.unlockedCars.includes(carId)) return false;
    const currentUpgrades = save.upgrades[carId] ?? { ...DEFAULT_UPGRADES };
    const lvl = currentUpgrades[key] ?? 1;
    if (lvl >= 5) return false;
    const cost = getUpgradeCost(key, lvl);
    if (save.credits < cost) return false;

    const newLvl = lvl + 1;
    const next: SaveData = {
      ...save,
      credits: save.credits - cost,
      upgrades: {
        ...save.upgrades,
        [carId]: { ...currentUpgrades, [key]: newLvl },
      },
    };
    persistSaveData(next);
    set({ save: next });
    if (newLvl >= 5) {
      get().unlockAchievement('maxed_out');
    }
    return true;
  },

  updateSettings: (partial) => {
    const { save } = get();
    const next: SaveData = {
      ...save,
      settings: { ...save.settings, ...partial },
    };
    persistSaveData(next);
    set({ save: next });
  },

  resetSettings: () => {
    const { save } = get();
    const next: SaveData = {
      ...save,
      settings: { ...DEFAULT_SETTINGS },
    };
    persistSaveData(next);
    set({ save: next });
  },

  resetProgress: () => {
    const fresh = structuredClone(DEFAULT_SAVE);
    fresh.settings = { ...get().save.settings };
    fresh.profile = { ...get().save.profile };
    persistSaveData(fresh);
    set({ save: fresh });
  },

  unlockAchievement: (id) => {
    const { save } = get();
    if (save.unlockedAchievements.includes(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    const next: SaveData = {
      ...save,
      credits: save.credits + def.rewardCredits,
      unlockedAchievements: [...save.unlockedAchievements, id],
    };
    persistSaveData(next);
    set({ save: next, achievementToast: def });
  },

  completeRun: (raw) => {
    const { save } = get();
    const prevModeBestDist = save.modeBestDistance[raw.mode] ?? 0;
    const prevModeBestScore = save.modeBestScore[raw.mode] ?? 0;
    const isNewBestDistance = raw.distanceMeters > prevModeBestDist;
    const isNewBestScore = raw.score > prevModeBestScore;

    const summary: RunSummary = {
      ...raw,
      isNewBestDistance,
      isNewBestScore,
      timestamp: Date.now(),
    };

    const newTotalDistance = save.totalDistance + raw.distanceMeters;
    const newTotalNearMisses = save.totalNearMisses + raw.nearMisses;
    const newXp = save.xp + raw.xpEarned;
    const newLevel = computePlayerLevel(newXp);

    const isMoto = raw.vehicleKind === 'motorcycle';
    const nextCarDist = save.carDistanceMeters + (isMoto ? 0 : raw.distanceMeters);
    const nextMotoDist = save.motorcycleDistanceMeters + (isMoto ? raw.distanceMeters : 0);
    const nextCarTime = save.carTimeSeconds + (isMoto ? 0 : raw.durationSeconds);
    const nextMotoTime = save.motorcycleTimeSeconds + (isMoto ? raw.durationSeconds : 0);

    let completedLevels = save.completedLevels;
    let levelMedals = save.levelMedals;
    let levelBestScores = save.levelBestScores;
    let unlockedCars = save.unlockedCars;
    const carColors = { ...save.carColors };
    const vehicleRims = { ...save.vehicleRims };
    const upgrades = { ...save.upgrades };

    if (raw.mode === 'career' && raw.levelId && raw.levelPassed) {
      const lid = raw.levelId;
      if (!completedLevels.includes(lid)) {
        completedLevels = [...completedLevels, lid];
      }
      const prevMedal = levelMedals[lid] ?? 'none';
      const earned = raw.medalEarned ?? 'bronze';
      if (MEDAL_RANK[earned] > MEDAL_RANK[prevMedal]) {
        levelMedals = { ...levelMedals, [lid]: earned };
      }
      levelBestScores = {
        ...levelBestScores,
        [lid]: Math.max(levelBestScores[lid] ?? 0, raw.score),
      };

      const levelDef = getLevelById(lid);
      if (levelDef.rewards.unlockVehicleId && !unlockedCars.includes(levelDef.rewards.unlockVehicleId)) {
        const rewardVeh = getVehicleById(levelDef.rewards.unlockVehicleId);
        unlockedCars = [...unlockedCars, rewardVeh.id];
        carColors[rewardVeh.id] = rewardVeh.defaultColor;
        vehicleRims[rewardVeh.id] = rewardVeh.defaultRim;
        upgrades[rewardVeh.id] = { ...DEFAULT_UPGRADES };
      }
    }

    // Daily challenge check: complete >= 2,000 m with >= 5 near misses today
    const todayKey = new Date().toISOString().slice(0, 10);
    const dailyAlreadyDone = save.dailyChallengeDate === todayKey && save.dailyChallengeCompleted;
    const dailyHitToday = raw.distanceMeters >= 2000 && raw.nearMisses >= 5;
    const dailyBonusVc = !dailyAlreadyDone && dailyHitToday ? 600 : 0;

    const next: SaveData = {
      ...save,
      credits: save.credits + raw.creditsEarned + dailyBonusVc,
      xp: newXp,
      playerLevel: newLevel,
      unlockedCars,
      carColors,
      vehicleRims,
      upgrades,
      bestDistance: Math.max(save.bestDistance, raw.distanceMeters),
      bestScore: Math.max(save.bestScore, raw.score),
      bestSpeedKmh: Math.max(save.bestSpeedKmh, raw.maxSpeedKmh),
      totalDistance: newTotalDistance,
      totalNearMisses: newTotalNearMisses,
      totalPlaytimeSeconds: save.totalPlaytimeSeconds + raw.durationSeconds,
      totalRuns: save.totalRuns + 1,
      carDistanceMeters: nextCarDist,
      motorcycleDistanceMeters: nextMotoDist,
      carTimeSeconds: nextCarTime,
      motorcycleTimeSeconds: nextMotoTime,
      completedLevels,
      levelMedals,
      levelBestScores,
      dailyChallengeDate: dailyHitToday || dailyAlreadyDone ? todayKey : save.dailyChallengeDate,
      dailyChallengeCompleted: dailyAlreadyDone || dailyHitToday,
      modeBestDistance: {
        ...save.modeBestDistance,
        [raw.mode]: Math.max(prevModeBestDist, raw.distanceMeters),
      },
      modeBestScore: {
        ...save.modeBestScore,
        [raw.mode]: Math.max(prevModeBestScore, raw.score),
      },
      recentRuns: [summary, ...save.recentRuns].slice(0, 18),
    };

    persistSaveData(next);
    set({
      save: next,
      runActive: false,
      paused: false,
      lastRunSummary: summary,
    });

    if (raw.distanceMeters >= 1000) get().unlockAchievement('first_1km');
    if (raw.distanceMeters >= 5000) get().unlockAchievement('highway_explorer');
    if (raw.maxSpeedKmh >= 300) get().unlockAchievement('speed_demon');
    if (raw.nearMisses >= 25 || newTotalNearMisses >= 100) {
      get().unlockAchievement('near_miss_master');
    }
    if (nextMotoDist >= 10000) get().unlockAchievement('two_wheel_ace');
    if ([1, 2, 3, 4, 5].every((id) => completedLevels.includes(id))) {
      get().unlockAchievement('career_chapter_1');
    }
    if (unlockedCars.length >= 6) {
      get().unlockAchievement('collector');
    }
  },
}));
