import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.config';
import type { GameMode } from '../models';

export class MenuScene extends Phaser.Scene {
  private titleText!: Phaser.GameObjects.Text;
  private buttons: Phaser.GameObjects.Container[] = [];

  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    const envApiKey = import.meta.env.VITE_OPENROUTER_API_KEY as string | undefined;
    if (!this.registry.get('apiKey') && envApiKey) {
      this.registry.set('apiKey', envApiKey);
    }

    (window as any).__combatSim = {
      ...(window as any).__combatSim,
      game: this.game,
      menuScene: this,
      startGame: (mode: GameMode) => (this as any).startGame(mode),
    };

    // Background gradient effect
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x16213e, 0x16213e, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Animated background particles
    this.createBackgroundParticles();

    // Title
    this.titleText = this.add.text(GAME_WIDTH / 2, 120, 'TOTAL COMBAT\nSIMULATOR', {
      font: 'bold 64px monospace',
      color: '#ffffff',
      align: 'center',
      stroke: '#ff6600',
      strokeThickness: 4,
    });
    this.titleText.setOrigin(0.5);

    // Subtitle
    this.add.text(GAME_WIDTH / 2, 220, 'AI-Powered Fighting Game', {
      font: '24px monospace',
      color: '#aaaaaa',
    }).setOrigin(0.5);

    // Mode buttons
    const modes: { label: string; mode: GameMode }[] = [
      { label: 'SPECTATOR MODE\n(AI vs AI)', mode: { type: 'spectator', player1AI: true, player2AI: true } },
      { label: 'PLAYER vs AI', mode: { type: 'pve', player1AI: false, player2AI: true } },
      { label: 'PLAYER vs PLAYER', mode: { type: 'pvp', player1AI: false, player2AI: false } },
    ];

    modes.forEach((modeData, index) => {
      const button = this.createButton(
        GAME_WIDTH / 2,
        350 + index * 80,
        modeData.label,
        () => this.startGame(modeData.mode)
      );
      this.buttons.push(button);
    });

    // API Key input reminder
    const apiKeyStatus = this.registry.get('apiKey') ? 'API Key: Set' : 'API Key: Not Set';
    const apiKeyColor = this.registry.get('apiKey') ? '#00ff00' : '#ff6600';

    const apiKeyText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 100, apiKeyStatus, {
      font: '16px monospace',
      color: apiKeyColor,
    }).setOrigin(0.5);

    // Settings button for API key
    const settingsButton = this.createButton(
      GAME_WIDTH / 2,
      GAME_HEIGHT - 50,
      'SET API KEY',
      () => this.showApiKeyPrompt()
    );

    // Instructions
    this.add.text(20, GAME_HEIGHT - 30, 'Press ESC for menu', {
      font: '14px monospace',
      color: '#666666',
    });
  }

  private createBackgroundParticles(): void {
    // Create floating particles for visual effect
    for (let i = 0; i < 30; i++) {
      const x = Phaser.Math.Between(0, GAME_WIDTH);
      const y = Phaser.Math.Between(0, GAME_HEIGHT);
      const size = Phaser.Math.Between(2, 6);
      const alpha = Phaser.Math.FloatBetween(0.1, 0.3);

      const particle = this.add.circle(x, y, size, 0x4444ff, alpha);

      this.tweens.add({
        targets: particle,
        y: y - 100,
        alpha: 0,
        duration: Phaser.Math.Between(3000, 6000),
        repeat: -1,
        yoyo: false,
        onRepeat: () => {
          particle.x = Phaser.Math.Between(0, GAME_WIDTH);
          particle.y = GAME_HEIGHT + 50;
          particle.alpha = alpha;
        },
      });
    }
  }

  private createButton(x: number, y: number, label: string, callback: () => void): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    // Button background
    const bg = this.add.graphics();
    bg.fillStyle(0x3333aa, 1);
    bg.fillRoundedRect(-150, -30, 300, 60, 10);
    bg.lineStyle(3, 0x5555cc);
    bg.strokeRoundedRect(-150, -30, 300, 60, 10);

    // Button text
    const text = this.add.text(0, 0, label, {
      font: '18px monospace',
      color: '#ffffff',
      align: 'center',
    });
    text.setOrigin(0.5);

    container.add([bg, text]);

    // Make interactive
    const hitArea = new Phaser.Geom.Rectangle(-150, -30, 300, 60);
    container.setInteractive(hitArea, Phaser.Geom.Rectangle.Contains);

    container.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0x5555cc, 1);
      bg.fillRoundedRect(-150, -30, 300, 60, 10);
      bg.lineStyle(3, 0x7777ee);
      bg.strokeRoundedRect(-150, -30, 300, 60, 10);
      this.game.canvas.style.cursor = 'pointer';
    });

    container.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(0x3333aa, 1);
      bg.fillRoundedRect(-150, -30, 300, 60, 10);
      bg.lineStyle(3, 0x5555cc);
      bg.strokeRoundedRect(-150, -30, 300, 60, 10);
      this.game.canvas.style.cursor = 'default';
    });

    container.on('pointerdown', callback);

    return container;
  }

  private showApiKeyPrompt(): void {
    const currentKey = this.registry.get('apiKey') || '';
    const apiKey = prompt('Enter your OpenRouter API Key:', currentKey);

    if (apiKey !== null) {
      this.registry.set('apiKey', apiKey);
      // Refresh scene to update status
      this.scene.restart();
    }
  }

  private startGame(mode: GameMode): void {
    // Check if API key is set (unless using fallback mode)
    if (!this.registry.get('apiKey')) {
      const proceed = confirm(
        'No API key set. The game will use procedural sprites and heuristic AI.\n\n' +
        'For the full LLM-powered experience, set your OpenRouter API key.\n\n' +
        'Continue anyway?'
      );
      if (!proceed) return;
    }

    this.registry.set('gameMode', mode);
    this.scene.start('CharacterCreationScene');
  }
}
