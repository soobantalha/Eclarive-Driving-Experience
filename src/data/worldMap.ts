export type RegionId =
  | 'lumiere_city'
  | 'alpine_frontier'
  | 'azure_coast'
  | 'silverstone_suburbs'
  | 'desert_expanse'
  | 'greenwild_forests'
  | 'industrial_harbor';

export type RoadCategory =
  | 'highway'
  | 'city_avenue'
  | 'mountain_pass'
  | 'coastal_route'
  | 'suburban_street'
  | 'forest_trail'
  | 'desert_road'
  | 'harbor_freight';

export interface RegionInfo {
  id: RegionId;
  name: string;
  subtitle: string;
  description: string;
  accentColor: string;
  groundColor: string;
  fogDay: string;
  fogNight: string;
  skyTopDay: string;
  skyHorizonDay: string;
  center: { x: number; z: number };
  radius: number;
  mapBounds: { x: number; z: number };
}

export interface WorldNode {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  kind: 'intersection' | 'roundabout' | 't_junction' | 'hub';
  regionId: RegionId;
  deckRadius: number;
  hasTrafficLights?: boolean;
}

export interface WorldEdge {
  id: string;
  name: string;
  from: string;
  to: string;
  // Interior spline waypoints between from and to
  via: [number, number, number][];
  category: RoadCategory;
  regionId: RegionId;
  width: number;
  speedLimitKmh: number;
  isBridge?: boolean;
  isTunnel?: boolean;
}

export interface WorldLandmark {
  id: string;
  name: string;
  regionId: RegionId;
  category: 'viewpoint' | 'garage' | 'service' | 'mission_hub' | 'landmark';
  x: number;
  y: number;
  z: number;
  nodeId: string;
  description: string;
  rewardVc: number;
}

