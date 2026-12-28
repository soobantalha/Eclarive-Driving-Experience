import type { RivalLiveHud, RivalSaveData } from './rivals';

export type SiteRoute =
  | '/'
  | '/play'
  | '/website'
  | '/about'
  | '/contact'
  | '/privacy'
  | '/terms'
  | '/accessibility';

export type ScreenName =
  | 'loading'
  | 'menu'
  | 'career'
  | 'modes'
  | 'rivals'
  | 'showroom'
  | 'garage'
  | 'challenges'
  | 'statistics'
  | 'playing'
  | 'leaderboard'
  | 'settings'
  | 'howtoplay';

export type GameModeId =
  | 'career'
  | 'open_world'
  | 'endless'
  | 'time_attack'
  | 'high_speed'
  | 'zen'
  | 'night_drive'
  | 'horizon_rivals';

export type EnvironmentId =
  | 'metropolitan'
  | 'night_city'
  | 'coastal'
  | 'mountain'
  | 'desert'
  | 'forest'
  | 'rainy'
  | 'boulevard'
  | 'industrial'
  | 'sunrise';

export type WeatherType = 'auto' | 'clear' | 'rain' | 'light_fog' | 'heavy_fog';

export type TimeOfDaySetting = 'cycle' | 'dawn' | 'day' | 'sunset' | 'night';

export type TrafficDensity = 'low' | 'medium' | 'high' | 'extreme';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

/**
 * 0: First-Person Cockpit / Rider Handlebar View (primary)
 * 1: Dynamic Chase Cam
 * 2: Close Rear Cam
 * 3: Hood / Nose Cam
 * 4: Cinematic Cam
 */
export type CameraMode = 0 | 1 | 2 | 3 | 4;

export type VehicleKind = 'car' | 'motorcycle';

export type VehicleCategory =
  | 'supercar'
  | 'hypercar'
  | 'sports'
  | 'luxury'
  | 'offroad'
  | 'superbike'
  | 'sportbike'
  | 'naked'
  | 'touring'
  | 'adventure'
  | 'cafe_racer'
  | 'sport_touring';

export type CarBodyStyle =
  | 'coupe'
  | 'supercar'
  | 'roadster'
  | 'track'
  | 'sedan'
  | 'grand_tourer'
  | 'suv'
  | 'rally'
  | 'hypercar'
  | 'prototype'
  | 'electric';

export type MotorcycleBodyStyle =
  | 'superbike'
  | 'sportbike'
  | 'naked'
  | 'touring'
  | 'adventure'
  | 'cafe_racer'
  | 'sport_touring';

export type VehicleBodyStyle = CarBodyStyle | MotorcycleBodyStyle;

export type RimStyle =
  | 'y_spoke'
  | 'turbine'
  | 'track_5'
  | 'classic_mesh'
  | 'adventure_spoke';

export type DecalStyle =
  | 'none'
  | 'stripes'
  | 'apex'
  | 'carbon_hood'
  | 'number_01';

export type SoundProfile =
  | 'v10'
  | 'v8'
  | 'hyper'
  | 'ev'
  | 'gt'
  | 'inline4'
  | 'twin'
  | 'triple';

export type UpgradeKey = 'engine' | 'tires' | 'brakes' | 'handling' | 'nitro';

export type UpgradeLevels = Record<UpgradeKey, number>; // 1..5

export interface VehicleUnlockRule {
  type: 'starter' | 'credits' | 'level';
  levelRequired?: number;
  label: string;
}

export interface VehicleSpec {
  id: string;
  name: string;
  seriesLabel: string;
  kind: VehicleKind;
  category: VehicleCategory;
  categoryLabel: string;
  bodyStyle: VehicleBodyStyle;
  performanceClass: 'S+' | 'S' | 'A+' | 'A' | 'B';
  price: number;
  unlockRule: VehicleUnlockRule;
  modelAsset?: string; // Optional external GLB path
  description: string;
  defaultColor: string;
  accentColor: string;
  defaultRim: RimStyle;
  soundProfile: SoundProfile;
  hasCockpit: boolean;
  qualityStatus: 'validated';
  powerPs?: number;
  zeroToHundredSec?: number;
  drivetrain?: 'AWD' | 'RWD' | '4WD' | '2WD';
  features?: string[];
  // Simulated gameplay balance stats (0..100+ UI scale, grounded in engine physics)
  stats: {
    topSpeed: number;
    acceleration: number;
    handling: number;
    braking: number;
    massKg: number;
  };
  dimensions: {
    width: number;
    height: number;
    length: number;
    wheelRadius: number;
    wheelbase: number;
  };
}

