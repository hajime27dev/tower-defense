import { describe, expect, it } from 'vitest';
import { Enemy } from '@/entities/Enemy';
import { Tower } from '@/entities/Tower';
import { getEnemyDefinition, getTowerDefinition } from '@/data/definitions';
import { CombatSystem } from './CombatSystem';

describe('CombatSystem', () => {
  const combat = new CombatSystem();

  it('applies armor and damage-type resistance from enemy data', () => {
    const armored = new Enemy();
    armored.reset(0, 0, getEnemyDefinition('armored'));

    const damage = combat.damageAmount(armored, 3, 'physical');
    expect(damage).toBeCloseTo(1.485);
  });

  it('applies splash damage and composable slow effects from tower data', () => {
    const cannon = new Tower(getTowerDefinition('cannon'), 0, 0);
    const primary = new Enemy();
    const nearby = new Enemy();
    primary.reset(10, 0, getEnemyDefinition('grunt'));
    nearby.reset(55, 0, getEnemyDefinition('grunt'));
    const cannonKills = combat.resolveAttack(primary, cannon.attack, [
      primary,
      nearby,
    ]);
    expect(primary.health).toBe(0);
    expect(nearby.health).toBeCloseTo(0.05);
    expect(cannonKills).toContain(primary);

    const frost = new Tower(getTowerDefinition('frost'), 0, 0);
    const runner = new Enemy();
    runner.reset(20, 0, getEnemyDefinition('runner'));
    combat.resolveAttack(runner, frost.attack, [runner]);
    expect(runner.statuses.some((status) => status.type === 'slow')).toBe(true);
    expect(runner.getEffectiveSpeed()).toBeLessThan(runner.speed);
  });

  it('ticks poison damage over its configured duration', () => {
    const poisonTower = new Tower(getTowerDefinition('poison'), 0, 0);
    const grunt = new Enemy();
    grunt.reset(20, 0, getEnemyDefinition('grunt'));
    combat.resolveAttack(grunt, poisonTower.attack, [grunt]);
    expect(grunt.statuses.some((status) => status.type === 'poison')).toBe(
      true,
    );
    expect(combat.updateStatuses(grunt, 1)).toBe(false);
    expect(grunt.health).toBeLessThan(getEnemyDefinition('grunt').health);
  });
});
