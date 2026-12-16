import {
  DecalStyle,
  RimStyle,
  UpgradeKey,
  UpgradeLevels,
  VehicleCategory,
  VehicleKind,
  VehicleSpec,
} from '../types/game';

export const DECAL_STYLES: { id: DecalStyle; name: string; tag: string }[] = [
  { id: 'none', name: 'Clean Factory Finish', tag: 'Stock' },
  { id: 'stripes', name: 'Dual GT Racing Stripes', tag: 'Motorsport' },
  { id: 'apex', name: 'Apex Side Graphics', tag: 'Aero Livery' },
  { id: 'carbon_hood', name: 'Exposed Carbon Bonnet', tag: 'Weight Spec' },
  { id: 'number_01', name: 'Track Heritage Paddock', tag: 'Special Edition' },
];

export const PAINT_SWATCHES = [
  { name: 'Obsidian Satin', hex: '#141720' },
  { name: 'Pearl Ivory', hex: '#EDEBE4' },
  { name: 'Champagne Metallic', hex: '#D4BC91' },
  { name: 'Electric Blue', hex: '#6387FF' },
  { name: 'Aurora Violet', hex: '#9271E8' },
  { name: 'Ice Cyan', hex: '#8CE4EC' },
  { name: 'Titanium Silver', hex: '#AEB7C5' },
  { name: 'Graphite Slate', hex: '#28303D' },
  { name: 'Crimson Rosso', hex: '#B81D33' },
  { name: 'Emerald Racing', hex: '#146E52' },
  { name: 'Solar Amber', hex: '#D97B29' },
  { name: 'Midnight Cobalt', hex: '#18346E' },
];

export const RIM_STYLES: { id: RimStyle; name: string; tag: string }[] = [
  { id: 'y_spoke', name: 'Forged Y-Spoke', tag: 'Motorsport' },
  { id: 'turbine', name: 'Aero Turbine', tag: 'Grand Touring' },
  { id: 'track_5', name: 'Split 5-Spoke', tag: 'Lightweight' },
  { id: 'classic_mesh', name: 'Heritage Mesh', tag: 'Bespoke' },
  { id: 'adventure_spoke', name: 'Cross-Spoke', tag: 'All-Terrain' },
];

export const UPGRADE_INFO: Record<
  UpgradeKey,
  { label: string; description: string; baseCost: number }
> = {
  engine: {
    label: 'Powertrain Calibration',
    description: 'Increases peak output and simulated top speed.',
    baseCost: 480,
  },
  tires: {
    label: 'Compound & Tread',
    description: 'Improves lateral grip, rain stability, and launch response.',
    baseCost: 400,
  },
  brakes: {
    label: 'Carbon-Ceramic Rotors',
    description: 'Shortens braking distance and stabilizes high-speed stops.',
    baseCost: 360,
  },
  handling: {
    label: 'Active Chassis & Damping',
    description: 'Sharpens lane transitions and dampens body roll or bike wobble.',
    baseCost: 420,
  },
  nitro: {
    label: 'Reserve Boost System',
    description: 'Expands boost capacity, surge thrust, and recovery rate.',
    baseCost: 440,
  },
};

