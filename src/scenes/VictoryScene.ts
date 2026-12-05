import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_SCENE_KEYS, GAME_WIDTH } from '@/core/Constants';
import { GameScene } from '@/scenes/GameScene';

type VictoryData = {
  levelId: string;
  levelName: string;
  stars: number;
  rewardCoins: number;
  bankedRewardCoins: number;
  nextLevelId: string | null;
};

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super(GAME_SCENE_KEYS.victory);
  }

  create(data: VictoryData): void {
    this.add.rectangle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      GAME_WIDTH,
      GAME_HEIGHT,
      0x101820,
      0.96,
    );
    this.add
      .text(GAME_WIDTH / 2, 115, 'LEVEL COMPLETE', {
        color: '#eef4ed',
        fontFamily: 'Arial, sans-serif',
        fontSize: '48px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 180, data.levelName, {
        color: '#b5c9b9',
        fontFamily: 'Arial, sans-serif',
        fontSize: '26px',
      })
      .setOrigin(0.5);
    this.add
      .text(
        GAME_WIDTH / 2,
        265,
        `${'★'.repeat(data.stars)}${'☆'.repeat(3 - data.stars)}`,
        {
          color: '#f1d66f',
          fontFamily: 'Arial, sans-serif',
          fontSize: '64px',
        },
      )
      .setOrigin(0.5);
    this.add
      .text(
        GAME_WIDTH / 2,
        345,
        `Reward earned: ${data.rewardCoins} coins  ·  Bank: ${data.bankedRewardCoins}`,
        {
          color: '#e4e9da',
          fontFamily: 'Arial, sans-serif',
          fontSize: '20px',
        },
      )
      .setOrigin(0.5);

    this.makeButton(GAME_WIDTH / 2 - 330, 460, 'LEVEL SELECT', () =>
      this.openLevelSelect(),
    );
    this.makeButton(GAME_WIDTH / 2 - 105, 460, 'PLAY AGAIN', () => {
      this.scene.stop(GAME_SCENE_KEYS.victory);
      const game = this.scene.get(GAME_SCENE_KEYS.game);
      if (game instanceof GameScene) game.restartRound();
    });
    if (data.nextLevelId) {
      this.makeButton(GAME_WIDTH / 2 + 125, 460, 'NEXT LEVEL', () => {
        this.scene.stop(GAME_SCENE_KEYS.game);
        this.scene.stop(GAME_SCENE_KEYS.ui);
        this.scene.start(GAME_SCENE_KEYS.game, { levelId: data.nextLevelId });
      });
    }
  }

  private openLevelSelect(): void {
    this.scene.stop(GAME_SCENE_KEYS.game);
    this.scene.stop(GAME_SCENE_KEYS.ui);
    this.scene.start(GAME_SCENE_KEYS.levelSelect);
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
        padding: { x: 17, y: 13 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    button.on('pointerdown', action);
  }
}
