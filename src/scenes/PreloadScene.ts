import Phaser from 'phaser';
import { GAME_SCENE_KEYS } from '@/core/Constants';
import { parseLevelConfig } from '@/core/config';
import { sampleLevel } from '@/data/sampleLevel';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(GAME_SCENE_KEYS.preload);
  }

  create(): void {
    parseLevelConfig(sampleLevel);
    this.scene.start(GAME_SCENE_KEYS.mainMenu);
  }
}
