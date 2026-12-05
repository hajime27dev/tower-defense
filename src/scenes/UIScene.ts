import Phaser from 'phaser';
import { GAME_SCENE_KEYS, GAME_WIDTH, HUD_HEIGHT } from '@/core/Constants';
import type { HudState } from '@/scenes/GameScene';
import { GameScene } from '@/scenes/GameScene';

export class UIScene extends Phaser.Scene {
  private gameScene!: GameScene;
  private resourceText!: Phaser.GameObjects.Text;
  private messageText!: Phaser.GameObjects.Text;
  private resultText!: Phaser.GameObjects.Text;
  private restartText!: Phaser.GameObjects.Text;
  private menuText!: Phaser.GameObjects.Text;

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
      0.96,
    );
    this.resourceText = this.add.text(24, 16, '', {
      color: '#f2f4df',
      fontFamily: 'Arial, sans-serif',
      fontSize: '25px',
      fontStyle: 'bold',
    });
    this.messageText = this.add.text(385, 29, '', {
      color: '#dce7cf',
      fontFamily: 'Arial, sans-serif',
      fontSize: '18px',
    });
    this.resultText = this.add
      .text(GAME_WIDTH / 2, 304, '', {
        backgroundColor: '#17252bee',
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: '42px',
        padding: { x: 34, y: 24 },
      })
      .setOrigin(0.5)
      .setVisible(false);
    this.restartText = this.makeButton(450, 390, 'PLAY AGAIN', () =>
      this.gameScene.restartRound(),
    );
    this.menuText = this.makeButton(830, 390, 'MAIN MENU', () =>
      this.gameScene.returnToMenu(),
    );
    this.restartText.setVisible(false);
    this.menuText.setVisible(false);

    this.gameScene.events.on('hud:update', this.updateHud, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.gameScene?.events.off('hud:update', this.updateHud, this);
    });
  }

  private makeButton(
    x: number,
    y: number,
    label: string,
    action: () => void,
  ): Phaser.GameObjects.Text {
    const button = this.add
      .text(x, y, label, {
        backgroundColor: '#4d8d55',
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: '22px',
        padding: { x: 24, y: 16 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    button.on('pointerover', () =>
      button.setStyle({ backgroundColor: '#66a66c' }),
    );
    button.on('pointerout', () =>
      button.setStyle({ backgroundColor: '#4d8d55' }),
    );
    button.on('pointerdown', action);
    return button;
  }

  private updateHud(state: HudState): void {
    this.resourceText.setText(
      `COINS  ${state.coins}     LIVES  ${state.lives}     GRUNTS  ${state.remainingEnemies}`,
    );
    this.messageText.setText(state.message);
    const ended = state.status !== 'playing';
    this.resultText
      .setText(state.status === 'won' ? 'LEVEL COMPLETE' : 'LEVEL FAILED')
      .setVisible(ended);
    this.restartText.setVisible(ended);
    this.menuText.setVisible(ended);
  }
}
