import type { LevelConfig } from '@/core/config';
import type {
  LevelProgress,
  PlayerSaveV2,
  SaveRepository,
} from '@/services/SaveRepository';

export type LevelCardState = {
  level: LevelConfig;
  unlocked: boolean;
  progress: LevelProgress | null;
};

export type CompletionResult = {
  stars: number;
  rewardCoins: number;
  newlyUnlockedLevelId: string | null;
};

export function calculateStars(
  livesRemaining: number,
  startingLives: number,
  thresholds: LevelConfig['starThresholds'],
): number {
  if (livesRemaining <= 0 || startingLives <= 0) return 0;
  const remainingFraction = Math.min(1, livesRemaining / startingLives);
  if (remainingFraction >= thresholds.three) return 3;
  if (remainingFraction >= thresholds.two) return 2;
  return 1;
}

export class ProgressionSystem {
  private saveData: PlayerSaveV2;
  private readonly levelIds: string[];

  constructor(
    private readonly levels: readonly LevelConfig[],
    private readonly repository: SaveRepository,
  ) {
    this.levelIds = levels.map((level) => level.id);
    this.saveData = repository.load();
    this.normalizeSave();
  }

  get bankedRewardCoins(): number {
    return this.saveData.rewardCoins;
  }

  getLevelCards(): LevelCardState[] {
    return this.levels.map((level) => ({
      level,
      unlocked: this.saveData.unlockedLevelIds.includes(level.id),
      progress: this.saveData.levelProgress[level.id] ?? null,
    }));
  }

  isUnlocked(levelId: string): boolean {
    return this.saveData.unlockedLevelIds.includes(levelId);
  }

  getNextUnlockedLevelId(levelId: string): string | null {
    const index = this.levelIds.indexOf(levelId);
    const nextLevelId = this.levelIds[index + 1];
    return nextLevelId && this.isUnlocked(nextLevelId) ? nextLevelId : null;
  }

  recordAttempt(levelId: string): void {
    if (!this.isUnlocked(levelId)) return;
    const previous = this.saveData.levelProgress[levelId] ?? {
      completed: false,
      bestStars: 0,
      bestLivesRemaining: 0,
      attempts: 0,
    };
    this.saveData.levelProgress[levelId] = {
      ...previous,
      attempts: previous.attempts + 1,
    };
    this.persist();
  }

  completeLevel(levelId: string, livesRemaining: number): CompletionResult {
    const levelIndex = this.levelIds.indexOf(levelId);
    const level = this.levels[levelIndex];
    if (!level || !this.isUnlocked(levelId)) {
      throw new Error(`Cannot complete locked or unknown level: ${levelId}`);
    }
    const stars = calculateStars(
      livesRemaining,
      level.startingLives,
      level.starThresholds,
    );
    const previous = this.saveData.levelProgress[levelId] ?? {
      completed: false,
      bestStars: 0,
      bestLivesRemaining: 0,
      attempts: 0,
    };
    const rewardCoins = previous.completed ? 0 : level.reward.coins;
    this.saveData.levelProgress[levelId] = {
      completed: true,
      bestStars: Math.max(previous.bestStars, stars),
      bestLivesRemaining: Math.max(previous.bestLivesRemaining, livesRemaining),
      attempts: previous.attempts,
    };
    this.saveData.rewardCoins += rewardCoins;

    let newlyUnlockedLevelId: string | null = null;
    const nextLevelId = this.levelIds[levelIndex + 1];
    if (nextLevelId && !this.isUnlocked(nextLevelId)) {
      this.saveData.unlockedLevelIds.push(nextLevelId);
      newlyUnlockedLevelId = nextLevelId;
    }
    this.persist();
    return { stars, rewardCoins, newlyUnlockedLevelId };
  }

  private normalizeSave(): void {
    const validIds = new Set(this.levelIds);
    const unlockedLevelIds = this.saveData.unlockedLevelIds.filter((id) =>
      validIds.has(id),
    );
    if (this.levelIds[0] && !unlockedLevelIds.includes(this.levelIds[0])) {
      unlockedLevelIds.unshift(this.levelIds[0]);
    }
    const levelProgress = Object.fromEntries(
      Object.entries(this.saveData.levelProgress).filter(([id]) =>
        validIds.has(id),
      ),
    );
    const normalized = { ...this.saveData, unlockedLevelIds, levelProgress };
    if (JSON.stringify(normalized) !== JSON.stringify(this.saveData)) {
      this.saveData = normalized;
      this.persist();
    }
  }

  private persist(): void {
    this.repository.save(this.saveData);
  }
}
