import { describe, expect, it } from 'vitest';
import { levelLoader } from '@/services/LevelLoader';
import { LocalSaveRepo, type StorageLike } from '@/services/LocalSaveRepo';
import type { PlayerSaveV2, SaveRepository } from '@/services/SaveRepository';
import { calculateStars, ProgressionSystem } from './ProgressionSystem';

class MemoryStorage implements StorageLike {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

class MemoryRepo implements SaveRepository {
  private saveData: PlayerSaveV2 | null = null;

  load(): PlayerSaveV2 {
    return this.saveData
      ? structuredClone(this.saveData)
      : {
          version: 2,
          unlockedLevelIds: ['level-01'],
          levelProgress: {},
          rewardCoins: 0,
        };
  }

  save(save: PlayerSaveV2): boolean {
    this.saveData = structuredClone(save);
    return true;
  }
}

describe('ProgressionSystem', () => {
  it('rates a win from lives remaining against the JSON thresholds', () => {
    const level = levelLoader.load('level-01');
    expect(calculateStars(15, 15, level.starThresholds)).toBe(3);
    expect(calculateStars(8, 15, level.starThresholds)).toBe(2);
    expect(calculateStars(4, 15, level.starThresholds)).toBe(1);
    expect(calculateStars(0, 15, level.starThresholds)).toBe(0);
  });

  it('unlocks the next level and grants its completion reward only once', () => {
    const repo = new MemoryRepo();
    const progression = new ProgressionSystem(levelLoader.list(), repo);
    expect(progression.isUnlocked('level-01')).toBe(true);
    expect(progression.isUnlocked('level-02')).toBe(false);

    const result = progression.completeLevel('level-01', 15);
    expect(result.stars).toBe(3);
    expect(result.rewardCoins).toBe(levelLoader.load('level-01').reward.coins);
    expect(result.newlyUnlockedLevelId).toBe('level-02');
    expect(progression.isUnlocked('level-02')).toBe(true);

    const replay = progression.completeLevel('level-01', 8);
    expect(replay.stars).toBe(2);
    expect(replay.rewardCoins).toBe(0);
    expect(progression.getLevelCards()[0].progress?.bestStars).toBe(3);
  });

  it('preserves attempts and unlocks through a new local repository instance', () => {
    const storage = new MemoryStorage();
    const first = new ProgressionSystem(
      levelLoader.list(),
      new LocalSaveRepo(storage),
    );
    first.recordAttempt('level-01');
    first.completeLevel('level-01', 12);

    const reopened = new ProgressionSystem(
      levelLoader.list(),
      new LocalSaveRepo(storage),
    );
    expect(reopened.isUnlocked('level-02')).toBe(true);
    expect(reopened.getLevelCards()[0].progress?.attempts).toBe(1);
    expect(reopened.bankedRewardCoins).toBe(
      levelLoader.load('level-01').reward.coins,
    );
  });
});
