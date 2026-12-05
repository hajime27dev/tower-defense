import { describe, expect, it } from 'vitest';
import { ConfigValidationError, parseLevelConfig } from './config';
import { sampleLevel } from '@/data/sampleLevel';

describe('parseLevelConfig', () => {
  it('accepts a valid level config', () => {
    expect(parseLevelConfig(sampleLevel)).toEqual(sampleLevel);
  });

  it('rejects a level without a valid path', () => {
    expect(() => parseLevelConfig({ ...sampleLevel, paths: [[]] })).toThrow(
      ConfigValidationError,
    );
  });
});
