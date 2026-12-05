import { describe, expect, it } from 'vitest';
import { Enemy } from '@/entities/Enemy';
import { Tower } from '@/entities/Tower';
import { getEnemyDefinition, getTowerDefinition } from '@/data/definitions';
import { TargetingSystem } from './TargetingSystem';

describe('TargetingSystem', () => {
  const targeting = new TargetingSystem();
  const tower = new Tower(getTowerDefinition('archer'), 0, 0);

  it('supports first, last, strongest, and closest target modes', () => {
    const early = new Enemy();
    early.reset(30, 0, getEnemyDefinition('grunt'));
    early.pathProgress = 30;
    const late = new Enemy();
    late.reset(90, 0, getEnemyDefinition('armored'));
    late.pathProgress = 90;

    expect(targeting.selectTarget(tower, [early, late], 'first')).toBe(late);
    expect(targeting.selectTarget(tower, [early, late], 'last')).toBe(early);
    expect(targeting.selectTarget(tower, [early, late], 'strongest')).toBe(
      late,
    );
    expect(targeting.selectTarget(tower, [early, late], 'closest')).toBe(early);
  });

  it('filters flying enemies for towers that cannot target them', () => {
    const flyer = new Enemy();
    flyer.reset(25, 0, getEnemyDefinition('flyer'));
    const cannon = new Tower(getTowerDefinition('cannon'), 0, 0);

    expect(targeting.selectTarget(cannon, [flyer])).toBeUndefined();
    expect(targeting.selectTarget(tower, [flyer])).toBe(flyer);
  });
});
