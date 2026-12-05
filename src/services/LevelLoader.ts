import { parseLevelConfig, type LevelConfig } from '@/core/config';

const levelModules = import.meta.glob('../data/levels/level-*.json', {
  eager: true,
  import: 'default',
});

export class LevelLoader {
  private readonly levels: LevelConfig[] = Object.values(levelModules)
    .map((data) => parseLevelConfig(data))
    .sort((a, b) => a.id.localeCompare(b.id));

  list(): readonly LevelConfig[] {
    return this.levels;
  }

  load(levelId: string): LevelConfig {
    const level = this.levels.find((item) => item.id === levelId);
    if (!level) throw new Error(`Level not found: ${levelId}`);
    return level;
  }
}

export const levelLoader = new LevelLoader();
