import type { LevelConfig } from '@/core/config';

export const sampleLevel: LevelConfig = {
  id: 'level-01',
  name: 'First Steps',
  startingCoins: 150,
  startingLives: 20,
  allowedTowers: ['archer'],
  paths: [
    [
      [0, 5],
      [4, 5],
      [4, 2],
      [9, 2],
    ],
  ],
  waves: [
    {
      delay: 3,
      groups: [{ enemy: 'grunt', count: 5, interval: 1 }],
    },
  ],
};
