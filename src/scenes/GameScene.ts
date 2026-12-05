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
import { parseLevelConfig } from '@/core/config';
import { sampleLevel } from '@/data/sampleLevel';
import { EconomySystem } from '@/systems/EconomySystem';
import { PathSystem, type Point } from '@/systems/PathSystem';

export type RoundStatus = 'playing' | 'won' | 'lost';

export type HudState = {
  coins: number;
  lives: number;
  remainingEnemies: number;
  status: RoundStatus;
  message: string;
};

const FIXED_STEP = 1 / 60;
const ENEMY_HEALTH = 2;
const ENEMY_SPEED = 78;
const KILL_REWARD = 30;

export class GameScene extends Phaser.Scene {
  private config!: LevelConfig;
  private path!: PathSystem;
  private pathCells = new Set<string>();
  private economy!: EconomySystem;
  private readonly enemies: Enemy[] = [];
  private readonly towers: Tower[] = [];
  private readonly projectiles: Projectile[] = [];
  private readonly enemyPool = new ObjectPool(
    () => new Enemy(),
    (enemy) => {
      enemy.active = false;
      enemy.health = 0;
    },
    20,
  );
  private readonly projectilePool = new ObjectPool(
    () => new Projectile(),
    (projectile) => {
      projectile.active = false;
    },
    40,
  );
  private terrain!: Phaser.GameObjects.Graphics;
  private entityGraphics!: Phaser.GameObjects.Graphics;
  private towerGraphics!: Phaser.GameObjects.Graphics;
  private fixedAccumulator = 0;
  private hudElapsed = 0;
  private spawnTimer = 0;
  private spawnInterval = 1;
  private pendingSpawns = 0;
  private totalEnemies = 0;
  private nextEnemyId = 1;
  private status: RoundStatus = 'playing';
  private message = 'Tap an open tile to place an Archer (60 coins).';

  constructor() {
    super(GAME_SCENE_KEYS.game);
  }

  create(): void {
    this.config = parseLevelConfig(sampleLevel);
    this.economy = new EconomySystem(
      this.config.startingCoins,
      this.config.startingLives,
    );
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
    if (this.status !== 'playing') return;
    this.fixedAccumulator += Math.min(deltaMs, 250) / 1000;
    while (this.fixedAccumulator >= FIXED_STEP) {
      this.fixedUpdate(FIXED_STEP);
      this.fixedAccumulator -= FIXED_STEP;
    }
    this.renderEntities();
  }

  restartRound(): void {
    this.clearActiveEntities();
    this.towers.length = 0;
    this.economy = new EconomySystem(
      this.config.startingCoins,
      this.config.startingLives,
    );
    this.resetRoundCounters();
    this.towerGraphics.clear();
    this.message = 'Tap an open tile to place an Archer (60 coins).';
    this.publishHud();
  }

  returnToMenu(): void {
    this.scene.stop(GAME_SCENE_KEYS.ui);
    this.scene.start(GAME_SCENE_KEYS.mainMenu);
  }

  private resetRoundCounters(): void {
    const group = this.config.waves[0]?.groups[0];
    this.pendingSpawns = group?.count ?? 0;
    this.totalEnemies = this.pendingSpawns;
    this.spawnInterval = group?.interval ?? 1;
    this.spawnTimer = this.config.waves[0]?.delay ?? 0;
    this.fixedAccumulator = 0;
    this.hudElapsed = 0;
    this.status = 'playing';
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
    this.updateSpawning(deltaSeconds);
    this.updateEnemies(deltaSeconds);
    if (this.status !== 'playing') return;
    this.updateTowers(deltaSeconds);
    this.updateProjectiles(deltaSeconds);

    if (this.pendingSpawns === 0 && this.enemies.length === 0) {
      if (this.economy.hasDefeatedAll(this.totalEnemies)) {
        this.finishRound('won', 'Road defended! You win.');
      } else {
        this.finishRound('lost', 'Grunts escaped. You lose.');
      }
    }

    this.hudElapsed += deltaSeconds;
    if (this.hudElapsed >= 0.1) {
      this.hudElapsed = 0;
      this.publishHud();
    }
  }

