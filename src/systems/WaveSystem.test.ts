import { describe, expect, it } from 'vitest';
import { WaveSystem } from './WaveSystem';

describe('WaveSystem', () => {
  it('schedules all groups at their configured intervals and tracks wave progress', () => {
    const waves = new WaveSystem([
      {
        delay: 1,
        groups: [{ enemy: 'grunt', count: 2, interval: 0.5 }],
      },
      {
        delay: 2,
        groups: [{ enemy: 'runner', count: 1, interval: 1 }],
      },
    ]);

    expect(waves.totalEnemies).toBe(3);
    expect(waves.update(0.99)).toEqual([]);
    expect(waves.update(0.01)).toEqual([{ enemyId: 'grunt', waveNumber: 1 }]);
    expect(waves.currentWave).toBe(1);
    expect(waves.update(0.5)).toEqual([{ enemyId: 'grunt', waveNumber: 1 }]);
    expect(waves.update(2.5)).toEqual([{ enemyId: 'runner', waveNumber: 2 }]);
    expect(waves.isComplete).toBe(true);
    expect(waves.remainingToSpawn).toBe(0);
  });
});
