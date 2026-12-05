import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_SCENE_KEYS, GAME_WIDTH } from '@/core/Constants';
import { GameScene } from '@/scenes/GameScene';

type DefeatData = { levelId: string; levelName: string };

export class DefeatScene extends Phaser.Scene {
  constructor() {
    super(GAME_SCENE_KEYS.defeat);
  }

  create(data: DefeatData): void {
    this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x101820,
      0.96,
    );
    this.add
      .text(GAME_WIDTH / 2, 190, 'LEVEL FAILED', {
        color: '#f0c2ae',
        fontFamily: 'Arial, sans-serif',
        fontSize: '48px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 260, data.levelName, {
        color: '#b5c9b9',
        fontFamily: 'Arial, sans-serif',
        fontSize: '26px',
      })
      .setOrigin(0.5);
    this.makeButton(GAME_WIDTH / 2 - 150, 390, 'TRY AGAIN', () => {
      this.scene.stop(GAME_SCENE_KEYS.defeat);
      const game = this.scene.get(GAME_SCENE_KEYS.game);
      if (game instanceof GameScene) game.restartRound();
    });
    this.makeButton(GAME_WIDTH / 2 + 150, 390, 'LEVEL SELECT', () => {
      this.scene.stop(GAME_SCENE_KEYS.game);
      this.scene.stop(GAME_SCENE_KEYS.ui);
      this.scene.start(GAME_SCENE_KEYS.levelSelect);
    });
    void data.levelId;
  }

  private makeButton(
    x: number,
    y: number,
    label: string,
    action: () => void,
  ): void {
    const button = this.add
      .text(x, y, label, {
        backgroundColor: '#4d8d55',
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: '19px',
        padding: { x: 18, y: 13 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    button.on('pointerdown', action);
  }
}
