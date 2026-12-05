import type { TowerAttack } from '@/entities/Tower';

export class Projectile {
  x = 0;
  y = 0;
  targetId = 0;
  speed = 0;
  attack: TowerAttack = {
    damage: 0,
    damageType: 'physical',
    projectileSpeed: 0,
    effects: [],
  };
  active = false;

  reset(x: number, y: number, targetId: number, attack: TowerAttack): void {
    this.x = x;
    this.y = y;
    this.targetId = targetId;
    this.speed = attack.projectileSpeed;
    this.attack = attack;
    this.active = true;
  }

  /** Returns true when the projectile hit its target or the target disappeared. */
  advance(
    target: { active: boolean; x: number; y: number } | undefined,
    deltaSeconds: number,
  ): boolean {
    if (!this.active || !target?.active) {
      this.active = false;
      return true;
    }

    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const distance = Math.hypot(dx, dy);
    const travel = this.speed * deltaSeconds;
    if (distance <= travel || distance === 0) {
      this.active = false;
      return true;
    }

    this.x += (dx / distance) * travel;
    this.y += (dy / distance) * travel;
    return false;
  }
}
