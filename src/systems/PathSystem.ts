export type Point = { x: number; y: number };

export type PathMovement = {
  x: number;
  y: number;
  waypointIndex: number;
  completed: boolean;
};

/** Advances a moving object along fixed world-coordinate waypoints. */
export class PathSystem {
  constructor(readonly waypoints: readonly Point[]) {
    if (waypoints.length < 2) {
      throw new Error('A path must contain at least two waypoints.');
    }
  }

  advance(
    position: Point,
    waypointIndex: number,
    speed: number,
    deltaSeconds: number,
  ): PathMovement {
    let x = position.x;
    let y = position.y;
    let nextIndex = waypointIndex;
    let distanceLeft = Math.max(0, speed * deltaSeconds);

    while (distanceLeft > 0 && nextIndex < this.waypoints.length) {
      const target = this.waypoints[nextIndex];
      const dx = target.x - x;
      const dy = target.y - y;
      const distance = Math.hypot(dx, dy);

      if (distance <= distanceLeft || distance === 0) {
        x = target.x;
        y = target.y;
        distanceLeft -= distance;
        nextIndex += 1;
      } else {
        x += (dx / distance) * distanceLeft;
        y += (dy / distance) * distanceLeft;
        distanceLeft = 0;
      }
    }

    return {
      x,
      y,
      waypointIndex: nextIndex,
      completed: nextIndex >= this.waypoints.length,
    };
  }

  static getGridCells(waypoints: readonly Point[]): Set<string> {
    const cells = new Set<string>();
    for (let segment = 0; segment < waypoints.length - 1; segment += 1) {
      const from = waypoints[segment];
      const to = waypoints[segment + 1];
      const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
      if (steps === 0) {
        cells.add(`${Math.round(from.x)},${Math.round(from.y)}`);
        continue;
      }
      for (let step = 0; step <= steps; step += 1) {
        const x = Math.round(from.x + ((to.x - from.x) * step) / steps);
        const y = Math.round(from.y + ((to.y - from.y) * step) / steps);
        cells.add(`${x},${y}`);
      }
    }
    return cells;
  }

  static isCellBuildable(
    column: number,
    row: number,
    columns: number,
    rows: number,
    blockedCells: ReadonlySet<string>,
  ): boolean {
    return (
      Number.isInteger(column) &&
      Number.isInteger(row) &&
      column >= 0 &&
      column < columns &&
      row >= 0 &&
      row < rows &&
      !blockedCells.has(`${column},${row}`)
    );
  }
}
