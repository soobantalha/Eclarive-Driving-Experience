import type { VehicleSpec } from '../types/game';
import type {
  AIDifficultyParams,
  AIPersonalityParams,
  RivalChampionshipDef,
  RivalDifficulty,
  RivalDriverProfile,
  RivalPersonality,
  RivalRouteDef,
  RivalRouteId,
  RivalSaveData,
  RivalVehicleClass,
} from '../types/rivals';
import { getEffectiveVehicleStats, VEHICLES } from './vehicles';

export const DEFAULT_POINTS_TABLE = [15, 12, 10, 8, 6, 4, 2, 1];

export const AI_PERSONALITIES: Record<RivalPersonality, AIPersonalityParams> = {
  aggressive: {
    id: 'aggressive',
    label: 'AGGRESSIVE',
    tagline: 'Assertive late-braker who hunts every lane opening.',
    accentColor: '#FF4D79',
    cornerConfidence: 1.0,
    brakingMargin: 0.78,
    overtakeAggression: 0.96,
    defensiveStrength: 0.55,
    preferredGapM: 9.5,
    throttleSmoothness: 0.98,
  },
  defensive: {
    id: 'defensive',
    label: 'DEFENSIVE',
    tagline: 'Protects the racing line with calm, calculated positioning.',
    accentColor: '#6387FF',
    cornerConfidence: 0.89,
    brakingMargin: 1.15,
    overtakeAggression: 0.45,
    defensiveStrength: 0.96,
    preferredGapM: 14.0,
    throttleSmoothness: 0.88,
  },
  technical: {
    id: 'technical',
    label: 'TECHNICAL',
    tagline: 'Precision apex speed, smooth inputs, minimal errors.',
    accentColor: '#8CE4EC',
    cornerConfidence: 0.97,
    brakingMargin: 0.96,
    overtakeAggression: 0.68,
    defensiveStrength: 0.72,
    preferredGapM: 11.5,
    throttleSmoothness: 0.95,
  },
  high_speed: {
    id: 'high_speed',
    label: 'HIGH-SPEED',
    tagline: 'Relentless straight-line pace and slipstream opportunism.',
    accentColor: '#D4BC91',
    cornerConfidence: 0.92,
    brakingMargin: 1.04,
    overtakeAggression: 0.82,
    defensiveStrength: 0.48,
    preferredGapM: 12.0,
    throttleSmoothness: 1.0,
  },
};

export const AI_DIFFICULTIES: Record<RivalDifficulty, AIDifficultyParams> = {
  rookie: {
    id: 'rookie',
    label: 'ROOKIE',
    description: 'Forgiving corner entry, earlier braking, wider traffic gaps.',
    reactionSeconds: 0.45,
    cornerPrecision: 0.76,
    brakingPrecision: 0.78,
    lineAccuracy: 0.74,
    mistakeChancePerSec: 0.04,
    rewardMultiplier: 1.0,
  },
  professional: {
    id: 'professional',
    label: 'PROFESSIONAL',
    description: 'Disciplined braking, competitive lines, balanced overtakes.',
    reactionSeconds: 0.28,
    cornerPrecision: 0.86,
    brakingPrecision: 0.87,
    lineAccuracy: 0.85,
    mistakeChancePerSec: 0.018,
    rewardMultiplier: 1.25,
  },
  expert: {
    id: 'expert',
    label: 'EXPERT',
    description: 'Aggressive traffic reads, crisp corner speeds, fast recovery.',
    reactionSeconds: 0.16,
    cornerPrecision: 0.94,
    brakingPrecision: 0.95,
    lineAccuracy: 0.93,
    mistakeChancePerSec: 0.008,
    rewardMultiplier: 1.55,
  },
  legendary: {
    id: 'legendary',
    label: 'LEGENDARY',
    description: 'Near-flawless pace, fair physics, ruthless overtaking timing.',
    reactionSeconds: 0.09,
    cornerPrecision: 0.99,
    brakingPrecision: 0.99,
    lineAccuracy: 0.98,
    mistakeChancePerSec: 0.002,
    rewardMultiplier: 2.0,
  },
};