  private updateSpawning(deltaSeconds: number): void {
    if (this.pendingSpawns === 0) return;
    this.spawnTimer -= deltaSeconds;
    if (this.spawnTimer > 0) return;
    this.spawnEnemy();
    this.pendingSpawns -= 1;
    this.spawnTimer = this.pendingSpawns > 0 ? this.spawnInterval : 0;
  }

  private spawnEnemy(): void {
    const start = this.path.waypoints[0];
    const enemy = this.enemyPool.acquire((pooledEnemy) => {
      pooledEnemy.id = this.nextEnemyId;
      pooledEnemy.reset(start.x, start.y, ENEMY_HEALTH, ENEMY_SPEED);
    });
    this.nextEnemyId += 1;
    this.enemies.push(enemy);
  }

  private updateEnemies(deltaSeconds: number): void {
    for (let index = this.enemies.length - 1; index >= 0; index -= 1) {
      const enemy = this.enemies[index];
      if (enemy.advance(this.path, deltaSeconds)) {
        this.enemies.splice(index, 1);
        this.enemyPool.release(enemy);
        const defeated = this.economy.loseLife();
        this.message = defeated
          ? 'The road is overrun. You lose.'
          : 'A grunt escaped. Protect the road!';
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
      const target = tower.findTarget(this.enemies);
      if (!target) continue;
      tower.fire();
      const projectile = this.projectilePool.acquire((pooledProjectile) =>
        pooledProjectile.reset(tower.x, tower.y, target.id, tower.damage),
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
      if (target && !target.active) this.removeDefeatedEnemy(target);
      this.projectiles.splice(index, 1);
      this.projectilePool.release(projectile);
    }
  }

  private removeDefeatedEnemy(enemy: Enemy): void {
    const index = this.enemies.indexOf(enemy);
    if (index < 0) return;
    this.enemies.splice(index, 1);
    this.enemyPool.release(enemy);
    this.economy.rewardKill(KILL_REWARD);
    this.message = `Grunt defeated! +${KILL_REWARD} coins.`;
  }

  private handleMapClick(pointer: Phaser.Input.Pointer): void {
    if (this.status !== 'playing' || pointer.y < HUD_HEIGHT) return;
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
    if (this.towers.some((tower) => tower.x === x && tower.y === y)) {
      this.message = 'That tile already has an Archer.';
      this.publishHud();
      return;
    }

    const tower = new Tower(x, y);
    if (!this.economy.spend(tower.cost)) {
      this.message = 'Not enough coins for an Archer.';
      this.publishHud();
      return;
    }
    this.towers.push(tower);
    this.drawTower(tower);
    this.message = 'Archer placed. It fires automatically at nearby grunts.';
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

  private drawTower(tower: Tower): void {
    this.towerGraphics.fillStyle(0x26313c, 1);
    this.towerGraphics.fillCircle(tower.x, tower.y, 24);
    this.towerGraphics.fillStyle(0xdce88b, 1);
    this.towerGraphics.fillCircle(tower.x, tower.y, 15);
    this.towerGraphics.fillStyle(0xf1e2af, 1);
    this.towerGraphics.fillRect(tower.x - 4, tower.y - 27, 8, 24);
  }

  private renderEntities(): void {
    this.entityGraphics.clear();
    for (const enemy of this.enemies) {
      this.entityGraphics.fillStyle(0xa7473d, 1);
      this.entityGraphics.fillCircle(enemy.x, enemy.y, 20);
      this.entityGraphics.fillStyle(0x2c2020, 1);
      this.entityGraphics.fillRect(enemy.x - 18, enemy.y - 29, 36, 5);
      this.entityGraphics.fillStyle(0x87cb69, 1);
      this.entityGraphics.fillRect(
        enemy.x - 18,
        enemy.y - 29,
        36 * (enemy.health / enemy.maxHealth),
        5,
      );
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
    this.status = status;
    this.message = message;
    this.publishHud();
  }

  private publishHud(): void {
    const state: HudState = {
      coins: this.economy.coins,
      lives: this.economy.lives,
      remainingEnemies: this.pendingSpawns + this.enemies.length,
      status: this.status,
      message: this.message,
    };
    this.events.emit('hud:update', state);
  }

  private gridToWorld(column: number, row: number): Point {
    return {
      x: (column + 0.5) * TILE_SIZE,
      y: (row + 0.5) * TILE_SIZE,
    };
  }
}
