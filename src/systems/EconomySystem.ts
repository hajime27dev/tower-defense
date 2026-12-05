export class EconomySystem {
  coins: number;
  lives: number;
  defeatedEnemies = 0;

  constructor(startingCoins: number, startingLives: number) {
    this.coins = startingCoins;
    this.lives = startingLives;
  }

  spend(amount: number): boolean {
    if (amount < 0 || this.coins < amount) return false;
    this.coins -= amount;
    return true;
  }

  rewardKill(amount: number): void {
    this.defeatedEnemies += 1;
    this.coins += Math.max(0, amount);
  }

  hasDefeatedAll(totalEnemies: number): boolean {
    return this.defeatedEnemies === totalEnemies;
  }

  loseLife(amount = 1): boolean {
    this.lives = Math.max(0, this.lives - Math.max(0, amount));
    return this.lives === 0;
  }
}