export const REGIONS: Record<RegionId, RegionInfo> = {
  lumiere_city: {
    id: 'lumiere_city',
    name: 'Lumière City',
    subtitle: 'Metropolitan Downtown & Financial Skyline',
    description:
      'Towering glass skyscrapers, luxury hotels, illuminated boulevards, underground parking ramps, and multi-lane urban expressways.',
    accentColor: '#22d3ee',
    groundColor: '#1a202c',
    fogDay: '#8cb3d9',
    fogNight: '#091024',
    skyTopDay: '#1d56a2',
    skyHorizonDay: '#a4cce8',
    center: { x: 0, z: 0 },
    radius: 390,
    mapBounds: { x: 0, z: 0 },
  },
  silverstone_suburbs: {
    id: 'silverstone_suburbs',
    name: 'Silverstone Suburbs',
    subtitle: 'Tree-Lined Neighborhoods & Civic Roundabouts',
    description:
      'Quiet residential streets, detached homes, apartment complexes, parks, neighborhood shops, and smooth circular roundabouts.',
    accentColor: '#38bdf8',
    groundColor: '#28452e',
    fogDay: '#9cc8dc',
    fogNight: '#0b1626',
    skyTopDay: '#2063a6',
    skyHorizonDay: '#b4dceb',
    center: { x: -560, z: -220 },
    radius: 360,
    mapBounds: { x: -560, z: -220 },
  },
  alpine_frontier: {
    id: 'alpine_frontier',
    name: 'The Alpine Frontier',
    subtitle: 'High-Altitude Switchbacks & Mountain Tunnels',
    description:
      'Real 3D mountain peaks climbing above the valley, hairpin bends, carved rock tunnels, deep gorges, and snowy overlooks.',
    accentColor: '#bae6fd',
    groundColor: '#36443a',
    fogDay: '#a9cadc',
    fogNight: '#0a1420',
    skyTopDay: '#1a5a96',
    skyHorizonDay: '#c2dfee',
    center: { x: 40, z: -880 },
    radius: 460,
    mapBounds: { x: 40, z: -880 },
  },
  azure_coast: {
    id: 'azure_coast',
    name: 'Azure Coast',
    subtitle: 'Clifftop Viaducts, Marinas & Oceanfront Curves',
    description:
      'Sweeping coastal highways hugging shimmering waters, luxury cliffside villas, sunset viewpoints, bridges, and marina piers.',
    accentColor: '#06b6d4',
    groundColor: '#b7a682',
    fogDay: '#94d1eb',
    fogNight: '#081528',
    skyTopDay: '#0e74b8',
    skyHorizonDay: '#a9e2f5',
    center: { x: 780, z: -200 },
    radius: 470,
    mapBounds: { x: 780, z: -200 },
  },
  greenwild_forests: {
    id: 'greenwild_forests',
    name: 'Greenwild Forests',
    subtitle: 'Winding Woodland Trails & River Crossings',
    description:
      'Dense evergreen canopies, serene lakes, wooden river bridges, gentle hills, and winding forest roads.',
    accentColor: '#10b981',
    groundColor: '#1e3f27',
    fogDay: '#8ec0b2',
    fogNight: '#081715',
    skyTopDay: '#1e668a',
    skyHorizonDay: '#add6ce',
    center: { x: -860, z: -640 },
    radius: 430,
    mapBounds: { x: -860, z: -640 },
  },
  desert_expanse: {
    id: 'desert_expanse',
    name: 'The Desert Expanse',
    subtitle: 'Red-Rock Canyons, Dunes & Sweeping Straights',
    description:
      'Warm sandstone mesas, sweeping sand dunes, canyon bridges, desert fuel stations, and glowing golden-hour horizons.',
    accentColor: '#f59e0b',
    groundColor: '#a66f46',
    fogDay: '#e0b992',
    fogNight: '#1a1019',
    skyTopDay: '#2d72b5',
    skyHorizonDay: '#f0c496',
    center: { x: -620, z: 720 },
    radius: 480,
    mapBounds: { x: -620, z: 720 },
  },
  industrial_harbor: {
    id: 'industrial_harbor',
    name: 'Industrial Harbor',
    subtitle: 'Container Terminals, Cranes & Freight Overpasses',
    description:
      'Massive port cranes, stacked shipping containers, logistics warehouses, freight corridors, and elevated port ramps.',
    accentColor: '#e8d5b7',
    groundColor: '#252932',
    fogDay: '#8ba4b8',
    fogNight: '#0b101c',
    skyTopDay: '#265380',
    skyHorizonDay: '#a4bacd',
    center: { x: 540, z: 720 },
    radius: 430,
    mapBounds: { x: 540, z: 720 },
  },
};

export const REGION_LIST: RegionInfo[] = Object.values(REGIONS);

/**
 * Deterministic 3D world terrain heightfield.
 * Mountain slopes rise in the north Alpine Frontier, coastal terrain drops into the ocean east of Azure Coast,
 * and rolling hills/dunes shape Greenwild Forests & Desert Expanse.
 */
export function getRawTerrainHeight(x: number, z: number): number {
  // Smooth distance helpers
  const distAlpine = Math.hypot(x - 40, z + 920);
  const alpineFactor = Math.max(0, 1 - distAlpine / 560);

  const distForest = Math.hypot(x + 860, z + 640);
  const forestFactor = Math.max(0, 1 - distForest / 520);

  const distDesert = Math.hypot(x + 620, z - 720);
  const desertFactor = Math.max(0, 1 - distDesert / 560);

  // Coastal ocean drop-off to the far east (x > 960)
  const oceanDrop = x > 920 ? Math.min(1, (x - 920) / 140) * -4.2 : 0;

  // Base organic waves
  const waveA = Math.sin(x * 0.008) * Math.cos(z * 0.008);
  const waveB = Math.sin((x + z) * 0.015) * 0.5;
  const hills = (waveA + waveB) * 6.5;

  // Dramatic alpine ridges
  const alpineElev = alpineFactor * alpineFactor * (44 + Math.sin(x * 0.012) * 14 + Math.cos(z * 0.014) * 10);
  const forestElev = forestFactor * (8 + hills * 0.8);
  const desertDunes = desertFactor * (4 + Math.sin(x * 0.014 + z * 0.009) * 5.5);

  return Math.max(-4.5, alpineElev + forestElev + desertDunes + oceanDrop);
}

