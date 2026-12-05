import type { WaveConfig } from '@/core/config';

export type ScheduledSpawn = {
  enemyId: string;
  waveNumber: number;
};

type TimedSpawn = ScheduledSpawn & { at: number };

/** Converts wave and group JSON into a timed, deterministic spawn schedule. */
export class WaveSystem {
  private readonly schedule: TimedSpawn[] = [];
  private elapsed = 0;
  private cursor = 0;
  currentWave = 0;

  constructor(waves: readonly WaveConfig[]) {
    let scheduleTime = 0;
    waves.forEach((wave, waveIndex) => {
      scheduleTime += wave.delay;
      for (const group of wave.groups) {
        for (let index = 0; index < group.count; index += 1) {
          this.schedule.push({
            at: scheduleTime,
            enemyId: group.enemy,
            waveNumber: waveIndex + 1,
          });
          scheduleTime += group.interval;
        }
      }
    });
  }

  get totalEnemies(): number {
    return this.schedule.length;
  }

  get remainingToSpawn(): number {
    return this.schedule.length - this.cursor;
  }

  get waveCount(): number {
    return this.schedule.reduce(
      (maximum, spawn) => Math.max(maximum, spawn.waveNumber),
      0,
    );
  }

  get isComplete(): boolean {
    return this.cursor === this.schedule.length;
  }

  update(deltaSeconds: number): ScheduledSpawn[] {
    this.elapsed += Math.max(0, deltaSeconds);
    const due: ScheduledSpawn[] = [];
    while (
      this.cursor < this.schedule.length &&
      this.schedule[this.cursor].at <= this.elapsed + 1e-9
    ) {
      const spawn = this.schedule[this.cursor];
      due.push({ enemyId: spawn.enemyId, waveNumber: spawn.waveNumber });
      this.currentWave = spawn.waveNumber;
      this.cursor += 1;
    }
    return due;
  }
}
