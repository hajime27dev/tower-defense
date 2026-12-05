import Phaser from 'phaser';
import { Enemy } from '@/entities/Enemy';
import { ObjectPool } from '@/entities/ObjectPool';
import { Projectile } from '@/entities/Projectile';
import { Tower } from '@/entities/Tower';
import {
  GAME_SCENE_KEYS,
  GRID_COLUMNS,
  GRID_ROWS,
  HUD_HEIGHT,
  TILE_SIZE,
} from '@/core/Constants';
import type { LevelConfig } from '@/core/config';
import {
  colorToNumber,
  getEnemyDefinition,
  getTowerDefinition,
  TOWERS,
  type TargetingMode,
} from '@/data/definitions';
import { EconomySystem } from '@/systems/EconomySystem';
import { PathSystem, type Point } from '@/systems/PathSystem';
import { CombatSystem } from '@/systems/CombatSystem';
import { TargetingSystem } from '@/systems/TargetingSystem';
import { WaveSystem } from '@/systems/WaveSystem';
import { levelLoader } from '@/services/LevelLoader';
import { LocalSaveRepo } from '@/services/LocalSaveRepo';
import { ProgressionSystem } from '@/systems/ProgressionSystem';

export type RoundStatus = 'playing' | 'won' | 'lost';

export type HudState = {
  coins: number;
  lives: number;
  remainingEnemies: number;
  waveNumber: number;
  waveCount: number;
  status: RoundStatus;
  message: string;
  paused: boolean;
  speed: 1 | 2 | 3;
  selectedTowerId: string | null;
  selectedTowerName: string | null;
  selectedTowerLevel: number;
  upgradeCost: number | null;
  targetingMode: TargetingMode | null;
};

const FIXED_STEP = 1 / 60;

export class GameScene extends Phaser.Scene {
  private config!: LevelConfig;
  private levelId = 'level-01';
  private progression!: ProgressionSystem;
  private path!: PathSystem;
  private pathCells = new Set<string>();
  private economy!: EconomySystem;
  private waves!: WaveSystem;
  private readonly combat = new CombatSystem();
  private readonly targeting = new TargetingSystem();
  private readonly enemies: Enemy[] = [];
  private readonly towers: Tower[] = [];
  private readonly projectiles: Projectile[] = [];
  private readonly enemyPool = new ObjectPool(
    () => new Enemy(),
    (enemy) => {
      enemy.active = false;
      enemy.health = 0;
    },
    40,
  );
  private readonly projectilePool = new ObjectPool(
    () => new Projectile(),
    (projectile) => {
      projectile.active = false;
    },
    80,
  );
  private terrain!: Phaser.GameObjects.Graphics;
  private entityGraphics!: Phaser.GameObjects.Graphics;
  private towerGraphics!: Phaser.GameObjects.Graphics;
  private fixedAccumulator = 0;
  private hudElapsed = 0;
  private nextEnemyId = 1;
  private status: RoundStatus = 'playing';
  private paused = false;
  private speed: 1 | 2 | 3 = 1;
  private selectedTowerId = 'archer';
  private selectedTower: Tower | null = null;
  private message = 'Choose a tower, then tap clear grass to build.';

  constructor() {
    super(GAME_SCENE_KEYS.game);
  }

  init(data: { levelId?: string }): void {
    this.levelId = data?.levelId ?? 'level-01';
  }

  create(): void {
    this.config = levelLoader.load(this.levelId);
    this.progression = new ProgressionSystem(
      levelLoader.list(),
      new LocalSaveRepo(),
    );
    this.progression.recordAttempt(this.config.id);
    this.economy = new EconomySystem(
      this.config.startingCoins,
      this.config.startingLives,
    );
    this.progression.recordAttempt(this.config.id);
    const gridPath = this.config.paths[0].map(([column, row]) => ({
      x: column,
      y: row,
    }));
    this.pathCells = PathSystem.getGridCells(gridPath);
    this.path = new PathSystem(
      gridPath.map((point) => this.gridToWorld(point.x, point.y)),
    );
    this.resetRoundCounters();

    this.terrain = this.add.graphics();
    this.towerGraphics = this.add.graphics();
    this.entityGraphics = this.add.graphics();
    this.drawTerrain();
    this.input.on('pointerdown', this.handleMapClick, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this);
    this.scene.launch(GAME_SCENE_KEYS.ui);
    this.publishHud();
  }

