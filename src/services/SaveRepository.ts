export type LevelProgress = {
  completed: boolean;
  bestStars: number;
  bestLivesRemaining: number;
  attempts: number;
};

export type PlayerSaveV2 = {
  version: 2;
  unlockedLevelIds: string[];
  levelProgress: Record<string, LevelProgress>;
  rewardCoins: number;
};

export interface SaveRepository {
  load(): PlayerSaveV2;
  save(save: PlayerSaveV2): boolean;
}
