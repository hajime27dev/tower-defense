import type { Enemy } from '@/entities/Enemy';

export class Tower {
  readonly cost = 60;
  readonly range = 205;
  readonly damage = 1;
  readonly fireInterval = 0.72;
  cooldown = 0;

  constructor(
    readonly x: number,
    readonly y: number,
  ) {}

  update(deltaSeconds: number): void {
    this.cooldown = Math.max(0, this.cooldown - deltaSeconds);
  }

  findTarget(enemies: readonly Enemy[]): Enemy | undefined {
    if (this.cooldown > 0) return undefined;
    return enemies
      .filter(
        (enemy) =>
          enemy.active &&
          Math.hypot(enemy.x - this.x, enemy.y - this.y) <= this.range,
      )
      .sort((a, b) => b.waypointIndex - a.waypointIndex)[0];
  }

  fire(): void {
    this.cooldown = this.fireInterval;
  }
}