  update(_time: number, deltaMs: number): void {
    if (this.status !== 'playing' || this.paused) return;
    this.fixedAccumulator += (Math.min(deltaMs, 250) / 1000) * this.speed;
    while (this.fixedAccumulator >= FIXED_STEP) {
      this.fixedUpdate(FIXED_STEP);
      this.fixedAccumulator -= FIXED_STEP;
    }
    this.renderEntities();
  }

  restartRound(): void {
    this.clearActiveEntities();
    this.towers.length = 0;
    this.selectedTower = null;
    this.economy = new EconomySystem(
      this.config.startingCoins,
      this.config.startingLives,
    );
    this.resetRoundCounters();
    this.towerGraphics.clear();
    this.message = 'Choose a tower, then tap clear grass to build.';
    this.publishHud();
  }

  returnToMenu(): void {
    this.scene.stop(GAME_SCENE_KEYS.ui);
    this.scene.start(GAME_SCENE_KEYS.mainMenu);
  }

  selectTowerType(id: string): void {
    if (!TOWERS[id]) return;
    this.selectedTowerId = id;
    this.selectedTower = null;
    this.message = `${getTowerDefinition(id).name} selected. Tap clear grass to build.`;
    this.publishHud();
  }

  setSpeed(speed: 1 | 2 | 3): void {
    this.speed = speed;
    this.publishHud();
  }

  togglePause(): void {
    this.paused = !this.paused;
    this.message = this.paused ? 'Game paused.' : 'Game resumed.';
    this.publishHud();
  }

  upgradeSelectedTower(): void {
    const tower = this.selectedTower;
    const upgrade = tower?.nextUpgrade;
    if (!tower || !upgrade) return;
    if (!this.economy.spend(upgrade.cost)) {
      this.message = 'Not enough coins for this upgrade.';
      this.publishHud();
      return;
    }
    tower.upgrade();
    this.drawTowers();
    this.message = `${tower.name} upgraded to level ${tower.level + 1}.`;
    this.publishHud();
  }

  cycleTargetingMode(): void {
    const tower = this.selectedTower;
    if (!tower) return;
    const modes = tower.targetingModes;
    const index = modes.indexOf(tower.targetingMode);
    tower.targetingMode = modes[(index + 1) % modes.length];
    this.message = `${tower.name} targeting: ${tower.targetingMode}.`;
    this.publishHud();
  }

  getHudState(): HudState {
    return {
      coins: this.economy.coins,
      lives: this.economy.lives,
      remainingEnemies: this.waves.remainingToSpawn + this.enemies.length,
      waveNumber: this.waves.currentWave,
      waveCount: this.waves.waveCount,
      status: this.status,
      message: this.message,
      paused: this.paused,
      speed: this.speed,
      selectedTowerId: this.selectedTower?.id ?? this.selectedTowerId,
      selectedTowerName: this.selectedTower?.name ?? null,
      selectedTowerLevel: this.selectedTower?.level ?? 0,
      upgradeCost: this.selectedTower?.nextUpgrade?.cost ?? null,
      targetingMode: this.selectedTower?.targetingMode ?? null,
    };
  }

  private resetRoundCounters(): void {
    this.waves = new WaveSystem(this.config.waves);
    this.fixedAccumulator = 0;
    this.hudElapsed = 0;
    this.nextEnemyId = 1;
    this.status = 'playing';
    this.paused = false;
    this.speed = 1;
  }

  private onShutdown(): void {
    this.input.off('pointerdown', this.handleMapClick, this);
    this.clearActiveEntities();
  }

  private clearActiveEntities(): void {
    this.enemies.splice(0).forEach((enemy) => this.enemyPool.release(enemy));
    this.projectiles
      .splice(0)
      .forEach((projectile) => this.projectilePool.release(projectile));
  }

  private fixedUpdate(deltaSeconds: number): void {
    for (const spawn of this.waves.update(deltaSeconds)) {
      this.spawnEnemy(spawn.enemyId);
      this.message = `Wave ${spawn.waveNumber}: ${getEnemyDefinition(spawn.enemyId).name} incoming.`;
    }

    this.combat.updateEnemyAbilities(this.enemies, deltaSeconds);
    this.updateEnemies(deltaSeconds);
    if (this.status !== 'playing') return;
    this.updateTowers(deltaSeconds);
    this.updateProjectiles(deltaSeconds);

    if (this.waves.isComplete && this.enemies.length === 0) {
      if (this.economy.hasDefeatedAll(this.waves.totalEnemies)) {
        this.finishRound('won', 'All waves defeated! You win.');
      } else {
        this.finishRound('lost', 'Enemies escaped. You lose.');
      }
    }

    this.hudElapsed += deltaSeconds;
    if (this.hudElapsed >= 0.1) {
      this.hudElapsed = 0;
      this.publishHud();
    }
  }

