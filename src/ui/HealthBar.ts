import Phaser from 'phaser';

export class HealthBar {
  private scene: Phaser.Scene;
  private x: number;
  private y: number;
  private width: number;
  private height: number;
  private background: Phaser.GameObjects.Graphics;
  private bar: Phaser.GameObjects.Graphics;
  private maxHealth: number;
  private currentHealth: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    maxHealth: number,
    width: number = 200,
    height: number = 25
  ) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.maxHealth = maxHealth;
    this.currentHealth = maxHealth;

    // Create background
    this.background = scene.add.graphics();
    this.background.fillStyle(0x333333, 1);
    this.background.fillRect(x, y, width, height);
    this.background.lineStyle(2, 0x666666);
    this.background.strokeRect(x, y, width, height);

    // Create health bar
    this.bar = scene.add.graphics();
    this.draw();
  }

  setHealth(health: number): void {
    this.currentHealth = Math.max(0, Math.min(health, this.maxHealth));
    this.draw();
  }

  private draw(): void {
    this.bar.clear();

    const healthPercent = this.currentHealth / this.maxHealth;

    // Color based on health
    let color = 0x00ff00;
    if (healthPercent < 0.3) {
      color = 0xff0000;
    } else if (healthPercent < 0.6) {
      color = 0xffff00;
    }

    this.bar.fillStyle(color, 1);
    this.bar.fillRect(
      this.x + 2,
      this.y + 2,
      (this.width - 4) * healthPercent,
      this.height - 4
    );
  }

  destroy(): void {
    this.background.destroy();
    this.bar.destroy();
  }
}
