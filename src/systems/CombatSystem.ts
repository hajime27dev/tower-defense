import type { Enemy } from '@/entities/Enemy';
import type { TowerAttack } from '@/entities/Tower';
import type { EnemyAbility } from '@/data/definitions';

export class CombatSystem {
  damageAmount(enemy: Enemy, amount: number, damageType: string): number {
    const resistance =
      enemy.resistances[damageType as keyof typeof enemy.resistances] ?? 0;
    const armorMultiplier = damageType === 'physical' ? 1 - enemy.armor : 1;
    return Math.max(0, amount * (1 - resistance) * armorMultiplier);
  }

  resolveAttack(
    target: Enemy,
    attack: TowerAttack,
    enemies: readonly Enemy[],
  ): Enemy[] {
    if (!target.active) return [];
    const killed: Enemy[] = [];
    this.applyDamage(target, attack.damage, attack.damageType, killed);

    for (const effect of attack.effects) {
      if (effect.type === 'splash') {
        for (const enemy of enemies) {
          if (
            enemy !== target &&
            enemy.active &&
            Math.hypot(enemy.x - target.x, enemy.y - target.y) <= effect.radius
          ) {
            this.applyDamage(
              enemy,
              attack.damage * effect.damageMultiplier,
              attack.damageType,
              killed,
            );
          }
        }
      } else if (target.active) {
        target.addStatus(effect);
      }
    }
    return killed;
  }

  updateStatuses(enemy: Enemy, deltaSeconds: number): boolean {
    const poisonDamage = enemy.updateStatuses(deltaSeconds);
    if (poisonDamage <= 0) return false;
    return enemy.takeDamage(this.damageAmount(enemy, poisonDamage, 'poison'));
  }

  updateEnemyAbilities(enemies: readonly Enemy[], deltaSeconds: number): void {
    for (const enemy of enemies) {
      if (!enemy.active) continue;
      enemy.abilities.forEach((ability, index) => {
        if (ability.type === 'regeneration') {
          if (enemy.abilityReady(index, ability.interval, deltaSeconds)) {
            enemy.heal(ability.amount);
          }
        } else if (
          ability.type === 'healAura' &&
          enemy.abilityReady(index, ability.interval, deltaSeconds)
        ) {
          for (const ally of enemies) {
            if (
              ally !== enemy &&
              ally.active &&
              Math.hypot(ally.x - enemy.x, ally.y - enemy.y) <= ability.radius
            ) {
              ally.heal(ability.amount);
            }
          }
        }
      });
    }
  }

  private applyDamage(
    enemy: Enemy,
    amount: number,
    damageType: string,
    killed: Enemy[],
  ): void {
    const damage = this.damageAmount(enemy, amount, damageType);
    if (enemy.takeDamage(damage)) killed.push(enemy);
  }
}

export type { EnemyAbility };