  private spawnEnemy(id: string): void {
    const start = this.path.waypoints[0];
    const definition = getEnemyDefinition(id);
    const enemy = this.enemyPool.acquire((pooledEnemy) => {
      pooledEnemy.id = this.nextEnemyId;
      pooledEnemy.reset(start.x, start.y, definition);
    });
    this.nextEnemyId += 1;
    this.enemies.push(enemy);
  }

  private updateEnemies(deltaSeconds: number): void {
    for (let index = this.enemies.length - 1; index >= 0; index -= 1) {
      const enemy = this.enemies[index];
      if (
        this.combat.updateStatuses(enemy, deltaSeconds) ||
        enemy.health <= 0
      ) {
        this.removeDefeatedEnemy(enemy);
        continue;
      }
      if (enemy.advance(this.path, deltaSeconds)) {
        const enemyName = enemy.name;
        this.enemies.splice(index, 1);
        this.enemyPool.release(enemy);
        const defeated = this.economy.loseLife();
        this.message = defeated
          ? 'The road is overrun. You lose.'
          : `${enemyName} escaped.`;
        if (defeated) {
          this.finishRound('lost', 'The road is overrun. You lose.');
          return;
        }
      }
    }
  }

  private updateTowers(deltaSeconds: number): void {
    for (const tower of this.towers) {
      tower.update(deltaSeconds);
      if (tower.cooldown > 0) continue;
      const target = this.targeting.selectTarget(
        tower,
        this.enemies,
        tower.targetingMode,
      );
      if (!target) continue;
      tower.fire();
      const projectile = this.projectilePool.acquire((pooledProjectile) =>
        pooledProjectile.reset(tower.x, tower.y, target.id, tower.attack),
      );
      this.projectiles.push(projectile);
    }
  }

  private updateProjectiles(deltaSeconds: number): void {
    for (let index = this.projectiles.length - 1; index >= 0; index -= 1) {
      const projectile = this.projectiles[index];
      const target = this.enemies.find(
        (enemy) => enemy.id === projectile.targetId && enemy.active,
      );
      const didResolve = projectile.advance(target, deltaSeconds);
      if (!didResolve) continue;
      if (target?.active) {
        for (const killed of this.combat.resolveAttack(
          target,
          projectile.attack,
          this.enemies,
        )) {
          this.removeDefeatedEnemy(killed);
        }
      }
      this.projectiles.splice(index, 1);
      this.projectilePool.release(projectile);
    }
  }

  private removeDefeatedEnemy(enemy: Enemy): void {
    const index = this.enemies.indexOf(enemy);
    if (index < 0) return;
    const enemyName = enemy.name;
    const reward = enemy.reward;
    this.enemies.splice(index, 1);
    this.enemyPool.release(enemy);
    this.economy.rewardKill(reward);
    this.message = `${enemyName} defeated. +${reward} coins.`;
  }

  private handleMapClick(pointer: Phaser.Input.Pointer): void {
    if (this.status !== 'playing' || this.paused || pointer.y < HUD_HEIGHT)
      return;
    const column = Math.floor(pointer.x / TILE_SIZE);
    const row = Math.floor(pointer.y / TILE_SIZE);
    if (
      !PathSystem.isCellBuildable(
        column,
        row,
        GRID_COLUMNS,
        GRID_ROWS,
        this.pathCells,
      )
    ) {
      this.message = 'Towers must be placed on clear grass beside the road.';
      this.publishHud();
      return;
    }

    const x = (column + 0.5) * TILE_SIZE;
    const y = (row + 0.5) * TILE_SIZE;
    const existing = this.towers.find(
      (tower) => tower.x === x && tower.y === y,
    );
    if (existing) {
      this.selectedTower = existing;
      this.message = `${existing.name} selected.`;
      this.publishHud();
      return;
    }

    const definition = getTowerDefinition(this.selectedTowerId);
    const tower = new Tower(definition, x, y);
    if (!this.economy.spend(tower.cost)) {
      this.message = `Not enough coins for ${tower.name}.`;
      this.publishHud();
      return;
    }
    this.towers.push(tower);
    this.selectedTower = tower;
    this.drawTowers();
    this.message = `${tower.name} placed.`;
    this.publishHud();
  }

