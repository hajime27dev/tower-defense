import type {
  DamageType,
  TargetingMode,
  TowerDefinition,
  TowerEffect,
  TowerUpgrade,
} from '@/data/definitions';

export type TowerAttack = {
  damage: number;
  damageType: DamageType;
  projectileSpeed: number;
  effects: TowerEffect[];
};

export class Tower {
  readonly id: string;
  readonly name: string;
  readonly cost: number;
  readonly color: string;
  readonly canTargetFlying: boolean;
  readonly targetingModes: TargetingMode[];
  readonly upgrades: TowerUpgrade[];
  readonly x: number;
  readonly y: number;
  range: number;
  damage: number;
  fireInterval: number;
  projectileSpeed: number;
  damageType: DamageType;
  effects: TowerEffect[];
  cooldown = 0;
  level = 0;
  targetingMode: TargetingMode = 'first';
  private readonly baseDefinition: TowerDefinition;

  constructor(definition: TowerDefinition, x: number, y: number) {
    this.baseDefinition = definition;
    this.id = definition.id;
    this.name = definition.name;
    this.cost = definition.cost;
    this.color = definition.color;
    this.canTargetFlying = definition.canTargetFlying;
    this.targetingModes = definition.targetingModes;
    this.upgrades = definition.upgrades;
    this.x = x;
    this.y = y;
    this.range = definition.range;
    this.damage = definition.damage;
    this.fireInterval = definition.fireInterval;
    this.projectileSpeed = definition.projectileSpeed;
    this.damageType = definition.damageType;
    this.effects = definition.effects;
  }

  get nextUpgrade(): TowerUpgrade | undefined {
    return this.upgrades[this.level];
  }

  get attack(): TowerAttack {
    return {
      damage: this.damage,
      damageType: this.damageType,
      projectileSpeed: this.projectileSpeed,
      effects: this.effects.map((effect) => ({ ...effect })),
    };
  }

  upgrade(): boolean {
    const next = this.nextUpgrade;
    if (!next) return false;
    this.damage = next.damage ?? this.damage;
    this.range = next.range ?? this.range;
    this.fireInterval = next.fireInterval ?? this.fireInterval;
    if (next.effectMagnitude !== undefined) {
      this.effects = this.baseDefinition.effects.map((effect) => {
        if (effect.type === 'slow') {
          return { ...effect, magnitude: next.effectMagnitude! };
        }
        if (effect.type === 'poison') {
          return { ...effect, damagePerTick: next.effectMagnitude! };
        }
        return effect;
      });
    }
    this.level += 1;
    return true;
  }

  update(deltaSeconds: number): void {
    this.cooldown = Math.max(0, this.cooldown - deltaSeconds);
  }

  fire(): void {
    this.cooldown = this.fireInterval;
  }
}