export function getRegionAt(x: number, z: number): RegionInfo {
  let best = REGIONS.lumiere_city;
  let bestScore = Infinity;
  for (const r of REGION_LIST) {
    const d = Math.hypot(x - r.center.x, z - r.center.z) / r.radius;
    if (d < bestScore) {
      bestScore = d;
      best = r;
    }
  }
  return best;
}

/**
 * Interconnected Open-World Road Graph:
 * 18 Nodes + 26 Curved/Highway/Mountain/Coastal/Suburban Edges with smooth elevation transitions.
 */
export const WORLD_NODES: WorldNode[] = [
  // Lumière City Downtown Grid
  { id: 'city_central', name: 'Lumière Central Plaza', x: 0, y: 0, z: 0, kind: 'roundabout', regionId: 'lumiere_city', deckRadius: 24, hasTrafficLights: false },
  { id: 'city_north', name: 'Aurora Tower Junction', x: 0, y: 0, z: -260, kind: 'intersection', regionId: 'lumiere_city', deckRadius: 17, hasTrafficLights: true },
  { id: 'city_west', name: 'Grand Boulevard West', x: -260, y: 0, z: 0, kind: 'intersection', regionId: 'lumiere_city', deckRadius: 17, hasTrafficLights: true },
  { id: 'city_east', name: 'Marina Gate Exchange', x: 280, y: 0, z: 0, kind: 'intersection', regionId: 'lumiere_city', deckRadius: 17, hasTrafficLights: true },
  { id: 'city_south', name: 'Metro South Expressway', x: 0, y: 0, z: 280, kind: 'intersection', regionId: 'lumiere_city', deckRadius: 18, hasTrafficLights: true },

  // Silverstone Suburbs
  { id: 'suburb_circle', name: 'Silverstone Roundabout', x: -560, y: 0, z: -140, kind: 'roundabout', regionId: 'silverstone_suburbs', deckRadius: 21 },
  { id: 'suburb_north', name: 'Oakridge Crossing', x: -520, y: 2, z: -440, kind: 't_junction', regionId: 'silverstone_suburbs', deckRadius: 15 },

  // Greenwild Forests
  { id: 'forest_lake', name: 'Greenwild Lake Bridge', x: -900, y: 6, z: -340, kind: 't_junction', regionId: 'greenwild_forests', deckRadius: 16 },
  { id: 'forest_north', name: 'Timberline Pass', x: -780, y: 14, z: -780, kind: 't_junction', regionId: 'greenwild_forests', deckRadius: 16 },

  // The Alpine Frontier (real elevation!)
  { id: 'alpine_base', name: 'Alpine Foothills Gate', x: -120, y: 12, z: -560, kind: 't_junction', regionId: 'alpine_frontier', deckRadius: 16 },
  { id: 'alpine_summit', name: 'Alpine Crest Overlook', x: 40, y: 42, z: -960, kind: 'roundabout', regionId: 'alpine_frontier', deckRadius: 20 },
  { id: 'alpine_east', name: 'Glacier Ridge Tunnel', x: 520, y: 18, z: -720, kind: 't_junction', regionId: 'alpine_frontier', deckRadius: 16 },

  // Azure Coast
  { id: 'coast_north', name: 'Cap Azure Clifftop', x: 840, y: 8, z: -520, kind: 't_junction', regionId: 'azure_coast', deckRadius: 16 },
  { id: 'coast_marina', name: 'Azure Marina Promenade', x: 860, y: 1.5, z: -60, kind: 'roundabout', regionId: 'azure_coast', deckRadius: 20 },
  { id: 'coast_south', name: 'Pacific Viaduct South', x: 780, y: 2, z: 360, kind: 't_junction', regionId: 'azure_coast', deckRadius: 16 },

  // Industrial Harbor
  { id: 'harbor_gate', name: 'Port Horizon Terminal', x: 520, y: 0, z: 700, kind: 'intersection', regionId: 'industrial_harbor', deckRadius: 18, hasTrafficLights: true },

  // The Desert Expanse
  { id: 'desert_station', name: 'Mirage Service Outpost', x: -480, y: 2, z: 680, kind: 'roundabout', regionId: 'desert_expanse', deckRadius: 20 },
  { id: 'desert_canyon', name: 'Redstone Canyon Span', x: -940, y: 6, z: 380, kind: 't_junction', regionId: 'desert_expanse', deckRadius: 16 },
];

