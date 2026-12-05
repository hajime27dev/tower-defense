import Phaser from 'phaser';
import { GAME_SCENE_KEYS } from '@/core/Constants';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(GAME_SCENE_KEYS.boot);
  }

  create(): void {
    this.scene.start(GAME_SCENE_KEYS.preload);
  }
}
