import { describe, expect, it } from 'vitest';
import { Enemy } from './Enemy';
import { getEnemyDefinition } from '@/data/definitions';

describe('Enemy', () => {
  it('takes damage and becomes inactive when health reaches zero', () => {
    const enemy = new Enemy();
    enemy.reset(0, 0, getEnemyDefinition('grunt'));

    expect(enemy.takeDamage(1)).toBe(false);
    expect(enemy.health).toBe(1);
    expect(enemy.takeDamage(1)).toBe(true);
    expect(enemy.health).toBe(0);
    expect(enemy.active).toBe(false);
  });

  it('does not take damage while inactive', () => {
    const enemy = new Enemy();
    enemy.reset(0, 0, getEnemyDefinition('grunt'));
    enemy.takeDamage(enemy.health);

    expect(enemy.takeDamage(4)).toBe(false);
    expect(enemy.health).toBe(0);
  });
});
