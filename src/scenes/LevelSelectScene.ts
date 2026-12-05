import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_SCENE_KEYS, GAME_WIDTH } from '@/core/Constants';
import { levelLoader } from '@/services/LevelLoader';
import { LocalSaveRepo } from '@/services/LocalSaveRepo';
import { ProgressionSystem } from '@/systems/ProgressionSystem';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super(GAME_SCENE_KEYS.levelSelect);
  }

  create(): void {
    const progression = new ProgressionSystem(
      levelLoader.list(),
      new LocalSaveRepo(),
    );
    this.add
      .text(GAME_WIDTH / 2, 70, 'CHOOSE A LEVEL', {
        color: '#eef4ed',
        fontFamily: 'Arial, sans-serif',
        fontSize: '42px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add
      .text(
        GAME_WIDTH / 2,
        120,
        `REWARD BANK  ${progression.bankedRewardCoins} COINS`,
        {
          color: '#e6d98a',
          fontFamily: 'Arial, sans-serif',
          fontSize: '18px',
        },
      )
      .setOrigin(0.5);

    progression.getLevelCards().forEach((card, index) => {
      const stars = card.progress?.bestStars ?? 0;
      const starText = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      const title = `${String(index + 1).padStart(2, '0')}  ${card.level.name}`;
      const status = card.unlocked
        ? `${starText}   REWARD ${card.level.reward.coins}   ${card.progress?.attempts ?? 0} ATTEMPTS`
        : 'LOCKED';
      const color = card.unlocked ? '#f0f2df' : '#85918a';
      const background = card.unlocked ? '#31463a' : '#263238';
      const row = this.add
        .text(GAME_WIDTH / 2, 185 + index * 82, `${title}\n${status}`, {
          backgroundColor: background,
          color,
          fontFamily: 'Arial, sans-serif',
          fontSize: '19px',
          padding: { x: 28, y: 12 },
          align: 'center',
          fixedWidth: 680,
        })
        .setOrigin(0.5);
      if (card.unlocked) {
        row.setInteractive({ useHandCursor: true });
        row.on('pointerover', () =>
          row.setStyle({ backgroundColor: '#4d8d55' }),
        );
        row.on('pointerout', () =>
          row.setStyle({ backgroundColor: background }),
        );
        row.on('pointerdown', () =>
          this.scene.start(GAME_SCENE_KEYS.game, { levelId: card.level.id }),
        );
      }
    });

    const back = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 50, 'BACK TO MENU', {
        backgroundColor: '#31463a',
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: '17px',
        padding: { x: 18, y: 10 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    back.on('pointerdown', () => this.scene.start(GAME_SCENE_KEYS.mainMenu));
  }
}
