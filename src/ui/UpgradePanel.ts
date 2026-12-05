import Phaser from 'phaser';
import type { HudState } from '@/scenes/GameScene';

export class UpgradePanel {
  readonly container: Phaser.GameObjects.Container;
  private readonly summary: Phaser.GameObjects.Text;
  private readonly upgradeButton: Phaser.GameObjects.Text;
  private readonly targetingButton: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    onUpgrade: () => void,
    onCycleTargeting: () => void,
  ) {
    this.container = scene.add.container(x, y);
    const background = scene.add
      .rectangle(0, 0, 242, 104, 0x24343a, 0.96)
      .setOrigin(0);
    this.summary = scene.add.text(10, 7, 'Select a tower', {
      color: '#eef4ed',
      fontFamily: 'Arial, sans-serif',
      fontSize: '14px',
      wordWrap: { width: 220 },
    });
    this.upgradeButton = this.makeButton(scene, 10, 48, 'UPGRADE', onUpgrade);
    this.targetingButton = this.makeButton(
      scene,
      122,
      48,
      'TARGET',
      onCycleTargeting,
    );
    this.container.add([
      background,
      this.summary,
      this.upgradeButton,
      this.targetingButton,
    ]);
  }

  update(state: HudState): void {
    if (!state.selectedTowerName) {
      this.summary.setText('Select a tower\nto upgrade or retarget');
      this.upgradeButton.setText('UPGRADE');
      this.upgradeButton.disableInteractive();
      this.targetingButton.disableInteractive();
      return;
    }
    this.summary.setText(
      `${state.selectedTowerName} · Lv ${state.selectedTowerLevel + 1}`,
    );
    this.upgradeButton.setText(
      state.upgradeCost === null
        ? 'MAX LEVEL'
        : `UPGRADE $${state.upgradeCost}`,
    );
    if (state.upgradeCost === null) this.upgradeButton.disableInteractive();
    else this.upgradeButton.setInteractive({ useHandCursor: true });
    this.targetingButton
      .setText(`TARGET: ${(state.targetingMode ?? 'first').toUpperCase()}`)
      .setInteractive({ useHandCursor: true });
  }

  private makeButton(
    scene: Phaser.Scene,
    x: number,
    y: number,
    label: string,
    action: () => void,
  ): Phaser.GameObjects.Text {
    const button = scene.add
      .text(x, y, label, {
        backgroundColor: '#4d8d55',
        color: '#ffffff',
        fontFamily: 'Arial, sans-serif',
        fontSize: '13px',
        padding: { x: 7, y: 7 },
      })
      .setInteractive({ useHandCursor: true });
    button.on('pointerdown', action);
    return button;
  }
}
