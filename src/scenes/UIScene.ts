import Phaser from 'phaser';
import { GAME_SCENE_KEYS, GAME_WIDTH, HUD_HEIGHT } from '@/core/Constants';
import { TOWERS } from '@/data/definitions';
import type { HudState } from '@/scenes/GameScene';
import { GameScene } from '@/scenes/GameScene';
import { UpgradePanel } from '@/ui/UpgradePanel';

export class UIScene extends Phaser.Scene {
  private gameScene!: GameScene;
  private resourceText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  private messageText!: Phaser.GameObjects.Text;
  private resultText!: Phaser.GameObjects.Text;
  private pauseText!: Phaser.GameObjects.Text;
  private towerButtons = new Map<string, Phaser.GameObjects.Text>();
  private speedButtons = new Map<number, Phaser.GameObjects.Text>();
  private upgradePanel!: UpgradePanel;

  constructor() {
    super(GAME_SCENE_KEYS.ui);
  }

  create(): void {
    const scene = this.scene.get(GAME_SCENE_KEYS.game);
    if (!(scene instanceof GameScene)) return;
    this.gameScene = scene;

    this.add.rectangle(
      GAME_WIDTH / 2,
      HUD_HEIGHT / 2,
      GAME_WIDTH,
      HUD_HEIGHT,
      0x17252b,
      0.97,
    );
    this.resourceText = this.add.text(14, 12, '', {
      color: '#f2f4df',
      fontFamily: 'Arial, sans-serif',
      fontSize: '16px',
      fontStyle: 'bold',
    });
    this.waveText = this.add.text(14, 42, '', {
      color: '#dce7cf',
      fontFamily: 'Arial, sans-serif',
      fontSize: '15px',
    });
    this.messageText = this.add.text(15, 82, '', {
      color: '#b5c9b9',
      fontFamily: 'Arial, sans-serif',
      fontSize: '15px',
    });

    const towerDefinitions = Object.values(TOWERS);
    const towerSlotWidth = 500 / Math.max(1, towerDefinitions.length);
    towerDefinitions.forEach((tower, index) => {
      const button = this.makeButton(
        290 + index * towerSlotWidth,
        21,
        `${tower.name} $${tower.cost}`,
        () => this.gameScene.selectTowerType(tower.id),
      );
      button.setFontSize('14px');
      this.towerButtons.set(tower.id, button);
    });

    this.pauseText = this.makeButton(806, 21, 'PAUSE', () =>
      this.gameScene.togglePause(),
    );
    for (const [index, speed] of ([1, 2, 3] as const).entries()) {
      const button = this.makeButton(894 + index * 47, 21, `${speed}x`, () =>
        this.gameScene.setSpeed(speed),
      );
      this.speedButtons.set(speed, button);
    }
    this.upgradePanel = new UpgradePanel(
      this,
      1025,
      5,
      () => this.gameScene.upgradeSelectedTower(),
      () => this.gameScene.cycleTargetingMode(),
    );

    this.resultText = this.add
      .text(GAME_WIDTH / 2, 300, '', {
        backgroundColor: '#17252bee',
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: '42px',
        padding: { x: 34, y: 24 },
      })
      .setOrigin(0.5)
      .setVisible(false);
    const restart = this.makeButton(
      GAME_WIDTH / 2 - 150,
      390,
      'PLAY AGAIN',
      () => this.gameScene.restartRound(),
    );
    const menu = this.makeButton(GAME_WIDTH / 2 + 150, 390, 'MAIN MENU', () =>
      this.gameScene.returnToMenu(),
    );
    restart.setVisible(false);
    menu.setVisible(false);
    this.resultButtons = [restart, menu];

    this.gameScene.events.on('hud:update', this.updateHud, this);
    this.updateHud(this.gameScene.getHudState());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.gameScene?.events.off('hud:update', this.updateHud, this);
    });
  }

  private resultButtons: Phaser.GameObjects.Text[] = [];

  private makeButton(
    x: number,
    y: number,
    label: string,
    action: () => void,
  ): Phaser.GameObjects.Text {
    const button = this.add
      .text(x, y, label, {
        backgroundColor: '#31463a',
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: '16px',
        padding: { x: 9, y: 10 },
      })
      .setInteractive({ useHandCursor: true });
    button.on('pointerover', () =>
      button.setStyle({ backgroundColor: '#4d8d55' }),
    );
    button.on('pointerout', () =>
      button.setStyle({ backgroundColor: '#31463a' }),
    );
    button.on('pointerdown', action);
    return button;
  }

  private updateHud(state: HudState): void {
    this.resourceText.setText(
      `COINS ${state.coins}   LIVES ${state.lives}   GRUNTS ${state.remainingEnemies}`,
    );
    this.waveText.setText(`WAVE ${state.waveNumber || 1} / ${state.waveCount}`);
    this.messageText.setText(state.message);
    this.pauseText.setText(state.paused ? 'RESUME' : 'PAUSE');
    for (const [speed, button] of this.speedButtons) {
      button.setStyle({
        backgroundColor: speed === state.speed ? '#4d8d55' : '#31463a',
      });
    }
    for (const [id, button] of this.towerButtons) {
      button.setStyle({
        backgroundColor: id === state.selectedTowerId ? '#4d8d55' : '#31463a',
      });
    }
    this.upgradePanel.update(state);
    const ended = state.status !== 'playing';
    this.resultText
      .setText(state.status === 'won' ? 'ALL WAVES COMPLETE' : 'LEVEL FAILED')
      .setVisible(ended);
    this.resultButtons.forEach((button) => button.setVisible(ended));
    if (state.paused && !ended) {
      this.resultText.setText('PAUSED').setVisible(true);
    } else if (!ended) {
      this.resultText.setVisible(false);
    }
  }
}
