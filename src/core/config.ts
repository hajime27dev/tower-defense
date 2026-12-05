export type WaveGroupConfig = {
  readonly enemy: string;
  readonly count: number;
  readonly interval: number;
};

export type WaveConfig = {
  readonly delay: number;
  readonly groups: readonly WaveGroupConfig[];
};

export type LevelReward = { readonly coins: number };
export type StarThresholds = {
  readonly two: number;
  readonly three: number;
};

export type LevelConfig = {
  readonly id: string;
  readonly name: string;
  readonly startingCoins: number;
  readonly startingLives: number;
  readonly allowedTowers: readonly string[];
  readonly paths: readonly (readonly (readonly [number, number])[])[];
  readonly waves: readonly WaveConfig[];
  readonly starThresholds: StarThresholds;
  readonly reward: LevelReward;
};

export class ConfigValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigValidationError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isCoordinate(value: unknown): value is readonly [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every(
      (coordinate) =>
        typeof coordinate === 'number' && Number.isFinite(coordinate),
    )
  );
}

/** Validate untrusted JSON data before the game uses it as a level config. */
export function parseLevelConfig(value: unknown): LevelConfig {
  if (!isRecord(value))
    throw new ConfigValidationError('Level config must be an object.');
  if (typeof value.id !== 'string' || value.id.trim() === '') {
    throw new ConfigValidationError('Level config must have a non-empty id.');
  }
  if (typeof value.name !== 'string' || value.name.trim() === '') {
    throw new ConfigValidationError('Level config must have a non-empty name.');
  }
  if (
    !isNonNegativeNumber(value.startingCoins) ||
    !isNonNegativeNumber(value.startingLives)
  ) {
    throw new ConfigValidationError(
      'Starting coins and lives must be non-negative numbers.',
    );
  }
  if (
    !Array.isArray(value.allowedTowers) ||
    !value.allowedTowers.every((item) => typeof item === 'string')
  ) {
    throw new ConfigValidationError(
      'allowedTowers must be an array of strings.',
    );
  }
  if (
    !Array.isArray(value.paths) ||
    !value.paths.every(
      (path) =>
        Array.isArray(path) && path.length >= 2 && path.every(isCoordinate),
    )
  ) {
    throw new ConfigValidationError(
      'Each path must contain at least two numeric coordinates.',
    );
  }
  if (
    !Array.isArray(value.waves) ||
    !value.waves.every(
      (wave) =>
        isRecord(wave) &&
        isNonNegativeNumber(wave.delay) &&
        Array.isArray(wave.groups) &&
        wave.groups.every(
          (group) =>
            isRecord(group) &&
            typeof group.enemy === 'string' &&
            Number.isInteger(group.count) &&
            Number(group.count) > 0 &&
            isNonNegativeNumber(group.interval),
        ),
    )
  ) {
    throw new ConfigValidationError(
      'Waves must contain valid delays and enemy groups.',
    );
  }

  if (
    !isRecord(value.starThresholds) ||
    !isNonNegativeNumber(value.starThresholds.two) ||
    !isNonNegativeNumber(value.starThresholds.three) ||
    Number(value.starThresholds.two) > 1 ||
    Number(value.starThresholds.three) > 1 ||
    Number(value.starThresholds.three) < Number(value.starThresholds.two)
  ) {
    throw new ConfigValidationError(
      'Star thresholds must be ordered fractions between zero and one.',
    );
  }
  if (!isRecord(value.reward) || !isNonNegativeNumber(value.reward.coins)) {
    throw new ConfigValidationError(
      'Level reward must contain non-negative coins.',
    );
  }

  return value as unknown as LevelConfig;
}
