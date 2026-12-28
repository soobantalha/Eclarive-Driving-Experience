import type { EnvironmentId, RoadCurveProfile, TimeOfDaySetting, TrafficDensity, WeatherType } from './game';

export type RivalSubMode = 'quick_race' | 'duel' | 'championship';
export type RivalDifficulty = 'rookie' | 'professional' | 'expert' | 'legendary';
export type RivalPersonality = 'aggressive' | 'defensive' | 'technical' | 'high_speed';
export type RivalVehicleClass = 'street' | 'sport' | 'super' | 'hyper';
export type RivalTier = 'challenger' | 'contender' | 'elite' | 'master' | 'legend';
export type RivalRouteId =
  | 'metropolitan_showdown'
  | 'azure_coast_sprint'
  | 'alpine_apex'
  | 'midnight_express';

export interface AIPersonalityParams {
  id: RivalPersonality;
  label: string;
  tagline: string;
  accentColor: string;
  cornerConfidence: number; // 0.78..1.02
  brakingMargin: number;    // 0.7..1.25
  overtakeAggression: number; // 0.25..1.0
  defensiveStrength: number;  // 0.1..1.0
  preferredGapM: number;      // safe longitudinal headway
  throttleSmoothness: number; // 0.65..1.0
}

export interface AIDifficultyParams {
  id: RivalDifficulty;
  label: string;
  description: string;
  reactionSeconds: number;
  cornerPrecision: number;   // 0.72..1.0 (affects speed through corners)
  brakingPrecision: number;  // 0.72..1.0
  lineAccuracy: number;      // 0.72..1.0
  mistakeChancePerSec: number;
  rewardMultiplier: number;
}

export interface RivalRouteDef {
  id: RivalRouteId;
  name: string;
  subtitle: string;
  environment: EnvironmentId;
  roadProfile: RoadCurveProfile;
  lengthMeters: number;
  checkpointsMeters: number[];
  suggestedClass: RivalVehicleClass;
  trafficDensity: TrafficDensity;
  trafficMultiplier: number;
  timeOfDay: Exclude<TimeOfDaySetting, 'cycle'>;
  weather: Exclude<WeatherType, 'auto'>;
  hasTunnels: boolean;
  hasBridges: boolean;
  twoWayTraffic: boolean;
  image: string;
  expectedSeconds: string;
}

export interface RivalDriverProfile {
  id: string;
  name: string;
  callsign: string;
  tier: RivalTier;
  personality: RivalPersonality;
  difficulty: RivalDifficulty;
  vehicleId: string;
  vehicleColor: string;
  accentColor: string;
  bio: string;
  unlockWinsRequired: number;
  preRaceQuote: string;
  winQuote: string;   // When player beats rival
  lossQuote: string;  // When rival beats player
  rewardCredits: number;
  rewardXp: number;
}

export interface RivalChampionshipEvent {
  eventIndex: number;
  title: string;
  routeId: RivalRouteId;
  gridSize: 4 | 6 | 8;
  difficulty: RivalDifficulty;
  vehicleClass: RivalVehicleClass;
  weather: Exclude<WeatherType, 'auto'>;
}

export interface RivalChampionshipDef {
  id: string;
  name: string;
  subtitle: string;
  accentColor: string;
  image: string;
  pointsTable: number[];
  completionCredits: number;
  completionXp: number;
  unlockRacesRequired: number;
  events: RivalChampionshipEvent[];
}

export interface RivalEncounterRecord {
  rivalId: string;
  encounters: number;
  playerWins: number;
  rivalWins: number;
  bestTimeSeconds: number | null;
  lastOutcome: 'win' | 'loss' | null;
  lastEncounterAt: number | null;
}

export interface RivalChampionshipProgress {
  championshipId: string;
  completedEventIndices: number[];
  pointsByDriver: Record<string, number>;
  rewardClaimed: boolean;
  finished: boolean;
}

export interface RivalRaceConfig {
  subMode: RivalSubMode;
  routeId: RivalRouteId;
  gridSize: 4 | 6 | 8;
  difficulty: RivalDifficulty;
  vehicleClass: RivalVehicleClass;
  rivalId?: string;
  championshipId?: string;
  championshipEventIndex?: number;
  weather?: Exclude<WeatherType, 'auto'>;
  timeOfDay?: Exclude<TimeOfDaySetting, 'cycle'>;
}

export interface RivalSaveData {
  racesCompleted: number;
  wins: number;
  podiums: number;
  cleanRaces: number;
  championshipsCompleted: number;
  legendaryWins: number;
  processedSessionIds: string[];
  encounters: Record<string, RivalEncounterRecord>;
  championships: Record<string, RivalChampionshipProgress>;
  recentResults: RivalRaceResults[];
}

export interface RivalStandingEntry {
  id: string;
  name: string;
  isPlayer: boolean;
  vehicleId: string;
  vehicleName: string;
  personality?: RivalPersonality;
  position: number;
  distanceMeters: number;
  speedKmh: number;
  gapToLeaderMeters: number;
  gapToLeaderSec: number;
  finished: boolean;
  finishTimeSec: number | null;
  championshipPoints?: number;
}

export interface RivalLiveHud {
  sessionId: string;
  subMode: RivalSubMode;
  routeName: string;
  position: number;
  totalParticipants: number;
  gapToLeaderMeters: number;
  gapToLeaderSec: number;
  gapAheadSec: number | null;
  gapBehindSec: number | null;
  routeLengthMeters: number;
  checkpointIndex: number;
  checkpointTotal: number;
  nextCheckpointMeters: number;
  raceTimeSec: number;
  countdownPhase: 'grid' | '3' | '2' | '1' | 'GO' | null;
  overtakeAlert: { id: number; text: string; kind: 'gain' | 'loss' | 'lead' | 'checkpoint' } | null;
  standings: RivalStandingEntry[];
  rivalName?: string;
  rivalDistanceMeters?: number;
}

export interface RivalRaceResults {
  sessionId: string;
  subMode: RivalSubMode;
  routeId: RivalRouteId;
  routeName: string;
  difficulty: RivalDifficulty;
  vehicleClass: RivalVehicleClass;
  vehicleId: string;
  position: number;
  totalParticipants: number;
  raceTimeSec: number;
  winningTimeSec: number;
  timeGapSec: number;
  overtakesGained: number;
  timesOvertaken: number;
  collisions: number;
  cleanDriving: boolean;
  avgSpeedKmh: number;
  maxSpeedKmh: number;
  checkpointsHit: number;
  checkpointsTotal: number;
  creditsEarned: number;
  xpEarned: number;
  championshipId?: string;
  championshipEventIndex?: number;
  championshipPointsEarned?: number;
  rivalId?: string;
  rivalName?: string;
  rivalQuote?: string;
  standings: RivalStandingEntry[];
  timestamp: number;
}
