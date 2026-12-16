import { AchievementDef } from '../types/game';

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_1km',
    title: 'First Horizon',
    description: 'Drive or ride at least 1,000 meters in a single run.',
    rewardCredits: 350,
    icon: 'Flag',
  },
  {
    id: 'highway_explorer',
    title: 'Highway Explorer',
    description: 'Cover 5,000 meters in a single run across evolving routes.',
    rewardCredits: 950,
    icon: 'Compass',
  },
  {
    id: 'speed_demon',
    title: 'Triple-Century Club',
    description: 'Reach 300 KM/H on the open highway.',
    rewardCredits: 850,
    icon: 'Gauge',
  },
  {
    id: 'near_miss_master',
    title: 'Apex Weaver',
    description: 'Pull off 25 near-miss overtakes in a single run or 100 total.',
    rewardCredits: 1100,
    icon: 'Zap',
  },
  {
    id: 'two_wheel_ace',
    title: 'Two-Wheel Virtuoso',
    description: 'Travel 10,000 meters across motorcycle categories.',
    rewardCredits: 1200,
    icon: 'Bike',
  },
  {
    id: 'career_chapter_1',
    title: 'First Ignition Complete',
    description: 'Complete all 5 levels in Chapter 01.',
    rewardCredits: 1400,
    icon: 'Award',
  },
  {
    id: 'collector',
    title: 'Curated Fleet',
    description: 'Unlock at least 6 distinct machines in your collection.',
    rewardCredits: 1600,
    icon: 'Car',
  },
  {
    id: 'maxed_out',
    title: 'Bespoke Engineering',
    description: 'Upgrade any vehicle system to Level 5.',
    rewardCredits: 900,
    icon: 'Wrench',
  },
];
