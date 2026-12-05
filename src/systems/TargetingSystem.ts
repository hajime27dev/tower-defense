import type { Enemy } from '@/entities/Enemy';
import type { Tower } from '@/entities/Tower';
import type { TargetingMode } from '@/data/definitions';

export class TargetingSystem {
  selectTarget(
    tower: Tower,
    enemies: readonly Enemy[],
    mode: TargetingMode = tower.targetingMode,
  ): Enemy | undefined {
    const inRange = enemies.filter(
      (enemy) =>
        enemy.active &&
        (!enemy.isFlying || tower.canTargetFlying) &&
        Math.hypot(enemy.x - tower.x, enemy.y - tower.y) <= tower.range,
    );
    const compare = {
      first: (a: Enemy, b: Enemy) => b.pathProgress - a.pathProgress,
      last: (a: Enemy, b: Enemy) => a.pathProgress - b.pathProgress,
      strongest: (a: Enemy, b: Enemy) => b.health - a.health,
      closest: (a: Enemy, b: Enemy) =>
        Math.hypot(a.x - tower.x, a.y - tower.y) -
        Math.hypot(b.x - tower.x, b.y - tower.y),
    }[mode];
    return inRange.sort(compare)[0];
  }
}