export const WORLD_EDGES: WorldEdge[] = [
  // Lumière City core grid
  {
    id: 'e_city_cn',
    name: 'North Aurora Avenue',
    from: 'city_central',
    to: 'city_north',
    via: [[0, 0, -130]],
    category: 'city_avenue',
    regionId: 'lumiere_city',
    width: 15.2,
    speedLimitKmh: 90,
  },
  {
    id: 'e_city_cs',
    name: 'South Grand Expressway',
    from: 'city_central',
    to: 'city_south',
    via: [[0, 0, 140]],
    category: 'city_avenue',
    regionId: 'lumiere_city',
    width: 16.4,
    speedLimitKmh: 110,
  },
  {
    id: 'e_city_cw',
    name: 'West Lumière Boulevard',
    from: 'city_central',
    to: 'city_west',
    via: [[-130, 0, 0]],
    category: 'city_avenue',
    regionId: 'lumiere_city',
    width: 15.2,
    speedLimitKmh: 90,
  },
  {
    id: 'e_city_ce',
    name: 'East Skyline Boulevard',
    from: 'city_central',
    to: 'city_east',
    via: [[140, 0, 0]],
    category: 'city_avenue',
    regionId: 'lumiere_city',
    width: 15.2,
    speedLimitKmh: 100,
  },
  // City ring curves
  {
    id: 'e_city_nw',
    name: 'North-West Ring Highway',
    from: 'city_north',
    to: 'city_west',
    via: [[-175, 0, -195]],
    category: 'highway',
    regionId: 'lumiere_city',
    width: 16.0,
    speedLimitKmh: 120,
  },
  {
    id: 'e_city_ne',
    name: 'North-East Ring Highway',
    from: 'city_north',
    to: 'city_east',
    via: [[195, 0, -195]],
    category: 'highway',
    regionId: 'lumiere_city',
    width: 16.0,
    speedLimitKmh: 120,
  },
  {
    id: 'e_city_sw',
    name: 'South-West Loop',
    from: 'city_west',
    to: 'city_south',
    via: [[-190, 0, 195]],
    category: 'city_avenue',
    regionId: 'lumiere_city',
    width: 15.0,
    speedLimitKmh: 100,
  },
  {
    id: 'e_city_se',
    name: 'South-East Loop',
    from: 'city_east',
    to: 'city_south',
    via: [[210, 0, 200]],
    category: 'city_avenue',
    regionId: 'lumiere_city',
    width: 15.0,
    speedLimitKmh: 100,
  },

  // Silverstone Suburbs connections
  {
    id: 'e_sub_in',
    name: 'Silverstone Parkway',
    from: 'city_west',
    to: 'suburb_circle',
    via: [[-410, 0, -45]],
    category: 'suburban_street',
    regionId: 'silverstone_suburbs',
    width: 13.6,
    speedLimitKmh: 80,
  },
  {
    id: 'e_sub_up',
    name: 'Oakridge Crescent',
    from: 'suburb_circle',
    to: 'suburb_north',
    via: [[-610, 1, -290]],
    category: 'suburban_street',
    regionId: 'silverstone_suburbs',
    width: 13.2,
    speedLimitKmh: 75,
  },
  {
    id: 'e_sub_alp',
    name: 'Northern Foothills Link',
    from: 'suburb_north',
    to: 'alpine_base',
    via: [[-330, 7, -530]],
    category: 'highway',
    regionId: 'silverstone_suburbs',
    width: 14.8,
    speedLimitKmh: 110,
  },

  // Greenwild Forests winding S-curves & bridge
  {
    id: 'e_for_sub',
    name: 'Greenwild River Road',
    from: 'suburb_circle',
    to: 'forest_lake',
    via: [[-740, 2.5, -180], [-830, 4.5, -280]],
    category: 'forest_trail',
    regionId: 'greenwild_forests',
    width: 12.6,
    speedLimitKmh: 85,
    isBridge: true,
  },
  {
    id: 'e_for_climb',
    name: 'Evergreen Switchbacks',
    from: 'forest_lake',
    to: 'forest_north',
    via: [[-960, 10, -560], [-840, 12, -680]],
    category: 'forest_trail',
    regionId: 'greenwild_forests',
    width: 12.6,
    speedLimitKmh: 85,
  },
  {
    id: 'e_for_alp',
    name: 'Timberline Ridge Highway',
    from: 'forest_north',
    to: 'alpine_summit',
    via: [[-480, 26, -880], [-220, 35, -960]],
    category: 'mountain_pass',
    regionId: 'alpine_frontier',
    width: 13.4,
    speedLimitKmh: 95,
  },

  // Alpine Frontier winding climbs, hairpins & tunnel
  {
    id: 'e_alp_approach',
    name: 'Lumière-Alpine Expressway',
    from: 'city_north',
    to: 'alpine_base',
    via: [[-50, 5, -410]],
    category: 'highway',
    regionId: 'alpine_frontier',
    width: 15.6,
    speedLimitKmh: 130,
  },
  {
    id: 'e_alp_switchback',
    name: 'Alpine Serpentines',
    from: 'alpine_base',
    to: 'alpine_summit',
    via: [
      [-230, 21, -690],
      [130, 31, -780],
      [-110, 38, -890],
    ],
    category: 'mountain_pass',
    regionId: 'alpine_frontier',
    width: 13.0,
    speedLimitKmh: 80,
    isTunnel: true,
  },
  {
    id: 'e_alp_descent',
    name: 'Glacier Gorge Descent',
    from: 'alpine_summit',
    to: 'alpine_east',
    via: [[280, 33, -900], [430, 24, -810]],
    category: 'mountain_pass',
    regionId: 'alpine_frontier',
    width: 13.2,
    speedLimitKmh: 90,
    isTunnel: true,
  },

  // Azure Coast curves & viaducts
  {
    id: 'e_coast_alp',
    name: 'Clifftop Horizon Route',
    from: 'alpine_east',
    to: 'coast_north',
    via: [[700, 12, -640]],
    category: 'coastal_route',
    regionId: 'azure_coast',
    width: 14.2,
    speedLimitKmh: 110,
  },
  {
    id: 'e_coast_upper',
    name: 'Azure Cliff Highway',
    from: 'coast_north',
    to: 'coast_marina',
    via: [[920, 4.5, -310]],
    category: 'coastal_route',
    regionId: 'azure_coast',
    width: 14.6,
    speedLimitKmh: 120,
  },
  {
    id: 'e_coast_city',
    name: 'Marina Causeway Bridge',
    from: 'city_east',
    to: 'coast_marina',
    via: [[560, 3.2, -40]],
    category: 'highway',
    regionId: 'azure_coast',
    width: 15.8,
    speedLimitKmh: 130,
    isBridge: true,
  },
  {
    id: 'e_coast_lower',
    name: 'Pacific Beachfront Curve',
    from: 'coast_marina',
    to: 'coast_south',
    via: [[895, 1.5, 160]],
    category: 'coastal_route',
    regionId: 'azure_coast',
    width: 14.4,
    speedLimitKmh: 110,
  },

  // Industrial Harbor & Southern Freight Ring
  {
    id: 'e_harbor_coast',
    name: 'East Port Viaduct',
    from: 'coast_south',
    to: 'harbor_gate',
    via: [[690, 4.0, 560]],
    category: 'harbor_freight',
    regionId: 'industrial_harbor',
    width: 15.8,
    speedLimitKmh: 110,
    isBridge: true,
  },
  {
    id: 'e_harbor_city',
    name: 'Harbor Freight Freeway',
    from: 'city_south',
    to: 'harbor_gate',
    via: [[260, 0, 520]],
    category: 'highway',
    regionId: 'industrial_harbor',
    width: 16.4,
    speedLimitKmh: 130,
  },

  // Desert Expanse sweeping curves
  {
    id: 'e_des_harbor',
    name: 'Southern Trans-Continental',
    from: 'harbor_gate',
    to: 'desert_station',
    via: [[20, 1.5, 790]],
    category: 'desert_road',
    regionId: 'desert_expanse',
    width: 16.0,
    speedLimitKmh: 140,
  },
  {
    id: 'e_des_city',
    name: 'Mirage Interstate',
    from: 'city_south',
    to: 'desert_station',
    via: [[-240, 1.0, 510]],
    category: 'highway',
    regionId: 'desert_expanse',
    width: 16.2,
    speedLimitKmh: 140,
  },
  {
    id: 'e_des_canyon',
    name: 'Redstone Canyon Sweep',
    from: 'desert_station',
    to: 'desert_canyon',
    via: [[-760, 4.5, 590]],
    category: 'desert_road',
    regionId: 'desert_expanse',
    width: 14.8,
    speedLimitKmh: 130,
    isBridge: true,
  },
  {
    id: 'e_des_forest',
    name: 'Western Frontier Highway',
    from: 'desert_canyon',
    to: 'forest_lake',
    via: [[-960, 5.5, 20]],
    category: 'highway',
    regionId: 'greenwild_forests',
    width: 14.6,
    speedLimitKmh: 120,
  },
];