export const VEHICLES: VehicleSpec[] = [
  // =========================================================
  // A. SUPERCARS
  // =========================================================
  {
    id: 'audi_r8',
    name: 'Audi R8 V10 GT',
    seriesLabel: 'SIGNATURE SUPERCAR',
    kind: 'car',
    category: 'supercar',
    categoryLabel: 'Supercar',
    bodyStyle: 'audi_r8',
    performanceClass: 'S',
    price: 0,
    unlockRule: { type: 'starter', label: 'Signature Garage Starter' },
    modelAsset: '/models/audi-r8.glb',
    description:
      'Mid-engine V10 flagship featuring signature sideblades, hexagonal singleframe intake, illuminated engine bay, and sculpted cockpit interior. Supports drop-in external GLB asset override.',
    defaultColor: '#AEB7C5',
    accentColor: '#D4BC91',
    defaultRim: 'y_spoke',
    soundProfile: 'v10',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 89, acceleration: 87, handling: 88, braking: 87, massKg: 1570 },
    dimensions: { width: 1.94, height: 1.24, length: 4.43, wheelRadius: 0.35, wheelbase: 2.65 },
  },
  {
    id: 'valkyrie_gt',
    name: 'Valkyrie GT-R',
    seriesLabel: 'ÉCLARIVE ATELIER',
    kind: 'car',
    category: 'supercar',
    categoryLabel: 'Supercar',
    bodyStyle: 'supercar',
    performanceClass: 'S',
    price: 7500,
    unlockRule: { type: 'credits', label: '7,500 VC or Level 8' },
    description:
      'Wide-body mid-engine track supercar with swan-neck rear wing, deep side channels, and razor-edge aerodynamic balance.',
    defaultColor: '#6387FF',
    accentColor: '#8CE4EC',
    defaultRim: 'track_5',
    soundProfile: 'v10',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 91, acceleration: 89, handling: 91, braking: 89, massKg: 1410 },
    dimensions: { width: 2.04, height: 1.19, length: 4.56, wheelRadius: 0.35, wheelbase: 2.7 },
  },
  {
    id: 'aurelia_gtb',
    name: 'Aurelia GTB Stradale',
    seriesLabel: 'ÉCLARIVE ATELIER',
    kind: 'car',
    category: 'supercar',
    categoryLabel: 'Supercar',
    bodyStyle: 'grand_tourer',
    performanceClass: 'S',
    price: 6200,
    unlockRule: { type: 'credits', label: '6,200 VC' },
    description:
      'Long-hood front-mid supercar sculpted for effortless sweeping bends, quad taillights, and triple-digit highway poise.',
    defaultColor: '#B81D33',
    accentColor: '#D4BC91',
    defaultRim: 'turbine',
    soundProfile: 'gt',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 88, acceleration: 84, handling: 85, braking: 86, massKg: 1620 },
    dimensions: { width: 1.98, height: 1.27, length: 4.66, wheelRadius: 0.36, wheelbase: 2.74 },
  },

  // =========================================================
  // B. HYPERCARS
  // =========================================================
  {
    id: 'chronos_zero',
    name: 'Chronos Zero',
    seriesLabel: 'APEX DIVISION',
    kind: 'car',
    category: 'hypercar',
    categoryLabel: 'Hypercar',
    bodyStyle: 'hypercar',
    performanceClass: 'S+',
    price: 14500,
    unlockRule: { type: 'credits', label: '14,500 VC or Level 18' },
    description:
      'Low-slung carbon ground-effect hypercar with sculpted Venturi tunnels, active split rear wing, and extreme high-velocity stability.',
    defaultColor: '#141720',
    accentColor: '#8CE4EC',
    defaultRim: 'turbine',
    soundProfile: 'hyper',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 98, acceleration: 96, handling: 94, braking: 95, massKg: 1290 },
    dimensions: { width: 2.06, height: 1.13, length: 4.7, wheelRadius: 0.36, wheelbase: 2.78 },
  },
  {
    id: 'aether_lmx',
    name: 'Aether LM-X',
    seriesLabel: 'APEX DIVISION',
    kind: 'car',
    category: 'hypercar',
    categoryLabel: 'Hypercar',
    bodyStyle: 'prototype',
    performanceClass: 'S+',
    price: 16800,
    unlockRule: { type: 'level', levelRequired: 22, label: 'Complete Level 22 or 16,800 VC' },
    description:
      'Endurance prototype hypercar with central aerodynamic dorsal fin, sculpted front wheel arch louvers, and razor telemetry precision.',
    defaultColor: '#28303D',
    accentColor: '#9271E8',
    defaultRim: 'y_spoke',
    soundProfile: 'hyper',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 100, acceleration: 95, handling: 97, braking: 96, massKg: 1220 },
    dimensions: { width: 2.04, height: 1.09, length: 4.78, wheelRadius: 0.35, wheelbase: 2.84 },
  },

  // =========================================================
  // C. SPORTS CARS
  // =========================================================
  {
    id: 'solaris_coupe',
    name: 'Solaris RS Coupé',
    seriesLabel: 'FOUNDATION SERIES',
    kind: 'car',
    category: 'sports',
    categoryLabel: 'Sports Car',
    bodyStyle: 'coupe',
    performanceClass: 'A',
    price: 0,
    unlockRule: { type: 'starter', label: 'Starter Coupé' },
    description:
      'Crisp rear-drive sports coupé engineered for balanced lane agility, communicative steering, and predictable highway flow.',
    defaultColor: '#18346E',
    accentColor: '#6387FF',
    defaultRim: 'track_5',
    soundProfile: 'gt',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 68, acceleration: 69, handling: 76, braking: 74, massKg: 1380 },
    dimensions: { width: 1.88, height: 1.31, length: 4.42, wheelRadius: 0.34, wheelbase: 2.62 },
  },
  {
    id: 'venturi_roadster',
    name: 'Venturi Roadster S',
    seriesLabel: 'OPEN-AIR SERIES',
    kind: 'car',
    category: 'sports',
    categoryLabel: 'Sports Roadster',
    bodyStyle: 'roadster',
    performanceClass: 'A',
    price: 2200,
    unlockRule: { type: 'credits', label: '2,200 VC' },
    description:
      'Open-cockpit two-seat roadster with brushed rollover hoops, sculpted seats, and nimble lightweight balance.',
    defaultColor: '#EDEBE4',
    accentColor: '#D4BC91',
    defaultRim: 'classic_mesh',
    soundProfile: 'v8',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 73, acceleration: 76, handling: 84, braking: 79, massKg: 1240 },
    dimensions: { width: 1.86, height: 1.22, length: 4.28, wheelRadius: 0.33, wheelbase: 2.52 },
  },
  {
    id: 'kurogane_track',
    name: 'Kurogane Track R',
    seriesLabel: 'CIRCUIT DIVISION',
    kind: 'car',
    category: 'sports',
    categoryLabel: 'Track Sports Car',
    bodyStyle: 'track',
    performanceClass: 'A+',
    price: 4600,
    unlockRule: { type: 'credits', label: '4,600 VC' },
    description:
      'Wide-arch track-tuned coupe featuring front dive planes, carbon wing, and dual-motor electric torque assist.',
    defaultColor: '#146E52',
    accentColor: '#8CE4EC',
    defaultRim: 'track_5',
    soundProfile: 'ev',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 82, acceleration: 88, handling: 89, braking: 87, massKg: 1310 },
    dimensions: { width: 1.96, height: 1.25, length: 4.46, wheelRadius: 0.34, wheelbase: 2.64 },
  },

  // =========================================================
  // D. LUXURY CARS
  // =========================================================
  {
    id: 'sovereign_s9',
    name: 'Sovereign S9 Saloon',
    seriesLabel: 'EXECUTIVE CLASS',
    kind: 'car',
    category: 'luxury',
    categoryLabel: 'Luxury Sedan',
    bodyStyle: 'sedan',
    performanceClass: 'A',
    price: 3100,
    unlockRule: { type: 'credits', label: '3,100 VC' },
    description:
      'Long-wheelbase architectural executive saloon pairing twin-turbo V8 smoothness with tranquil high-speed composure.',
    defaultColor: '#28303D',
    accentColor: '#D4BC91',
    defaultRim: 'turbine',
    soundProfile: 'v8',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 79, acceleration: 74, handling: 76, braking: 79, massKg: 1940 },
    dimensions: { width: 1.95, height: 1.44, length: 5.02, wheelRadius: 0.36, wheelbase: 2.98 },
  },
  {
    id: 'meridian_lx',
    name: 'Meridian LX Coupé',
    seriesLabel: 'EXECUTIVE CLASS',
    kind: 'car',
    category: 'luxury',
    categoryLabel: 'Luxury Grand Tourer',
    bodyStyle: 'electric',
    performanceClass: 'A+',
    price: 5400,
    unlockRule: { type: 'credits', label: '5,400 VC' },
    description:
      'Whisper-quiet flagship electric grand tourer with fastback glass roof, champagne brightwork, and instant linear thrust.',
    defaultColor: '#D4BC91',
    accentColor: '#6387FF',
    defaultRim: 'classic_mesh',
    soundProfile: 'ev',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 84, acceleration: 90, handling: 82, braking: 85, massKg: 1860 },
    dimensions: { width: 1.97, height: 1.35, length: 4.86, wheelRadius: 0.36, wheelbase: 2.86 },
  },

  // =========================================================
  // E. OFF-ROAD VEHICLES
  // =========================================================
  {
    id: 'nomad_xtr',
    name: 'Nomad XTR 4x4',
    seriesLabel: 'ALL-TERRAIN DIVISION',
    kind: 'car',
    category: 'offroad',
    categoryLabel: 'Luxury Performance SUV',
    bodyStyle: 'suv',
    performanceClass: 'A',
    price: 4100,
    unlockRule: { type: 'credits', label: '4,100 VC' },
    description:
      'High-clearance performance SUV with elevated command seating, roof expedition rail, and superior rain and impact resilience.',
    defaultColor: '#141720',
    accentColor: '#D4BC91',
    defaultRim: 'adventure_spoke',
    soundProfile: 'v8',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 74, acceleration: 77, handling: 70, braking: 80, massKg: 2280 },
    dimensions: { width: 2.06, height: 1.74, length: 4.82, wheelRadius: 0.43, wheelbase: 2.88 },
  },
  {
    id: 'sahara_raid',
    name: 'Sahara Raid T1',
    seriesLabel: 'ALL-TERRAIN DIVISION',
    kind: 'car',
    category: 'offroad',
    categoryLabel: 'Rally Raid 4x4',
    bodyStyle: 'rally',
    performanceClass: 'A+',
    price: 5800,
    unlockRule: { type: 'credits', label: '5,800 VC' },
    description:
      'Long-travel rally-raid desert runner equipped with auxiliary fog pod, rear spare rack, and relentless wet-road stability.',
    defaultColor: '#D97B29',
    accentColor: '#EDEBE4',
    defaultRim: 'adventure_spoke',
    soundProfile: 'v8',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 79, acceleration: 83, handling: 78, braking: 82, massKg: 1980 },
    dimensions: { width: 2.08, height: 1.68, length: 4.62, wheelRadius: 0.44, wheelbase: 2.78 },
  },

  // =========================================================
  // F. MOTORCYCLES (7 DISTINCT CATEGORIES)
  // =========================================================
  {
    id: 'strada_750',
    name: 'Strada 750R',
    seriesLabel: 'MOTO DIVISION',
    kind: 'motorcycle',
    category: 'naked',
    categoryLabel: 'Naked Street Bike',
    bodyStyle: 'naked',
    performanceClass: 'A',
    price: 0,
    unlockRule: { type: 'starter', label: 'Starter Motorcycle' },
    description:
      'Agile naked streetfighter with exposed trellis frame, muscular tank shrouds, inverted front forks, and razor-thin traffic weaving.',
    defaultColor: '#28303D',
    accentColor: '#6387FF',
    defaultRim: 'track_5',
    soundProfile: 'triple',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 76, acceleration: 84, handling: 92, braking: 84, massKg: 192 },
    dimensions: { width: 0.78, height: 1.12, length: 2.08, wheelRadius: 0.31, wheelbase: 1.42 },
  },
  {
    id: 'zenith_rr',
    name: 'Zenith RR 1000',
    seriesLabel: 'MOTO DIVISION',
    kind: 'motorcycle',
    category: 'superbike',
    categoryLabel: 'Superbike',
    bodyStyle: 'superbike',
    performanceClass: 'S+',
    price: 8900,
    unlockRule: { type: 'credits', label: '8,900 VC or Level 12' },
    description:
      'Track-bred liter superbike featuring sculpted wind-tunnel aero fairings, carbon downforce winglets, and 14,500 RPM inline-four scream.',
    defaultColor: '#B81D33',
    accentColor: '#D4BC91',
    defaultRim: 'y_spoke',
    soundProfile: 'inline4',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 96, acceleration: 97, handling: 95, braking: 92, massKg: 196 },
    dimensions: { width: 0.74, height: 1.14, length: 2.07, wheelRadius: 0.31, wheelbase: 1.43 },
  },
  {
    id: 'apex_600r',
    name: 'Apex 600R',
    seriesLabel: 'MOTO DIVISION',
    kind: 'motorcycle',
    category: 'sportbike',
    categoryLabel: 'Sport Motorcycle',
    bodyStyle: 'sportbike',
    performanceClass: 'A+',
    price: 2600,
    unlockRule: { type: 'credits', label: '2,600 VC' },
    description:
      'Middleweight supersport with razor-sharp steering geometry, dual-beam headlights, and effortless lean transitions between dense lanes.',
    defaultColor: '#6387FF',
    accentColor: '#8CE4EC',
    defaultRim: 'track_5',
    soundProfile: 'inline4',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 84, acceleration: 87, handling: 94, braking: 88, massKg: 184 },
    dimensions: { width: 0.72, height: 1.12, length: 2.04, wheelRadius: 0.3, wheelbase: 1.39 },
  },
  {
    id: 'continental_gt',
    name: 'Continental 1300 GT',
    seriesLabel: 'MOTO DIVISION',
    kind: 'motorcycle',
    category: 'touring',
    categoryLabel: 'Touring Motorcycle',
    bodyStyle: 'touring',
    performanceClass: 'A',
    price: 3800,
    unlockRule: { type: 'credits', label: '3,800 VC' },
    description:
      'Transcontinental luxury tourer equipped with tall aero windscreen, integrated hard panniers, and long-haul stability.',
    defaultColor: '#141720',
    accentColor: '#D4BC91',
    defaultRim: 'turbine',
    soundProfile: 'twin',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 80, acceleration: 79, handling: 82, braking: 86, massKg: 278 },
    dimensions: { width: 0.92, height: 1.34, length: 2.36, wheelRadius: 0.32, wheelbase: 1.58 },
  },
  {
    id: 'atlas_adv',
    name: 'Atlas 1250 Rally',
    seriesLabel: 'MOTO DIVISION',
    kind: 'motorcycle',
    category: 'adventure',
    categoryLabel: 'Adventure Bike',
    bodyStyle: 'adventure',
    performanceClass: 'A',
    price: 4400,
    unlockRule: { type: 'credits', label: '4,400 VC' },
    description:
      'Long-travel dual-sport adventure bike with signature high beak fender, tubular crash guards, cross-spoke rims, and wet-weather poise.',
    defaultColor: '#EDEBE4',
    accentColor: '#D97B29',
    defaultRim: 'adventure_spoke',
    soundProfile: 'twin',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 78, acceleration: 82, handling: 86, braking: 85, massKg: 244 },
    dimensions: { width: 0.88, height: 1.38, length: 2.24, wheelRadius: 0.34, wheelbase: 1.54 },
  },
  {
    id: 'heritage_cafe',
    name: 'Heritage 900 Café',
    seriesLabel: 'BESPOKE HERITAGE',
    kind: 'motorcycle',
    category: 'cafe_racer',
    categoryLabel: 'Café Racer',
    bodyStyle: 'cafe_racer',
    performanceClass: 'A',
    price: 3200,
    unlockRule: { type: 'credits', label: '3,200 VC' },
    description:
      'Classic circular LED headlamp, brushed fuel tank, sculpted solo tail cowl, and low clip-on ergonomics crafted for timeless style.',
    defaultColor: '#146E52',
    accentColor: '#D4BC91',
    defaultRim: 'classic_mesh',
    soundProfile: 'twin',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 77, acceleration: 80, handling: 89, braking: 83, massKg: 202 },
    dimensions: { width: 0.74, height: 1.06, length: 2.08, wheelRadius: 0.31, wheelbase: 1.43 },
  },
  {
    id: 'mistral_st',
    name: 'Mistral 1100 ST',
    seriesLabel: 'MOTO DIVISION',
    kind: 'motorcycle',
    category: 'sport_touring',
    categoryLabel: 'Sport-Touring Motorcycle',
    bodyStyle: 'sport_touring',
    performanceClass: 'A+',
    price: 5600,
    unlockRule: { type: 'credits', label: '5,600 VC' },
    description:
      'Half-faired sport-tourer combining superbike punch with aerodynamic windscreen protection and sleek side touring cases.',
    defaultColor: '#9271E8',
    accentColor: '#8CE4EC',
    defaultRim: 'y_spoke',
    soundProfile: 'triple',
    hasCockpit: true,
    qualityStatus: 'validated',
    stats: { topSpeed: 88, acceleration: 88, handling: 89, braking: 89, massKg: 224 },
    dimensions: { width: 0.82, height: 1.22, length: 2.18, wheelRadius: 0.31, wheelbase: 1.48 },
  },
];

