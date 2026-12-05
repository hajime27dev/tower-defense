import { describe, expect, it } from 'vitest';
import { EconomySystem } from './EconomySystem';

describe('EconomySystem', () => {
  it('spends coins only when the player can afford a tower', () => {
    const economy = new EconomySystem(100, 3);

    expect(economy.spend(60)).toBe(true);
    expect(economy.coins).toBe(40);
    expect(economy.spend(60)).toBe(false);
    expect(economy.coins).toBe(40);
  });

  it('awards kill coins and signals defeat when lives run out', () => {
    const economy = new EconomySystem(0, 2);
    expect(economy.hasDefeatedAll(1)).toBe(false);
    economy.rewardKill(30);
    expect(economy.coins).toBe(30);
    expect(economy.defeatedEnemies).toBe(1);
    expect(economy.hasDefeatedAll(1)).toBe(true);
    expect(economy.loseLife()).toBe(false);
    expect(economy.loseLife()).toBe(true);
    expect(economy.lives).toBe(0);
  });
});
