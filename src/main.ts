import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '@/core/Constants';
import { BootScene } from '@/scenes/BootScene';
import { GameScene } from '@/scenes/GameScene';
import { LevelSelectScene } from '@/scenes/LevelSelectScene';
import { MainMenuScene } from '@/scenes/MainMenuScene';
import { PreloadScene } from '@/scenes/PreloadScene';
import { UIScene } from '@/scenes/UIScene';
import { VictoryScene } from '@/scenes/VictoryScene';
import { DefeatScene } from '@/scenes/DefeatScene';
import './style.css';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  backgroundColor: '#101820',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  scene: [
    BootScene,
    PreloadScene,
    MainMenuScene,
    LevelSelectScene,
    GameScene,
    UIScene,
    VictoryScene,
    DefeatScene,
  ],
});

if (import.meta.hot) {
  import.meta.hot.dispose(() => game.destroy(true));
}