export const RIVAL_ROUTES: RivalRouteDef[] = [
  {
    id: 'metropolitan_showdown',
    name: 'METROPOLITAN SHOWDOWN',
    subtitle: 'Urban Expressway • Twin Skylines • Dense Flow',
    environment: 'metropolitan',
    roadProfile: 'scurve',
    lengthMeters: 4200,
    checkpointsMeters: [1050, 2100, 3150, 4200],
    suggestedClass: 'super',
    trafficDensity: 'medium',
    trafficMultiplier: 0.95,
    timeOfDay: 'sunset',
    weather: 'clear',
    hasTunnels: false,
    hasBridges: true,
    twoWayTraffic: false,
    image: '/art/world-city.jpg',
    expectedSeconds: '55–75s',
  },
  {
    id: 'azure_coast_sprint',
    name: 'AZURE COAST SPRINT',
    subtitle: 'Oceanfront Curves • Coastal Bridges • Golden Hour',
    environment: 'coastal',
    roadProfile: 'coastal_bend',
    lengthMeters: 4800,
    checkpointsMeters: [1200, 2400, 3600, 4800],
    suggestedClass: 'super',
    trafficDensity: 'low',
    trafficMultiplier: 0.72,
    timeOfDay: 'day',
    weather: 'clear',
    hasTunnels: true,
    hasBridges: true,
    twoWayTraffic: false,
    image: '/art/world-coast.jpg',
    expectedSeconds: '60–82s',
  },
  {
    id: 'alpine_apex',
    name: 'ALPINE APEX',
    subtitle: 'Mountain Switchbacks • Elevation Drops • Wet Grip',
    environment: 'mountain',
    roadProfile: 'alpine',
    lengthMeters: 3800,
    checkpointsMeters: [950, 1900, 2850, 3800],
    suggestedClass: 'sport',
    trafficDensity: 'low',
    trafficMultiplier: 0.65,
    timeOfDay: 'dawn',
    weather: 'light_fog',
    hasTunnels: true,
    hasBridges: true,
    twoWayTraffic: true,
    image: '/art/world-mountain.jpg',
    expectedSeconds: '58–85s',
  },
  {
    id: 'midnight_express',
    name: 'MIDNIGHT EXPRESS',
    subtitle: 'Nocturnal Highway • Wet Asphalt • Neon Reflections',
    environment: 'night_city',
    roadProfile: 'scurve',
    lengthMeters: 5200,
    checkpointsMeters: [1300, 2600, 3900, 5200],
    suggestedClass: 'hyper',
    trafficDensity: 'medium',
    trafficMultiplier: 0.9,
    timeOfDay: 'night',
    weather: 'rain',
    hasTunnels: true,
    hasBridges: true,
    twoWayTraffic: false,
    image: '/art/mode-endless.jpg',
    expectedSeconds: '62–88s',
  },
];

export function getRivalRoute(id: RivalRouteId): RivalRouteDef {
  return RIVAL_ROUTES.find((r) => r.id === id) ?? RIVAL_ROUTES[0];
}

export function getPerformanceIndex(vehicle: VehicleSpec): number {
  const s = getEffectiveVehicleStats(vehicle);
  return Math.round(
    s.topSpeedRating * 0.32 +
      s.accelRating * 0.28 +
      s.handlingRating * 0.24 +
      s.brakingRating * 0.16
  );
}

export function evaluateVehicleClass(vehicle: VehicleSpec): RivalVehicleClass {
  if (vehicle.category === 'hypercar') return 'hyper';
  const pi = getPerformanceIndex(vehicle);
  if (pi >= 96) return 'hyper';
  if (pi >= 84 || vehicle.category === 'supercar') return 'super';
  if (pi >= 70 || vehicle.category === 'sports') return 'sport';
  return 'street';
}

export const RIVAL_CLASSES: Record<
  RivalVehicleClass,
  { id: RivalVehicleClass; label: string; minPi: number; accent: string }
> = {
  street: { id: 'street', label: 'STREET', minPi: 0, accent: '#AEB7C5' },
  sport: { id: 'sport', label: 'SPORT', minPi: 70, accent: '#8CE4EC' },
  super: { id: 'super', label: 'SUPER', minPi: 84, accent: '#6387FF' },
  hyper: { id: 'hyper', label: 'HYPER', minPi: 96, accent: '#D4BC91' },
};

/** Select actual cars from the ÉCLARIVE catalogue matching a race class (excludes motorcycles). */
export function getCarsForClass(vehicleClass: RivalVehicleClass): VehicleSpec[] {
  const cars = VEHICLES.filter((v) => v.kind === 'car');
  const exact = cars.filter((v) => evaluateVehicleClass(v) === vehicleClass);
  return exact.length >= 4 ? exact : cars;
}

const AI_ROSTER_NAMES = [
  'Kaelen Voss',
  'Sienna Moreau',
  'Tariq Al-Mansoor',
  'Mina Takahashi',
  'Lucas Lindqvist',
  'Elena Navarro',
  'Rohan Kulkarni',
  'Devon Mercer',
  'Nadia Laurent',
  'Mateo Silva',
];

