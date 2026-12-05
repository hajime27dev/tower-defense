import enemyData from '@/data/enemies.json';
import towerData from '@/data/towers.json';

export type DamageType = 'physical' | 'magic' | 'fire' | 'ice' | 'poison';
export type TargetingMode = 'first' | 'last' | 'strongest' | 'closest';

export type SlowEffect = {
  type: 'slow';
  duration: number;
  magnitude: number;
};

export type PoisonEffect = {
  type: 'poison';
  duration: number;
  damagePerTick: number;
  tickInterval: number;
};

export type SplashEffect = {
  type: 'splash';
  radius: number;
  damageMultiplier: number;
};

export type TowerEffect = SlowEffect | PoisonEffect | SplashEffect;

export type TowerUpgrade = {
  cost: number;
  damage?: number;
  range?: number;
  fireInterval?: number;
  effectMagnitude?: number;
};

export type TowerDefinition = {
  id: string;
  name: string;
  cost: number;
  color: string;
  range: number;
  damage: number;
  fireInterval: number;
  projectileSpeed: number;
  damageType: DamageType;
  canTargetFlying: boolean;
  targetingModes: TargetingMode[];
  effects: TowerEffect[];
  upgrades: TowerUpgrade[];
};

export type EnemyAbility =
  | { type: 'haste' | 'rage'; healthThreshold: number; speedMultiplier: number }
  | { type: 'flying' }
  | { type: 'regeneration'; amount: number; interval: number }
  | { type: 'healAura'; amount: number; interval: number; radius: number };

export type EnemyDefinition = {
  id: string;
  name: string;
  health: number;
  speed: number;
  reward: number;
  color: string;
  armor: number;
  resistances: Partial<Record<DamageType, number>>;
  abilities: EnemyAbility[];
};

const towerList = towerData as TowerDefinition[];
const enemyList = enemyData as EnemyDefinition[];

function indexById<T extends { id: string }>(
  items: T[],
  kind: string,
): Record<string, T> {
  const result: Record<string, T> = {};
  for (const item of items) {
    if (!item.id || result[item.id])
      throw new Error(`Invalid or duplicate ${kind} id: ${item.id}`);
    result[item.id] = item;
  }
  return result;
}

export const TOWERS = indexById(towerList, 'tower');
export const ENEMIES = indexById(enemyList, 'enemy');

export function getTowerDefinition(id: string): TowerDefinition {
  const definition = TOWERS[id];
  if (!definition) throw new Error(`Unknown tower definition: ${id}`);
  return definition;
}

export function getEnemyDefinition(id: string): EnemyDefinition {
  const definition = ENEMIES[id];
  if (!definition) throw new Error(`Unknown enemy definition: ${id}`);
  return definition;
}

export function colorToNumber(color: string): number {
  return Number.parseInt(color.replace('#', ''), 16);
}
