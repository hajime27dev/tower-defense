import { describe, expect, it } from 'vitest';
import { Enemy } from './Enemy';

describe('Enemy', () => {
  it('takes damage and becomes inactive when health reaches zero', () => {
    const enemy = new Enemy();
    enemy.reset(0, 0, 2, 10);

    expect(enemy.takeDamage(1)).toBe(false);
    expect(enemy.health).toBe(1);
    expect(enemy.takeDamage(1)).toBe(true);
    expect(enemy.health).toBe(0);
    expect(enemy.active).toBe(false);
  });

  it('does not take damage while inactive', () => {
    const enemy = new Enemy();
    enemy.reset(0, 0, 1, 10);
    enemy.takeDamage(1);

    expect(enemy.takeDamage(4)).toBe(false);
    expect(enemy.health).toBe(0);
  });
});
