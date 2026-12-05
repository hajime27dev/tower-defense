import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_SCENE_KEYS, GAME_WIDTH } from '@/core/Constants';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super(GAME_SCENE_KEYS.mainMenu);
  }

  create(): void {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 72, 'TOWER DEFENSE', {
        color: '#eef4ed',
        fontFamily: 'Arial, sans-serif',
        fontSize: '56px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const start = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 30, 'PLAY LEVEL 1', {
        backgroundColor: '#4d8d55',
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: '25px',
        padding: { x: 28, y: 16 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    start.on('pointerover', () =>
      start.setStyle({ backgroundColor: '#66a66c' }),
    );
    start.on('pointerout', () =>
      start.setStyle({ backgroundColor: '#4d8d55' }),
    );
    start.on('pointerdown', () => this.scene.start(GAME_SCENE_KEYS.game));

    this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 112,
        'Place archers beside the road. Keep the grunts from escaping!',
        {
          color: '#a8c0ad',
          fontFamily: 'Arial, sans-serif',
          fontSize: '18px',
        },
      )
      .setOrigin(0.5);
  }
}