  private drawTerrain(): void {
    this.terrain.clear();
    for (let row = 0; row < GRID_ROWS; row += 1) {
      for (let column = 0; column < GRID_COLUMNS; column += 1) {
        const isRoad = this.pathCells.has(`${column},${row}`);
        const shade = (row + column) % 2 === 0 ? 0 : 1;
        const grass = shade === 0 ? 0x47794b : 0x4d8151;
        this.terrain.fillStyle(isRoad ? 0xb89a66 : grass, 1);
        this.terrain.fillRect(
          column * TILE_SIZE,
          row * TILE_SIZE,
          TILE_SIZE,
          TILE_SIZE,
        );
        this.terrain.lineStyle(1, isRoad ? 0xa78959 : 0x3d6d43, 0.7);
        this.terrain.strokeRect(
          column * TILE_SIZE,
          row * TILE_SIZE,
          TILE_SIZE,
          TILE_SIZE,
        );
      }
    }
    for (const waypoint of this.path.waypoints) {
      this.terrain.fillStyle(0x785f3b, 0.45);
      this.terrain.fillCircle(waypoint.x, waypoint.y, 8);
    }
  }

  private drawTowers(): void {
    this.towerGraphics.clear();
    for (const tower of this.towers) {
      const color = colorToNumber(tower.color);
      this.towerGraphics.fillStyle(0x26313c, 1);
      this.towerGraphics.fillCircle(tower.x, tower.y, 24);
      this.towerGraphics.fillStyle(color, 1);
      this.towerGraphics.fillCircle(tower.x, tower.y, 15);
      this.towerGraphics.fillStyle(0xf1e2af, 1);
      this.towerGraphics.fillRect(tower.x - 4, tower.y - 27, 8, 24);
      if (tower === this.selectedTower) {
        this.towerGraphics.lineStyle(2, 0xf4f6d2, 0.45);
        this.towerGraphics.strokeCircle(tower.x, tower.y, tower.range);
      }
    }
  }

  private renderEntities(): void {
    this.entityGraphics.clear();
    for (const enemy of this.enemies) {
      const radius = enemy.maxHealth >= 20 ? 24 : 17;
      this.entityGraphics.fillStyle(colorToNumber(enemy.color), 1);
      this.entityGraphics.fillCircle(enemy.x, enemy.y, radius);
      this.entityGraphics.fillStyle(0x2c2020, 1);
      this.entityGraphics.fillRect(enemy.x - 18, enemy.y - 29, 36, 5);
      this.entityGraphics.fillStyle(0x87cb69, 1);
      this.entityGraphics.fillRect(
        enemy.x - 18,
        enemy.y - 29,
        36 * (enemy.health / enemy.maxHealth),
        5,
      );
      if (enemy.statuses.some((status) => status.type === 'slow')) {
        this.entityGraphics.lineStyle(2, 0x79d8e8, 0.9);
        this.entityGraphics.strokeCircle(enemy.x, enemy.y, radius + 4);
      }
      if (enemy.statuses.some((status) => status.type === 'poison')) {
        this.entityGraphics.fillStyle(0x8ed478, 1);
        this.entityGraphics.fillCircle(enemy.x + radius, enemy.y - radius, 4);
      }
    }
    for (const projectile of this.projectiles) {
      this.entityGraphics.fillStyle(0xffefad, 1);
      this.entityGraphics.fillCircle(projectile.x, projectile.y, 5);
    }
  }

  private finishRound(
    status: Exclude<RoundStatus, 'playing'>,
    message: string,
  ): void {
    if (this.status !== 'playing') return;
    this.status = status;
    this.message = message;
    this.publishHud();
    if (status === 'won') {
      const completion = this.progression.completeLevel(
        this.config.id,
        this.economy.lives,
      );
      this.scene.launch(GAME_SCENE_KEYS.victory, {
        levelId: this.config.id,
        levelName: this.config.name,
        stars: completion.stars,
        rewardCoins: completion.rewardCoins,
        bankedRewardCoins: this.progression.bankedRewardCoins,
        nextLevelId:
          completion.newlyUnlockedLevelId ??
          this.progression.getNextUnlockedLevelId(this.config.id),
      });
    } else {
      this.scene.launch(GAME_SCENE_KEYS.defeat, {
        levelId: this.config.id,
        levelName: this.config.name,
      });
    }
  }

  private publishHud(): void {
    this.events.emit('hud:update', this.getHudState());
  }

  private gridToWorld(column: number, row: number): Point {
    return {
      x: (column + 0.5) * TILE_SIZE,
      y: (row + 0.5) * TILE_SIZE,
    };
  }
}
