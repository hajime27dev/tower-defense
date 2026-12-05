import { describe, expect, it } from 'vitest';
import { levelLoader } from './LevelLoader';

describe('LevelLoader', () => {
  it('discovers and validates all five JSON levels in order', () => {
    const levels = levelLoader.list();
    expect(levels.map((level) => level.id)).toEqual([
      'level-01',
      'level-02',
      'level-03',
      'level-04',
      'level-05',
    ]);
    expect(levelLoader.load('level-03').paths[0]).not.toEqual(
      levelLoader.load('level-01').paths[0],
    );
  });

  it('rejects an unknown level id', () => {
    expect(() => levelLoader.load('level-99')).toThrow('Level not found');
  });
});
