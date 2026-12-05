import type {
  EnemyAbility,
  EnemyDefinition,
  PoisonEffect,
  SlowEffect,
} from '@/data/definitions';
import type { PathSystem } from '@/systems/PathSystem';

export type ActiveStatus =
  | { type: 'slow'; remaining: number; magnitude: number }
  | {
      type: 'poison';
      remaining: number;
      damagePerTick: number;
      tickInterval: number;
      tickTimer: number;
    };

export class Enemy {
  id = 0;
  x = 0;
  y = 0;
  health = 0;
  maxHealth = 0;
  speed = 0;
  reward = 0;
  name = 'Grunt';
  armor = 0;
  resistances: EnemyDefinition['resistances'] = {};
  abilities: EnemyAbility[] = [];
  statuses: ActiveStatus[] = [];
  waypointIndex = 0;
  pathProgress = 0;
  active = false;
  color = '#a7473d';
  private abilityTimers = new Map<number, number>();

  reset(x: number, y: number, definition: EnemyDefinition): void {
    this.x = x;
    this.y = y;
    this.health = definition.health;
    this.maxHealth = definition.health;
    this.speed = definition.speed;
    this.reward = definition.reward;
    this.name = definition.name;
    this.armor = definition.armor;
    this.resistances = definition.resistances;
    this.abilities = definition.abilities;
    this.color = definition.color;
    this.waypointIndex = 1;
    this.pathProgress = 0;
    this.statuses = [];
    this.abilityTimers.clear();
    this.active = true;
  }

  takeDamage(amount: number): boolean {
    if (!this.active || amount <= 0) return false;
    this.health = Math.max(0, this.health - amount);
    if (this.health === 0) this.active = false;
    return !this.active;
  }

  heal(amount: number): void {
    if (this.active)
      this.health = Math.min(this.maxHealth, this.health + amount);
  }

  addStatus(effect: SlowEffect | PoisonEffect, magnitudeScale = 1): void {
    if (effect.type === 'slow') {
      const existing = this.statuses.find((status) => status.type === 'slow');
      if (existing?.type === 'slow') {
        existing.remaining = Math.max(existing.remaining, effect.duration);
        existing.magnitude = Math.max(
          existing.magnitude,
          effect.magnitude * magnitudeScale,
        );
      } else {
        this.statuses.push({
          type: 'slow',
          remaining: effect.duration,
          magnitude: effect.magnitude * magnitudeScale,
        });
      }
      return;
    }

    const existing = this.statuses.find((status) => status.type === 'poison');
    if (existing?.type === 'poison') {
      existing.remaining = Math.max(existing.remaining, effect.duration);
      existing.damagePerTick = Math.max(
        existing.damagePerTick,
        effect.damagePerTick * magnitudeScale,
      );
      existing.tickInterval = Math.min(
        existing.tickInterval,
        effect.tickInterval,
      );
    } else {
      this.statuses.push({
        type: 'poison',
        remaining: effect.duration,
        damagePerTick: effect.damagePerTick * magnitudeScale,
        tickInterval: effect.tickInterval,
        tickTimer: effect.tickInterval,
      });
    }
  }

  updateStatuses(deltaSeconds: number): number {
    let poisonDamage = 0;
    for (const status of this.statuses) {
      status.remaining -= deltaSeconds;
      if (status.type !== 'poison') continue;
      status.tickTimer -= deltaSeconds;
      while (status.tickTimer <= 0 && status.remaining > -deltaSeconds) {
        poisonDamage += status.damagePerTick;
        status.tickTimer += status.tickInterval;
      }
    }
    this.statuses = this.statuses.filter((status) => status.remaining > 0);
    return poisonDamage;
  }

  get isFlying(): boolean {
    return this.abilities.some((ability) => ability.type === 'flying');
  }

  getEffectiveSpeed(): number {
    let multiplier = 1;
    const healthFraction = this.health / this.maxHealth;
    for (const ability of this.abilities) {
      if (
        (ability.type === 'haste' || ability.type === 'rage') &&
        healthFraction <= ability.healthThreshold
      ) {
        multiplier = Math.max(multiplier, ability.speedMultiplier);
      }
    }
    const slow = this.statuses
      .filter((status) => status.type === 'slow')
      .reduce((maximum, status) => Math.max(maximum, status.magnitude), 0);
    return this.speed * multiplier * Math.max(0, 1 - slow);
  }

  abilityReady(index: number, interval: number, deltaSeconds: number): boolean {
    const elapsed = (this.abilityTimers.get(index) ?? interval) - deltaSeconds;
    if (elapsed <= 0) {
      this.abilityTimers.set(index, interval);
      return true;
    }
    this.abilityTimers.set(index, elapsed);
    return false;
  }

  advance(path: PathSystem, deltaSeconds: number): boolean {
    if (!this.active) return false;
    const movement = path.advance(
      this,
      this.waypointIndex,
      this.getEffectiveSpeed(),
      deltaSeconds,
    );
    this.pathProgress += Math.hypot(movement.x - this.x, movement.y - this.y);
    this.x = movement.x;
    this.y = movement.y;
    this.waypointIndex = movement.waypointIndex;
    return movement.completed;
  }
}