export const NAMED_RIVALS: RivalDriverProfile[] = [
  {
    id: 'rival_kaelen',
    name: 'Kaelen Voss',
    callsign: 'VANGUARD',
    tier: 'challenger',
    personality: 'high_speed',
    difficulty: 'rookie',
    vehicleId: 'solaris_coupe',
    vehicleColor: '#1E3A8A',
    accentColor: '#8CE4EC',
    bio: 'Expressway specialist who dominates long straights and clean traffic merges.',
    unlockWinsRequired: 0,
    preRaceQuote: "You've caught my attention. Let's see what you've got on open asphalt.",
    winQuote: 'Clean pass. Next time I hold the inside lane.',
    lossQuote: 'Too slow on the straight. Come back when you find another gear.',
    rewardCredits: 1200,
    rewardXp: 240,
  },
  {
    id: 'rival_sienna',
    name: 'Sienna Moreau',
    callsign: 'APEX ZERO',
    tier: 'contender',
    personality: 'technical',
    difficulty: 'professional',
    vehicleId: 'aurelia_gtb',
    vehicleColor: '#B81D33',
    accentColor: '#D4BC91',
    bio: 'Coastal grand-tourer prodigy known for silky-smooth braking and razor apex entry.',
    unlockWinsRequired: 1,
    preRaceQuote: 'Speed means nothing without balance through the sweeping bends.',
    winQuote: 'You took the win today. The next coastal run will be different.',
    lossQuote: 'Precision beats raw throttle every single time.',
    rewardCredits: 1850,
    rewardXp: 360,
  },
  {
    id: 'rival_tariq',
    name: 'Tariq Al-Mansoor',
    callsign: 'NIGHTHAWK',
    tier: 'elite',
    personality: 'aggressive',
    difficulty: 'expert',
    vehicleId: 'valkyrie_gt',
    vehicleColor: '#141720',
    accentColor: '#FF4D79',
    bio: 'Fearless nocturnal rival who threads microscopic gaps at 300+ KM/H.',
    unlockWinsRequired: 2,
    preRaceQuote: 'One mistake in traffic and you vanish in my mirrors.',
    winQuote: 'Respect. Nobody has held me off down that stretch before.',
    lossQuote: 'The night expressway belongs to whoever blinks last.',
    rewardCredits: 2600,
    rewardXp: 520,
  },
  {
    id: 'rival_mina',
    name: 'Mina Takahashi',
    callsign: 'FROSTLINE',
    tier: 'master',
    personality: 'defensive',
    difficulty: 'expert',
    vehicleId: 'seraphim_v10',
    vehicleColor: '#EAEFF5',
    accentColor: '#6387FF',
    bio: 'Unshakable mountain tactician who locks down every overtaking corridor.',
    unlockWinsRequired: 3,
    preRaceQuote: 'The mountain roads are mine. Try to take the lead if you can.',
    winQuote: 'Impressive control on wet elevation. I owe you a rematch.',
    lossQuote: 'Protected the line from start to finish. Try a wider angle.',
    rewardCredits: 3400,
    rewardXp: 680,
  },
  {
    id: 'rival_lucas',
    name: 'Lucas Lindqvist',
    callsign: 'TEMPEST',
    tier: 'master',
    personality: 'high_speed',
    difficulty: 'legendary',
    vehicleId: 'caliber_svj',
    vehicleColor: '#D97B29',
    accentColor: '#F5E0B5',
    bio: 'Former circuit test driver pushing hypercar aero past 400 KM/H.',
    unlockWinsRequired: 4,
    preRaceQuote: 'No assists, no excuses. Just pure velocity to the horizon.',
    winQuote: 'Unreal pace. You just broke my sector benchmark.',
    lossQuote: 'Close — but the stopwatch never lies.',
    rewardCredits: 4600,
    rewardXp: 900,
  },
  {
    id: 'rival_elena',
    name: 'Elena Navarro',
    callsign: 'SOVEREIGN',
    tier: 'legend',
    personality: 'technical',
    difficulty: 'legendary',
    vehicleId: 'imperial_v16',
    vehicleColor: '#121620',
    accentColor: '#D4BC91',
    bio: 'Reigning Horizon Rivals champion piloting the flagship Imperial V16 Orion.',
    unlockWinsRequired: 5,
    preRaceQuote: 'One more race. Settle this across the horizon.',
    winQuote: 'You earned the crown. ÉCLARIVE has a new benchmark.',
    lossQuote: 'Keep sharpening your lines — I will be waiting at the front.',
    rewardCredits: 7500,
    rewardXp: 1500,
  },
];

export function getRivalById(id?: string): RivalDriverProfile {
  return NAMED_RIVALS.find((r) => r.id === id) ?? NAMED_RIVALS[0];
}

