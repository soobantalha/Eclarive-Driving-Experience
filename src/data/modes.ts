import { GameModeConfig } from '../types/game';

export const GAME_MODES: GameModeConfig[] = [
  {
    id: 'career',
    name: 'CAREER CHAPTERS',
    tagline: '10 Chapters • 50 Progressive Levels & Medals',
    description:
      'Progress through 50 curated highway stages with Traffic-Rider-style overtakes, speed trials, rain challenges, tunnels, bridges, and Bronze/Silver/Gold medals.',
    scoreMultiplier: 1.25,
    creditMultiplier: 1.25,
    hasCollisions: true,
    trafficMultiplier: 1.0,
    accentColor: '#D4BC91',
  },
  {
    id: 'endless',
    name: 'ENDLESS HIGHWAY',
    tagline: 'Curved Expressways • Dynamic Weather & Biomes',
    description:
      'Drive or ride indefinitely along curved multi-lane highways spanning 10 evolving environments, tunnels, bridges, and intelligent mixed traffic.',
    scoreMultiplier: 1.0,
    creditMultiplier: 1.0,
    hasCollisions: true,
    trafficMultiplier: 1.0,
    accentColor: '#6387FF',
  },
  {
    id: 'open_world',
    name: 'OPEN WORLD FREE ROAM',
    tagline: '7 Connected Regions • A* GPS & Landmarks',
    description:
      'Explore an interconnected 3D open world spanning Lumière City, Alpine Frontier, Azure Coast, Silverstone, Desert Expanse, Greenwild, and Industrial Harbor.',
    scoreMultiplier: 1.2,
    creditMultiplier: 1.2,
    hasCollisions: true,
    trafficMultiplier: 1.0,
    accentColor: '#8CE4EC',
  },
  {
    id: 'time_attack',
    name: 'TIME ATTACK',
    tagline: '90 Seconds on the Clock',
    description:
      'Cover maximum distance before time expires. Checkpoints and near-miss overtakes award bonus seconds.',
    scoreMultiplier: 1.3,
    creditMultiplier: 1.25,
    hasCollisions: true,
    timeLimitSeconds: 90,
    trafficMultiplier: 1.05,
    accentColor: '#D4BC91',
  },
  {
    id: 'high_speed',
    name: 'HIGH SPEED CHALLENGE',
    tagline: 'Stay Above 160 KM/H',
    description:
      'Once up to speed, never drop below 160 KM/H for more than 5 seconds while carving dense lanes.',
    scoreMultiplier: 1.6,
    creditMultiplier: 1.5,
    hasCollisions: true,
    minSpeedKmh: 160,
    trafficMultiplier: 1.2,
    accentColor: '#9271E8',
  },
  {
    id: 'zen',
    name: 'ZEN CRUISE',
    tagline: 'Pure Horizon Flow',
    description:
      'Lighter traffic and zero crash elimination so you can soak in cockpit views, sunrises, and engine acoustics.',
    scoreMultiplier: 0.6,
    creditMultiplier: 0.75,
    hasCollisions: false,
    trafficMultiplier: 0.5,
    accentColor: '#2DD4A8',
  },
  {
    id: 'night_drive',
    name: 'NIGHT DRIVE',
    tagline: 'Midnight Headlights & Reflections',
    description:
      'Permanent nocturnal highways with high-beam cones, glowing taillights, wet reflections, and 1.5x score multipliers.',
    scoreMultiplier: 1.5,
    creditMultiplier: 1.4,
    hasCollisions: true,
    trafficMultiplier: 1.15,
    lockedTime: 'night',
    accentColor: '#9271E8',
  },
  {
    id: 'horizon_rivals',
    name: 'HORIZON RIVALS',
    tagline: 'THE ROAD IS YOUR BATTLEFIELD.',
    description:
      'Competitive point-to-point racing against up to 7 intelligent AI rivals, named Rival Duels, and multi-event Championships through live traffic.',
    scoreMultiplier: 1.65,
    creditMultiplier: 1.55,
    hasCollisions: true,
    trafficMultiplier: 0.9,
    accentColor: '#FF4D79',
  },
];

export function getModeConfig(id: string): GameModeConfig {
  return GAME_MODES.find((m) => m.id === id) ?? GAME_MODES[0];
}
