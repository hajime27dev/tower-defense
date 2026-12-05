import type { Enemy } from '@/entities/Enemy';

export class Projectile {
  x = 0;
  y = 0;
  targetId = 0;
  speed = 0;
  damage = 0;
  active = false;

  reset(x: number, y: number, targetId: number, damage: number): void {
    this.x = x;
    this.y = y;
    this.targetId = targetId;
    this.speed = 620;
    this.damage = damage;
    this.active = true;
  }

  /** Returns true when the projectile hit its target or the target disappeared. */
  advance(target: Enemy | undefined, deltaSeconds: number): boolean {
    if (!this.active || !target?.active) {
      this.active = false;
      return true;
    }

    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const distance = Math.hypot(dx, dy);
    const travel = this.speed * deltaSeconds;
    if (distance <= travel || distance === 0) {
      target.takeDamage(this.damage);
      this.active = false;
      return true;
    }

    this.x += (dx / distance) * travel;
    this.y += (dy / distance) * travel;
    return false;
  }
}
