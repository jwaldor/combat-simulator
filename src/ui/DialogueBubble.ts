import Phaser from 'phaser';

export class DialogueBubble {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private background: Phaser.GameObjects.Graphics;
  private text: Phaser.GameObjects.Text;
  private hideTimer?: Phaser.Time.TimerEvent;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;

    this.container = scene.add.container(x, y);
    this.container.setDepth(100);

    // Background
    this.background = scene.add.graphics();
    this.drawBackground(150);

    // Text
    this.text = scene.add.text(0, 0, '', {
      font: '12px monospace',
      color: '#000000',
      wordWrap: { width: 140 },
      align: 'center',
    });
    this.text.setOrigin(0.5);

    this.container.add([this.background, this.text]);
    this.container.setVisible(false);
  }

  private drawBackground(width: number): void {
    this.background.clear();
    this.background.fillStyle(0xffffff, 0.95);
    this.background.fillRoundedRect(-width / 2, -30, width, 50, 10);
    this.background.lineStyle(2, 0x333333);
    this.background.strokeRoundedRect(-width / 2, -30, width, 50, 10);

    // Speech bubble tail
    this.background.fillStyle(0xffffff, 0.95);
    this.background.fillTriangle(-5, 20, 5, 20, 0, 35);
  }

  show(message: string, duration: number = 3000): void {
    // Cancel existing timer
    if (this.hideTimer) {
      this.hideTimer.destroy();
    }

    // Update text
    this.text.setText(message);

    // Resize background based on text
    const textWidth = Math.min(this.text.width + 20, 200);
    this.drawBackground(Math.max(textWidth, 80));

    // Show bubble
    this.container.setVisible(true);
    this.container.setAlpha(0);

    // Fade in
    this.scene.tweens.add({
      targets: this.container,
      alpha: 1,
      duration: 200,
    });

    // Hide after duration
    this.hideTimer = this.scene.time.delayedCall(duration, () => {
      this.hide();
    });
  }

  hide(): void {
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0,
      duration: 200,
      onComplete: () => {
        this.container.setVisible(false);
      },
    });
  }

  setPosition(x: number, y: number): void {
    this.container.setPosition(x, y);
  }

  destroy(): void {
    if (this.hideTimer) {
      this.hideTimer.destroy();
    }
    this.container.destroy();
  }
}
