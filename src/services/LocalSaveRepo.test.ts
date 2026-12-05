import { describe, expect, it } from 'vitest';
import { LocalSaveRepo, SAVE_KEY, type StorageLike } from './LocalSaveRepo';

class MemoryStorage implements StorageLike {
  values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }
}

describe('LocalSaveRepo', () => {
  it('persists a versioned save across repository instances', () => {
    const storage = new MemoryStorage();
    const firstRepo = new LocalSaveRepo(storage);
    const save = firstRepo.load();
    save.rewardCoins = 120;
    save.unlockedLevelIds.push('level-02');
    expect(firstRepo.save(save)).toBe(true);

    const reopened = new LocalSaveRepo(storage).load();
    expect(reopened.version).toBe(2);
    expect(reopened.rewardCoins).toBe(120);
    expect(reopened.unlockedLevelIds).toContain('level-02');
  });

  it('migrates version 1 saves to the current schema', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 1,
        unlockedLevelIds: ['level-01', 'level-02'],
        progress: {
          'level-01': {
            completed: true,
            stars: 2,
            bestLivesRemaining: 8,
            attempts: 3,
          },
        },
        rewardCoins: 50,
      }),
    );

    const migrated = new LocalSaveRepo(storage).load();
    expect(migrated.version).toBe(2);
    expect(migrated.levelProgress['level-01'].bestStars).toBe(2);
    expect(JSON.parse(storage.getItem(SAVE_KEY) ?? '{}').version).toBe(2);
  });

  it('starts fresh and replaces corrupted data without throwing', () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, '{this is not valid JSON');

    expect(() => new LocalSaveRepo(storage).load()).not.toThrow();
    const fresh = new LocalSaveRepo(storage).load();
    expect(fresh.version).toBe(2);
    expect(fresh.unlockedLevelIds).toEqual(['level-01']);
    expect(JSON.parse(storage.getItem(SAVE_KEY) ?? '{}').version).toBe(2);
  });

  it('starts fresh when the stored structure fails validation', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 2,
        unlockedLevelIds: ['level-01'],
        levelProgress: { 'level-01': { completed: 'yes' } },
        rewardCoins: 0,
      }),
    );

    expect(new LocalSaveRepo(storage).load().levelProgress).toEqual({});
  });
});