export const WORLD_LANDMARKS: WorldLandmark[] = [
  {
    id: 'lm_lumiere_garage',
    name: 'Lumière Flagship Garage',
    regionId: 'lumiere_city',
    category: 'garage',
    x: 24,
    y: 0,
    z: 24,
    nodeId: 'city_central',
    description: 'Central downtown tuning & vehicle showcase hub.',
    rewardVc: 150,
  },
  {
    id: 'lm_alpine_overlook',
    name: 'Alpine Crest Overlook',
    regionId: 'alpine_frontier',
    category: 'viewpoint',
    x: 40,
    y: 42,
    z: -960,
    nodeId: 'alpine_summit',
    description: 'Highest scenic mountain summit overlooking Lumière City.',
    rewardVc: 350,
  },
  {
    id: 'lm_azure_marina',
    name: 'Azure Sunset Marina',
    regionId: 'azure_coast',
    category: 'viewpoint',
    x: 860,
    y: 1.5,
    z: -60,
    nodeId: 'coast_marina',
    description: 'Oceanfront promenade, luxury yachts, and coastal villas.',
    rewardVc: 280,
  },
  {
    id: 'lm_silverstone_park',
    name: 'Silverstone Civic Park',
    regionId: 'silverstone_suburbs',
    category: 'landmark',
    x: -560,
    y: 0,
    z: -140,
    nodeId: 'suburb_circle',
    description: 'Leafy suburban roundabout and neighborhood plaza.',
    rewardVc: 200,
  },
  {
    id: 'lm_greenwild_bridge',
    name: 'Greenwild River Crossing',
    regionId: 'greenwild_forests',
    category: 'viewpoint',
    x: -900,
    y: 6,
    z: -340,
    nodeId: 'forest_lake',
    description: 'Forest lake overlook surrounded by towering pines.',
    rewardVc: 260,
  },
  {
    id: 'lm_desert_outpost',
    name: 'Mirage Fuel & Service Outpost',
    regionId: 'desert_expanse',
    category: 'service',
    x: -480,
    y: 2,
    z: 680,
    nodeId: 'desert_station',
    description: 'Desert highway service plaza with full nitro & hull restore.',
    rewardVc: 240,
  },
  {
    id: 'lm_harbor_port',
    name: 'Port Horizon Container Yard',
    regionId: 'industrial_harbor',
    category: 'mission_hub',
    x: 520,
    y: 0,
    z: 700,
    nodeId: 'harbor_gate',
    description: 'Deep-water freight docks, cranes, and elevated ramps.',
    rewardVc: 260,
  },
  {
    id: 'lm_canyon_span',
    name: 'Redstone Canyon Bridge',
    regionId: 'desert_expanse',
    category: 'viewpoint',
    x: -940,
    y: 6,
    z: 380,
    nodeId: 'desert_canyon',
    description: 'Scenic canyon overlook linking the desert to Greenwild.',
    rewardVc: 300,
  },
];
