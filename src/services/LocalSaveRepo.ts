import type {
  LevelProgress,
  PlayerSaveV2,
  SaveRepository,
} from '@/services/SaveRepository';

export const SAVE_KEY = 'tower-defense.player-save';
export const CURRENT_SAVE_VERSION = 2;

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

type SaveV1 = {
  version: 1;
  unlockedLevelIds: string[];
  progress: Record<
    string,
    {
      completed: boolean;
      stars: number;
      bestLivesRemaining: number;
      attempts: number;
    }
  >;
  rewardCoins?: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNaturalNumber(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 0;
}

function isLevelProgress(value: unknown): value is LevelProgress {
  return (
    isRecord(value) &&
    typeof value.completed === 'boolean' &&
    isNaturalNumber(value.bestStars) &&
    Number(value.bestStars) <= 3 &&
    isNaturalNumber(value.bestLivesRemaining) &&
    isNaturalNumber(value.attempts)
  );
}

export function isPlayerSaveV2(value: unknown): value is PlayerSaveV2 {
  if (
    !isRecord(value) ||
    value.version !== CURRENT_SAVE_VERSION ||
    !Array.isArray(value.unlockedLevelIds) ||
    !value.unlockedLevelIds.every((id) => typeof id === 'string') ||
    !isRecord(value.levelProgress) ||
    !isNaturalNumber(value.rewardCoins)
  ) {
    return false;
  }
  return Object.values(value.levelProgress).every(isLevelProgress);
}

export function createFreshSave(): PlayerSaveV2 {
  return {
    version: CURRENT_SAVE_VERSION,
    unlockedLevelIds: ['level-01'],
    levelProgress: {},
    rewardCoins: 0,
  };
}

export function migrateSave(value: unknown): PlayerSaveV2 {
  if (!isRecord(value)) throw new Error('Save data must be an object.');
  if (value.version === CURRENT_SAVE_VERSION) {
    if (!isPlayerSaveV2(value)) throw new Error('Save data failed validation.');
    return value;
  }
  if (value.version === 1) {
    const oldSave = value as unknown as SaveV1;
    if (
      !Array.isArray(oldSave.unlockedLevelIds) ||
      !oldSave.unlockedLevelIds.every((id) => typeof id === 'string') ||
      !isRecord(oldSave.progress)
    ) {
      throw new Error('Version 1 save data failed validation.');
    }
    const levelProgress: Record<string, LevelProgress> = {};
    for (const [id, progress] of Object.entries(oldSave.progress)) {
      if (
        !isRecord(progress) ||
        typeof progress.completed !== 'boolean' ||
        !isNaturalNumber(progress.stars) ||
        Number(progress.stars) > 3 ||
        !isNaturalNumber(progress.bestLivesRemaining) ||
        !isNaturalNumber(progress.attempts)
      ) {
        throw new Error(`Version 1 progress for ${id} failed validation.`);
      }
      levelProgress[id] = {
        completed: progress.completed,
        bestStars: progress.stars,
        bestLivesRemaining: progress.bestLivesRemaining,
        attempts: progress.attempts,
      };
    }
    const migrated: PlayerSaveV2 = {
      version: CURRENT_SAVE_VERSION,
      unlockedLevelIds: [...oldSave.unlockedLevelIds],
      levelProgress,
      rewardCoins:
        oldSave.rewardCoins !== undefined &&
        isNaturalNumber(oldSave.rewardCoins)
          ? oldSave.rewardCoins
          : 0,
    };
    if (!isPlayerSaveV2(migrated))
      throw new Error('Migrated save failed validation.');
    return migrated;
  }
  throw new Error('Unsupported save version.');
}

function browserStorage(): StorageLike | undefined {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      return globalThis.localStorage;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export class LocalSaveRepo implements SaveRepository {
  private readonly storage?: StorageLike;

  constructor(storage = browserStorage()) {
    this.storage = storage;
  }

  load(): PlayerSaveV2 {
    if (!this.storage) return createFreshSave();
    try {
      const serialized = this.storage.getItem(SAVE_KEY);
      if (serialized === null) {
        const fresh = createFreshSave();
        this.save(fresh);
        return fresh;
      }
      const parsed: unknown = JSON.parse(serialized);
      const save = migrateSave(parsed);
      if (!isPlayerSaveV2(parsed) || parsed.version !== CURRENT_SAVE_VERSION) {
        this.save(save);
      }
      return save;
    } catch {
      const fresh = createFreshSave();
      this.save(fresh);
      return fresh;
    }
  }

  save(save: PlayerSaveV2): boolean {
    if (!this.storage || !isPlayerSaveV2(save)) return false;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(save));
      return true;
    } catch {
      return false;
    }
  }
}
