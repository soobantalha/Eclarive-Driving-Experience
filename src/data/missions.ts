import { EnvironmentId } from '../types/game';

export interface ExplorationMission {
  id: string;
  title: string;
  type: 'distance' | 'near_miss' | 'speed';
  target: number;
  unit: string;
  rewardVc: number;
}

export const EXPLORATION_MISSIONS: ExplorationMission[] = [
  { id: 'm_horizon_800', title: 'Horizon Opening', type: 'distance', target: 800, unit: 'm', rewardVc: 180 },
  { id: 'm_precision_3', title: 'Thread the Needle', type: 'near_miss', target: 3, unit: 'passes', rewardVc: 240 },
  { id: 'm_surge_240', title: 'Velocity Surge', type: 'speed', target: 240, unit: 'km/h', rewardVc: 260 },
  { id: 'm_horizon_2500', title: 'Continental Run', type: 'distance', target: 2500, unit: 'm', rewardVc: 420 },
  { id: 'm_precision_8', title: 'Apex Slalom', type: 'near_miss', target: 8, unit: 'passes', rewardVc: 480 },
  { id: 'm_surge_310', title: 'Supersonic Horizon', type: 'speed', target: 310, unit: 'km/h', rewardVc: 550 },
];

export const SCENIC_DISCOVERIES: Record<EnvironmentId, { name: string; subtitle: string }[]> = {
  metropolitan: [
    { name: 'Aurora Viaduct', subtitle: 'Metropolitan Steel Skyway' },
    { name: 'Titanium Towers', subtitle: 'Downtown Express Corridor' },
  ],
  night_city: [
    { name: 'Obsidian Spire', subtitle: 'Nocturnal City Center' },
    { name: 'Indigo Crossing', subtitle: 'Illuminated Skyline Span' },
  ],
  coastal: [
    { name: 'Pacific Viaduct', subtitle: 'Oceanfront Cliff Highway' },
    { name: 'Azure Cove Span', subtitle: 'Tidal Horizon Pass' },
  ],
  mountain: [
    { name: 'Alpine Crest Tunnel', subtitle: 'High-Altitude Ridge Route' },
    { name: 'Silverpine Overlook', subtitle: 'Mist Valley Crossing' },
  ],
  desert: [
    { name: 'Redstone Archway', subtitle: 'Sun-Baked Canyon Interstate' },
    { name: 'Mirage Mesa', subtitle: 'Desert Horizon Straight' },
  ],
  forest: [
    { name: 'Cedar Canopy Bend', subtitle: 'Greenwild Forest Corridor' },
    { name: 'Timberline Bridge', subtitle: 'Moss Creek Span' },
  ],
  rainy: [
    { name: 'Stormfront Overpass', subtitle: 'Wet Mirror Expressway' },
    { name: 'Mistwall Tunnel', subtitle: 'Slick Asphalt Approach' },
  ],
  boulevard: [
    { name: 'Lumière Gallery Strip', subtitle: 'Grand Architectural Boulevard' },
    { name: 'Champagne Plaza', subtitle: 'Flagship Promenade' },
  ],
  industrial: [
    { name: 'Gantry Terminal', subtitle: 'Harbor Freight Corridor' },
    { name: 'Ironworks Span', subtitle: 'Steel Dock Viaduct' },
  ],
  sunrise: [
    { name: 'First Light Crest', subtitle: 'Eastern Horizon Approach' },
    { name: 'Amber Overlook', subtitle: 'Dawn Expressway' },
  ],
};
