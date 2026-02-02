import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.config';
import type { Character } from '../models';

interface CombatStats {
  player1Health: number;
  player2Health: number;
  timeRemaining: number;
}

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ResultsScene' });
  }

  create(): void {
    const winner = this.registry.get('winner') as Character | null;
    const characters = this.registry.get('characters') as Character[];
    const stats = this.registry.get('combatStats') as CombatStats;

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x16213e, 0x16213e, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Victory effects
    this.createVictoryEffects(winner);

    // Title
    const titleText = winner ? `${winner.name.toUpperCase()} WINS!` : 'DRAW!';
    const title = this.add.text(GAME_WIDTH / 2, 100, titleText, {
      font: 'bold 56px monospace',
      color: '#ff6600',
      stroke: '#000000',
      strokeThickness: 4,
    });
    title.setOrigin(0.5);

    // Pulse animation on title
    this.tweens.add({
      targets: title,
      scaleX: 1.1,
      scaleY: 1.1,
      duration: 500,
      yoyo: true,
      repeat: -1,
    });

    // Character results
    characters.forEach((character, index) => {
      const x = index === 0 ? GAME_WIDTH / 4 : (GAME_WIDTH / 4) * 3;
      const isWinner = Boolean(winner && winner.id === character.id);

      this.createCharacterResult(x, 300, character, isWinner, index === 0 ? stats.player1Health : stats.player2Health);
    });

    // VS text
    this.add.text(GAME_WIDTH / 2, 300, 'VS', {
      font: 'bold 32px monospace',
      color: '#ffffff',
    }).setOrigin(0.5);

    // Combat stats
    this.add.text(GAME_WIDTH / 2, 480, `Time Remaining: ${stats.timeRemaining}s`, {
      font: '20px monospace',
      color: '#aaaaaa',
    }).setOrigin(0.5);

    // Buttons
    this.createButton(GAME_WIDTH / 2 - 150, 560, 'REMATCH', () => this.rematch());
    this.createButton(GAME_WIDTH / 2 + 150, 560, 'NEW FIGHTERS', () => this.newFighters());
    this.createButton(GAME_WIDTH / 2, 630, 'MAIN MENU', () => this.mainMenu());
  }

  private createVictoryEffects(winner: Character | null): void {
    if (!winner) return;

    // Confetti particles
    for (let i = 0; i < 50; i++) {
      const x = Phaser.Math.Between(0, GAME_WIDTH);
      const y = -20;
      const color = Phaser.Math.Between(0, 1) ? 0xff6600 : 0xffff00;
      const size = Phaser.Math.Between(4, 8);

      const particle = this.add.rectangle(x, y, size, size, color);

      this.tweens.add({
        targets: particle,
        y: GAME_HEIGHT + 20,
        x: x + Phaser.Math.Between(-100, 100),
        rotation: Phaser.Math.Between(0, 10),
        duration: Phaser.Math.Between(2000, 4000),
        delay: Phaser.Math.Between(0, 1000),
        repeat: -1,
        onRepeat: () => {
          particle.x = Phaser.Math.Between(0, GAME_WIDTH);
          particle.y = -20;
        },
      });
    }
  }

  private createCharacterResult(x: number, y: number, character: Character, isWinner: boolean, remainingHealth: number): void {
    const container = this.add.container(x, y);

    // Character name
    const nameColor = isWinner ? '#00ff00' : '#ff4444';
    const name = this.add.text(0, -80, character.name, {
      font: 'bold 24px monospace',
      color: nameColor,
    });
    name.setOrigin(0.5);

    // Winner crown or loser X
    if (isWinner) {
      const crown = this.add.text(0, -110, '👑', {
        font: '32px sans-serif',
      });
      crown.setOrigin(0.5);
      container.add(crown);
    }

    // Character sprite preview
    const spriteData = character.sprite;
    if (this.textures.exists(spriteData.key)) {
      const sprite = this.add.sprite(0, 0, spriteData.key, 0);
      sprite.setScale(3);

      // Sad animation for loser
      if (!isWinner) {
        sprite.setTint(0x888888);
      } else {
        // Victory bounce for winner
        this.tweens.add({
          targets: sprite,
          y: -10,
          duration: 300,
          yoyo: true,
          repeat: -1,
        });
      }

      container.add(sprite);
    }

    // Health remaining
    const healthPercent = Math.max(0, Math.round((remainingHealth / character.maxHealth) * 100));
    const healthText = this.add.text(0, 70, `HP: ${healthPercent}%`, {
      font: '18px monospace',
      color: healthPercent > 50 ? '#00ff00' : healthPercent > 20 ? '#ffff00' : '#ff0000',
    });
    healthText.setOrigin(0.5);

    // Stats
    const statsText = this.add.text(0, 95, `ATK:${character.stats.attack} DEF:${character.stats.defense} SPD:${character.stats.speed}`, {
      font: '12px monospace',
      color: '#888888',
    });
    statsText.setOrigin(0.5);

    // AI indicator
    if (character.isAIControlled) {
      const aiText = this.add.text(0, 115, '(AI)', {
        font: '14px monospace',
        color: '#ff8800',
      });
      aiText.setOrigin(0.5);
      container.add(aiText);
    }

    container.add([name, healthText, statsText]);
  }

  private createButton(x: number, y: number, label: string, callback: () => void): void {
    const container = this.add.container(x, y);

    const bg = this.add.graphics();
    bg.fillStyle(0x3333aa, 1);
    bg.fillRoundedRect(-100, -25, 200, 50, 10);
    bg.lineStyle(2, 0x5555cc);
    bg.strokeRoundedRect(-100, -25, 200, 50, 10);

    const text = this.add.text(0, 0, label, {
      font: 'bold 18px monospace',
      color: '#ffffff',
    });
    text.setOrigin(0.5);

    container.add([bg, text]);

    const hitArea = new Phaser.Geom.Rectangle(-100, -25, 200, 50);
    container.setInteractive(hitArea, Phaser.Geom.Rectangle.Contains);

    container.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0x5555cc, 1);
      bg.fillRoundedRect(-100, -25, 200, 50, 10);
      bg.lineStyle(2, 0x7777ee);
      bg.strokeRoundedRect(-100, -25, 200, 50, 10);
      this.game.canvas.style.cursor = 'pointer';
    });

    container.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(0x3333aa, 1);
      bg.fillRoundedRect(-100, -25, 200, 50, 10);
      bg.lineStyle(2, 0x5555cc);
      bg.strokeRoundedRect(-100, -25, 200, 50, 10);
      this.game.canvas.style.cursor = 'default';
    });

    container.on('pointerdown', callback);
  }

  private rematch(): void {
    // Reset character health and state
    const characters = this.registry.get('characters') as Character[];
    characters.forEach((char, index) => {
      char.currentHealth = char.maxHealth;
      char.state = 'idle';
      char.position = { x: index === 0 ? 200 : GAME_WIDTH - 200, y: GAME_HEIGHT - 150 };
      char.abilities.forEach(a => a.currentCooldown = 0);
    });
    this.registry.set('characters', characters);
    this.scene.start('CombatScene');
  }

  private newFighters(): void {
    this.scene.start('CharacterCreationScene');
  }

  private mainMenu(): void {
    this.scene.start('MenuScene');
  }
}
