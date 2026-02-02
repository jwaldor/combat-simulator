import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Create loading bar
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const loadingText = this.add.text(width / 2, height / 2 - 50, 'Loading...', {
      font: '20px monospace',
      color: '#ffffff',
    });
    loadingText.setOrigin(0.5, 0.5);

    const percentText = this.add.text(width / 2, height / 2, '0%', {
      font: '18px monospace',
      color: '#ffffff',
    });
    percentText.setOrigin(0.5, 0.5);

    this.load.on('progress', (value: number) => {
      percentText.setText(Math.round(value * 100) + '%');
      progressBar.clear();
      progressBar.fillStyle(0x00ff88, 1);
      progressBar.fillRect(width / 2 - 150, height / 2 - 15, 300 * value, 30);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
      percentText.destroy();
    });

    // Load any static assets here
    // For now, we'll generate sprites dynamically
    this.createPlaceholderAssets();
  }

  private createPlaceholderAssets(): void {
    // Create a simple particle texture
    const particleGraphics = this.make.graphics({ x: 0, y: 0 });
    particleGraphics.fillStyle(0xffffff, 1);
    particleGraphics.fillCircle(4, 4, 4);
    particleGraphics.generateTexture('particle', 8, 8);
    particleGraphics.destroy();

    // Create arena floor texture
    const floorGraphics = this.make.graphics({ x: 0, y: 0 });
    floorGraphics.fillStyle(0x333355, 1);
    floorGraphics.fillRect(0, 0, 64, 32);
    floorGraphics.lineStyle(2, 0x555577);
    floorGraphics.strokeRect(0, 0, 64, 32);
    floorGraphics.generateTexture('floor_tile', 64, 32);
    floorGraphics.destroy();

    // Create health bar textures
    const healthBarBg = this.make.graphics({ x: 0, y: 0 });
    healthBarBg.fillStyle(0x333333, 1);
    healthBarBg.fillRect(0, 0, 200, 20);
    healthBarBg.generateTexture('health_bar_bg', 200, 20);
    healthBarBg.destroy();

    const healthBarFill = this.make.graphics({ x: 0, y: 0 });
    healthBarFill.fillStyle(0x00ff00, 1);
    healthBarFill.fillRect(0, 0, 196, 16);
    healthBarFill.generateTexture('health_bar_fill', 196, 16);
    healthBarFill.destroy();

    // Create button texture
    const buttonGraphics = this.make.graphics({ x: 0, y: 0 });
    buttonGraphics.fillStyle(0x4444aa, 1);
    buttonGraphics.fillRoundedRect(0, 0, 200, 50, 10);
    buttonGraphics.lineStyle(3, 0x6666cc);
    buttonGraphics.strokeRoundedRect(0, 0, 200, 50, 10);
    buttonGraphics.generateTexture('button', 200, 50);
    buttonGraphics.destroy();

    // Create dialogue bubble
    const bubbleGraphics = this.make.graphics({ x: 0, y: 0 });
    bubbleGraphics.fillStyle(0xffffff, 0.9);
    bubbleGraphics.fillRoundedRect(0, 0, 200, 60, 10);
    bubbleGraphics.lineStyle(2, 0x000000);
    bubbleGraphics.strokeRoundedRect(0, 0, 200, 60, 10);
    // Add speech bubble tail
    bubbleGraphics.fillStyle(0xffffff, 0.9);
    bubbleGraphics.fillTriangle(100, 60, 110, 60, 105, 75);
    bubbleGraphics.generateTexture('dialogue_bubble', 210, 80);
    bubbleGraphics.destroy();
  }

  create(): void {
    this.scene.start('MenuScene');
  }
}
