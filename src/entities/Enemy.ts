import type { PathSystem } from '@/systems/PathSystem';

export class Enemy {
  id = 0;
  x = 0;
  y = 0;
  health = 0;
  maxHealth = 0;
  speed = 0;
  waypointIndex = 0;
  active = false;

  reset(x: number, y: number, health: number, speed: number): void {
    this.x = x;
    this.y = y;
    this.health = health;
    this.maxHealth = health;
    this.speed = speed;
    this.waypointIndex = 1;
    this.active = true;
  }

  takeDamage(amount: number): boolean {
    if (!this.active || amount <= 0) return false;
    this.health = Math.max(0, this.health - amount);
    if (this.health === 0) this.active = false;
    return !this.active;
  }

  advance(path: PathSystem, deltaSeconds: number): boolean {
    if (!this.active) return false;
    const movement = path.advance(
      this,
      this.waypointIndex,
      this.speed,
      deltaSeconds,
    );
    this.x = movement.x;
    this.y = movement.y;
    this.waypointIndex = movement.waypointIndex;
    return movement.completed;
  }
}