export const CARS = VEHICLES.filter((v) => v.kind === 'car');
export const MOTORCYCLES = VEHICLES.filter((v) => v.kind === 'motorcycle');

export const DEFAULT_UPGRADES: UpgradeLevels = {
  engine: 1,
  tires: 1,
  brakes: 1,
  handling: 1,
  nitro: 1,
};

export function getVehicleById(id: string): VehicleSpec {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}

export const getCarById = getVehicleById;

export function getVehiclesByFilter(
  filter: 'all' | VehicleKind | VehicleCategory
): VehicleSpec[] {
  if (filter === 'all') return VEHICLES;
  if (filter === 'car' || filter === 'motorcycle') {
    return VEHICLES.filter((v) => v.kind === filter);
  }
  return VEHICLES.filter((v) => v.category === filter);
}

export function getUpgradeCost(key: UpgradeKey, currentLevel: number): number {
  const base = UPGRADE_INFO[key].baseCost;
  return Math.round(base * Math.pow(1.62, currentLevel - 1));
}

export function getEffectiveVehicleStats(vehicle: VehicleSpec, upgrades?: UpgradeLevels) {
  const u = upgrades ?? DEFAULT_UPGRADES;
  const engBonus = (u.engine - 1) * 4.2;
  const tireBonus = (u.tires - 1) * 3.4;
  const brakeBonus = (u.brakes - 1) * 4.2;
  const handBonus = (u.handling - 1) * 4.2;
  const nitroBonus = (u.nitro - 1) * 5;

  const topSpeedRating = Math.min(115, vehicle.stats.topSpeed + engBonus);
  const accelRating = Math.min(115, vehicle.stats.acceleration + engBonus * 0.6 + tireBonus * 0.6);
  const handlingRating = Math.min(115, vehicle.stats.handling + handBonus * 0.7 + tireBonus * 0.5);
  const brakingRating = Math.min(115, vehicle.stats.braking + brakeBonus * 0.8 + tireBonus * 0.3);

  const isMoto = vehicle.kind === 'motorcycle';
  const massFactor = Math.max(0.72, Math.min(1.28, 1550 / Math.max(170, vehicle.stats.massKg)));

  // Simulated browser physics tuned by vehicle category & mass
  const maxSpeedMps = 56 + (topSpeedRating / 100) * 54; // ~202 to ~396+ km/h
  const accelForce =
    (18 + (accelRating / 100) * 24) * (isMoto ? 1.14 : 0.92 + massFactor * 0.12);
  const handlingGrip =
    (0.84 + (handlingRating / 100) * 0.76) * (isMoto ? 1.18 : 1.0);
  const brakeDecel =
    (36 + (brakingRating / 100) * 34) * (isMoto ? 1.04 : 0.98);
  const nitroPower = 1.28 + (nitroBonus / 100) * 0.24;
  const nitroDuration = 3.2 + (u.nitro - 1) * 0.55;
  const nitroRecharge = 1 + (u.nitro - 1) * 0.18;
  const maxLeanRad = isMoto ? (vehicle.category === 'superbike' || vehicle.category === 'sportbike' ? 0.66 : 0.54) : 0;
  const collisionDurability =
    vehicle.category === 'offroad' ? 1.45 : vehicle.category === 'luxury' ? 1.2 : isMoto ? 0.78 : 1.0;

  return {
    topSpeedRating,
    accelRating,
    handlingRating,
    brakingRating,
    maxSpeedMps,
    maxSpeedKmh: Math.round(maxSpeedMps * 3.6),
    accelForce,
    handlingGrip,
    brakeDecel,
    nitroPower,
    nitroDuration,
    nitroRecharge,
    maxLeanRad,
    collisionDurability,
  };
}

export const getEffectiveCarStats = getEffectiveVehicleStats;