// Backwards-compatible type alias
export type CarSpec = VehicleSpec;

export type MedalTier = 'none' | 'bronze' | 'silver' | 'gold';

export type RoadCurveProfile =
  | 'gentle'
  | 'scurve'
  | 'alpine'
  | 'coastal_bend'
  | 'tunnel_run'
  | 'bridge_span';

export interface CareerLevelDef {
  id: number;
  chapter: number;
  chapterTitle: string;
  title: string;
  subtitle: string;
  environment: EnvironmentId;
  timeOfDay: Exclude<TimeOfDaySetting, 'cycle'>;
  weather: Exclude<WeatherType, 'auto'>;
  roadProfile: RoadCurveProfile;
  trafficDensity: TrafficDensity;
  hasTunnels: boolean;
  hasBridges: boolean;
  twoWayTraffic: boolean;
  vehicleRestriction: 'any' | 'car' | 'motorcycle';
  difficulty: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  objective: {
    type: 'distance' | 'overtakes' | 'score' | 'clean_run' | 'time_trial' | 'speed_sustain';
    target: number;
    unit: string;
    label: string;
    timeLimitSeconds?: number;
    minSpeedKmh?: number;
    maxCollisions?: number;
  };
  medals: {
    bronze: number;
    silver: number;
    gold: number;
    metric: 'score' | 'time_left' | 'overtakes' | 'distance';
  };
  rewards: {
    credits: number;
    xp: number;
    unlockVehicleId?: string;
  };
  unlockAfterLevelId: number | null;
}

export interface GameModeConfig {
  id: GameModeId;
  name: string;
  tagline: string;
  description: string;
  scoreMultiplier: number;
  creditMultiplier: number;
  hasCollisions: boolean;
  timeLimitSeconds?: number;
  minSpeedKmh?: number;
  trafficMultiplier: number;
  lockedTime?: 'night';
  accentColor: string;
}

export interface EnvironmentConfig {
  id: EnvironmentId;
  name: string;
  subtitle: string;
  roadTint: string;
  shoulderColor: string;
  groundColor: string;
  fogDayColor: string;
  fogNightColor: string;
  skyTopDay: string;
  skyHorizonDay: string;
  skyTopNight: string;
  skyHorizonNight: string;
  accentColor: string;
  wetRoadFactor: number;
}

export interface GameSettings {
  steeringSensitivity: number;
  trafficDensity: TrafficDensity;
  graphicsQuality: GraphicsQuality;
  resolutionScale: 0.75 | 1 | 1.25;
  shadowsEnabled: boolean;
  reflectionsEnabled: boolean;
  fpsLimit: 30 | 60 | 120;
  weather: WeatherType;
  timeOfDay: TimeOfDaySetting;
  startingEnvironment: EnvironmentId | 'cycle';
  masterVolume: number;
  engineVolume: number;
  ambientVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  touchControls: 'auto' | 'on' | 'off';
  mobileControlMode: 'wheel' | 'arrows' | 'tilt';
  controlScale: number;
  controlOpacity: number;
  vibrationEnabled: boolean;
  hudTheme: 'neon' | 'sim' | 'sport';
  defaultCameraMode: CameraMode;
  cameraFov: 55 | 64 | 75 | 85;
  cameraShake: boolean;
  units: 'kmh' | 'mph';
  hudVisible: boolean;
  minimapVisible: boolean;
  drivingAssist: boolean;
  tiltSteering: boolean;
  showFps: boolean;
  speedLines: boolean;
  language: 'en' | 'fr' | 'hi';
}

