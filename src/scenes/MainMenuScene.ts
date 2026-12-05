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

    this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 12,
        'Phase 1 · Project initialized',
        {
          color: '#a8c0ad',
          fontFamily: 'Arial, sans-serif',
          fontSize: '24px',
        },
      )
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 94,
        'Gameplay begins in Phase 2',
        {
          color: '#718878',
          fontFamily: 'Arial, sans-serif',
          fontSize: '18px',
        },
      )
      .setOrigin(0.5);
  }
}
