import { describe, expect, it } from 'vitest';
import { ENEMIES, getTowerDefinition, TOWERS } from './definitions';
import { Tower } from '@/entities/Tower';

describe('JSON game definitions', () => {
  it('provides five towers with costs, combat stats, and upgrade paths', () => {
    expect(Object.keys(TOWERS)).toHaveLength(5);
    for (const definition of Object.values(TOWERS)) {
      expect(definition.cost).toBeGreaterThan(0);
      expect(definition.range).toBeGreaterThan(0);
      expect(definition.damage).toBeGreaterThan(0);
      expect(definition.upgrades.length).toBeGreaterThan(0);
    }
  });

  it('provides six enemies including ability-bearing definitions', () => {
    expect(Object.keys(ENEMIES)).toHaveLength(6);
    expect(
      Object.values(ENEMIES).some((enemy) => enemy.abilities.length > 0),
    ).toBe(true);
  });

  it('applies tower upgrades from the JSON upgrade path', () => {
    const tower = new Tower(getTowerDefinition('archer'), 0, 0);
    const baseDamage = tower.damage;
    expect(tower.upgrade()).toBe(true);
    expect(tower.level).toBe(1);
    expect(tower.damage).toBeGreaterThan(baseDamage);
  });
});