export type AnalyticsConsentState = 'pending' | 'accepted' | 'declined';

export interface PlayerProfile {
  driverName: string;
  analyticsConsent: AnalyticsConsentState;
  analyticsConsentVersion: string;
  analyticsConsentTimestamp: string | null;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCredits: number;
  icon: string;
}

export interface RunSummary {
  mode: GameModeId;
  levelId?: number;
  vehicleId: string;
  vehicleKind: VehicleKind;
  distanceMeters: number;
  score: number;
  maxSpeedKmh: number;
  nearMisses: number;
  collisions: number;
  creditsEarned: number;
  xpEarned: number;
  durationSeconds: number;
  isNewBestDistance: boolean;
  isNewBestScore: boolean;
  levelPassed?: boolean;
  medalEarned?: MedalTier;
  reason: 'crash' | 'time_up' | 'too_slow' | 'level_complete' | 'level_failed' | 'retired';
  timestamp: number;
}

export interface SaveData {
  /** Schema version of the persisted save. V1.0 saves migrate in place. */
  saveVersion?: string;
  credits: number;
  xp: number;
  playerLevel: number;
  selectedCarId: string;
  unlockedCars: string[];
  carColors: Record<string, string>;
  vehicleRims: Record<string, RimStyle>;
  vehicleDecals: Record<string, DecalStyle>;
  vehicleSelections: Record<string, number>;
  upgrades: Record<string, UpgradeLevels>;
  bestDistance: number;
  bestScore: number;
  bestSpeedKmh: number;
  totalDistance: number;
  totalNearMisses: number;
  totalPlaytimeSeconds: number;
  totalRuns: number;
  carDistanceMeters: number;
  motorcycleDistanceMeters: number;
  carTimeSeconds: number;
  motorcycleTimeSeconds: number;
  completedLevels: number[];
  levelMedals: Record<number, MedalTier>;
  levelBestScores: Record<number, number>;
  modeBestDistance: Record<GameModeId, number>;
  modeBestScore: Record<GameModeId, number>;
  recentRuns: RunSummary[];
  unlockedAchievements: string[];
  discoveredLandmarks: string[];
  visitedRegions: string[];
  dailyChallengeDate: string | null;
  dailyChallengeCompleted: boolean;
  profile: PlayerProfile;
  settings: GameSettings;
  rivals?: RivalSaveData;
}

export interface LiveHudState {
  speedKmh: number;
  distanceMeters: number;
  score: number;
  bestDistanceMeters: number;
  nitro: number;
  nitroActive: boolean;
  integrity: number;
  vehicleKind: VehicleKind;
  vehicleName: string;
  environment: EnvironmentId;
  environmentName: string;
  weatherLabel: string;
  timeOfDayLabel: string;
  timeRemaining: number | null;
  lowSpeedWarningTimer: number | null;
  nearMissCombo: number;
  nearMissCount: number;
  collisionsCount: number;
  nearMissBanner: { id: number; points: number; combo: number } | null;
  cameraMode: CameraMode;
  cameraLabel: string;
  fps: number;
  isDrifting: boolean;
  isBraking: boolean;
  leanAngleDeg: number;
  gear: number;
  rpmRatio: number;
  activeLevel: {
    id: number;
    chapter: number;
    title: string;
    objectiveLabel: string;
    progress: number;
    target: number;
    unit: string;
  } | null;
  activeMission: {
    title: string;
    progress: number;
    target: number;
    unit: string;
    rewardVc: number;
  } | null;
  missionCompletedToast: { id: number; title: string; rewardVc: number } | null;
  discoveryBanner: { id: number; name: string; subtitle: string } | null;
  isOpenWorld: boolean;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  roadName: string;
  speedLimitKmh: number;
  regionId: string;
  regionName: string;
  onRoad: boolean;
  activeDestination: {
    id: string;
    name: string;
    x: number;
    z: number;
    distanceMeters: number;
  } | null;
  gpsRoutePoints: { x: number; z: number }[];
  rivalHud?: RivalLiveHud | null;
}
