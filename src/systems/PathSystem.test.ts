import { describe, expect, it } from 'vitest';
import { PathSystem } from './PathSystem';

describe('PathSystem', () => {
  const path = new PathSystem([
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
  ]);

  it('advances along segments and carries leftover movement to the next waypoint', () => {
    const movement = path.advance({ x: 0, y: 0 }, 1, 10, 1.5);
    expect(movement).toEqual({
      x: 10,
      y: 5,
      waypointIndex: 2,
      completed: false,
    });
  });

  it('reports completion after reaching the final waypoint', () => {
    const movement = path.advance({ x: 0, y: 0 }, 1, 10, 3);
    expect(movement).toEqual({
      x: 10,
      y: 10,
      waypointIndex: 3,
      completed: true,
    });
  });

  it('marks road cells and rejects blocked or out-of-grid tower cells', () => {
    const cells = PathSystem.getGridCells([
      { x: 0, y: 1 },
      { x: 3, y: 1 },
    ]);
    expect(cells).toEqual(new Set(['0,1', '1,1', '2,1', '3,1']));
    expect(PathSystem.isCellBuildable(2, 1, 16, 9, cells)).toBe(false);
    expect(PathSystem.isCellBuildable(2, 2, 16, 9, cells)).toBe(true);
    expect(PathSystem.isCellBuildable(16, 2, 16, 9, cells)).toBe(false);
  });
});
