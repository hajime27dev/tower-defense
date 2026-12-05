import type { LevelConfig } from '@/core/config';

export const sampleLevel: LevelConfig = {
  id: 'level-01',
  name: 'Meadow Crossing',
  startingCoins: 120,
  startingLives: 3,
  allowedTowers: ['archer'],
  paths: [
    [
      [0, 4],
      [4, 4],
      [4, 1],
      [9, 1],
      [9, 7],
      [15, 7],
    ],
  ],
  waves: [
    {
      delay: 2,
      groups: [{ enemy: 'grunt', count: 5, interval: 1.4 }],
    },
  ],
};