export const RIVAL_CHAMPIONSHIPS: RivalChampionshipDef[] = [
  {
    id: 'city_domination',
    name: 'CITY DOMINATION',
    subtitle: '3-Event Urban Expressway Series',
    accentColor: '#6387FF',
    image: '/art/world-city.jpg',
    pointsTable: DEFAULT_POINTS_TABLE,
    completionCredits: 5500,
    completionXp: 900,
    unlockRacesRequired: 0,
    events: [
      { eventIndex: 0, title: 'Opening Grid', routeId: 'metropolitan_showdown', gridSize: 6, difficulty: 'rookie', vehicleClass: 'super', weather: 'clear' },
      { eventIndex: 1, title: 'Sunset Sprint', routeId: 'azure_coast_sprint', gridSize: 6, difficulty: 'professional', vehicleClass: 'super', weather: 'clear' },
      { eventIndex: 2, title: 'Metropolitan Final', routeId: 'metropolitan_showdown', gridSize: 8, difficulty: 'professional', vehicleClass: 'super', weather: 'light_fog' },
    ],
  },
  {
    id: 'coastal_elite',
    name: 'COASTAL ELITE',
    subtitle: '3-Event High-Speed Oceanfront Cup',
    accentColor: '#8CE4EC',
    image: '/art/world-coast.jpg',
    pointsTable: DEFAULT_POINTS_TABLE,
    completionCredits: 8200,
    completionXp: 1250,
    unlockRacesRequired: 2,
    events: [
      { eventIndex: 0, title: 'Azure Opening', routeId: 'azure_coast_sprint', gridSize: 6, difficulty: 'professional', vehicleClass: 'super', weather: 'clear' },
      { eventIndex: 1, title: 'Cliffside Mist', routeId: 'azure_coast_sprint', gridSize: 8, difficulty: 'expert', vehicleClass: 'super', weather: 'light_fog' },
      { eventIndex: 2, title: 'Ocean Horizon Finale', routeId: 'midnight_express', gridSize: 8, difficulty: 'expert', vehicleClass: 'hyper', weather: 'clear' },
    ],
  },
  {
    id: 'alpine_masters',
    name: 'ALPINE MASTERS',
    subtitle: '3-Event Technical Mountain Championship',
    accentColor: '#2DD4A8',
    image: '/art/world-mountain.jpg',
    pointsTable: DEFAULT_POINTS_TABLE,
    completionCredits: 11000,
    completionXp: 1650,
    unlockRacesRequired: 4,
    events: [
      { eventIndex: 0, title: 'Dawn Switchbacks', routeId: 'alpine_apex', gridSize: 6, difficulty: 'professional', vehicleClass: 'sport', weather: 'clear' },
      { eventIndex: 1, title: 'Foggy Summit', routeId: 'alpine_apex', gridSize: 6, difficulty: 'expert', vehicleClass: 'sport', weather: 'heavy_fog' },
      { eventIndex: 2, title: 'Storm Descent', routeId: 'alpine_apex', gridSize: 8, difficulty: 'legendary', vehicleClass: 'super', weather: 'rain' },
    ],
  },
  {
    id: 'midnight_legends',
    name: 'MIDNIGHT LEGENDS',
    subtitle: '3-Event Nocturnal Hypercar Series',
    accentColor: '#D4BC91',
    image: '/art/mode-endless.jpg',
    pointsTable: DEFAULT_POINTS_TABLE,
    completionCredits: 18000,
    completionXp: 2500,
    unlockRacesRequired: 6,
    events: [
      { eventIndex: 0, title: 'Neon Ignition', routeId: 'midnight_express', gridSize: 6, difficulty: 'expert', vehicleClass: 'hyper', weather: 'clear' },
      { eventIndex: 1, title: 'Rain Protocol', routeId: 'midnight_express', gridSize: 8, difficulty: 'expert', vehicleClass: 'hyper', weather: 'rain' },
      { eventIndex: 2, title: 'Horizon Sovereign', routeId: 'midnight_express', gridSize: 8, difficulty: 'legendary', vehicleClass: 'hyper', weather: 'rain' },
    ],
  },
];

export function createDefaultRivalSave(): RivalSaveData {
  const encounters: Record<string, RivalSaveData['encounters'][string]> = {};
  for (const r of NAMED_RIVALS) {
    encounters[r.id] = {
      rivalId: r.id,
      encounters: 0,
      playerWins: 0,
      rivalWins: 0,
      bestTimeSeconds: null,
      lastOutcome: null,
      lastEncounterAt: null,
    };
  }
  return {
    racesCompleted: 0,
    wins: 0,
    podiums: 0,
    cleanRaces: 0,
    championshipsCompleted: 0,
    legendaryWins: 0,
    processedSessionIds: [],
    encounters,
    championships: {},
    recentResults: [],
  };
}

export function pickAiRosterNames(count: number, excludeName?: string): string[] {
  const pool = AI_ROSTER_NAMES.filter((n) => n !== excludeName);
  return pool.slice(0, count);
}
