import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config/game.config';
import type { GameMode, Character, CharacterData, SpriteData } from '../models';
import { CharacterGenerationService } from '../services/CharacterGenerationService';
import { ImageGenerationService } from '../services/ImageGenerationService';
import { initOpenRouterService } from '../services/OpenRouterService';

interface CharacterSlot {
  container: Phaser.GameObjects.Container;
  nameInput: HTMLInputElement;
  statusText: Phaser.GameObjects.Text;
  previewSprite: Phaser.GameObjects.Sprite | null;
  characterData: CharacterData | null;
  spriteData: SpriteData | null;
  isReady: boolean;
  isAI: boolean;
}

export class CharacterCreationScene extends Phaser.Scene {
  private slots: CharacterSlot[] = [];
  private startButton!: Phaser.GameObjects.Container;
  private characterService!: CharacterGenerationService;
  private imageService!: ImageGenerationService;
  private gameMode!: GameMode;

  constructor() {
    super({ key: 'CharacterCreationScene' });
  }

  create(): void {
    this.gameMode = this.registry.get('gameMode') as GameMode;

    (window as any).__combatSim = {
      ...(window as any).__combatSim,
      characterCreationScene: this,
      generateCharacter: (slotIndex: number) => (this as any).generateCharacter(slotIndex),
    };

    // Initialize services if API key is available
    const apiKey = this.registry.get('apiKey');
    if (apiKey) {
      initOpenRouterService(apiKey);
      this.characterService = new CharacterGenerationService();
      this.imageService = new ImageGenerationService();
    }

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x16213e, 0x16213e, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Title
    this.add.text(GAME_WIDTH / 2, 50, 'CREATE YOUR FIGHTERS', {
      font: 'bold 36px monospace',
      color: '#ffffff',
    }).setOrigin(0.5);

    // Create character slots
    this.createCharacterSlot(0, GAME_WIDTH / 4, 'Player 1', this.gameMode.player1AI);
    this.createCharacterSlot(1, (GAME_WIDTH / 4) * 3, 'Player 2', this.gameMode.player2AI);

    // VS text
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 50, 'VS', {
      font: 'bold 48px monospace',
      color: '#ff6600',
    }).setOrigin(0.5);

    // Start button (disabled initially)
    this.startButton = this.createStartButton();
    this.updateStartButton();

    // Back button
    this.createBackButton();

    // Instructions
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 30, 'Enter character names and click Generate', {
      font: '16px monospace',
      color: '#888888',
    }).setOrigin(0.5);
  }

  private createCharacterSlot(index: number, x: number, label: string, isAI: boolean): void {
    const container = this.add.container(x, 200);

    // Label
    const labelText = this.add.text(0, 0, `${label}${isAI ? ' (AI)' : ''}`, {
      font: 'bold 24px monospace',
      color: isAI ? '#ff8800' : '#00ff88',
    });
    labelText.setOrigin(0.5);

    // Character preview box
    const previewBox = this.add.graphics();
    previewBox.fillStyle(0x222244, 1);
    previewBox.fillRoundedRect(-100, 30, 200, 200, 10);
    previewBox.lineStyle(2, 0x4444aa);
    previewBox.strokeRoundedRect(-100, 30, 200, 200, 10);

    // Status text
    const statusText = this.add.text(0, 260, 'Enter a name', {
      font: '14px monospace',
      color: '#888888',
    });
    statusText.setOrigin(0.5);

    container.add([labelText, previewBox, statusText]);

    // Create HTML input for name
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.placeholder = 'Character name...';
    nameInput.style.cssText = `
      position: absolute;
      width: 180px;
      padding: 10px;
      font-size: 16px;
      font-family: monospace;
      background: #222244;
      border: 2px solid #4444aa;
      border-radius: 5px;
      color: #ffffff;
      text-align: center;
    `;

    // Position input below preview
    this.updateInputPosition(nameInput, x, 480);
    document.body.appendChild(nameInput);

    // Generate button
    const generateBtn = this.createGenerateButton(x, 540, index);

    const slot: CharacterSlot = {
      container,
      nameInput,
      statusText,
      previewSprite: null,
      characterData: null,
      spriteData: null,
      isReady: false,
      isAI,
    };

    this.slots[index] = slot;

    // Handle window resize
    this.scale.on('resize', () => {
      this.updateInputPosition(nameInput, x, 480);
    });
  }

  private updateInputPosition(input: HTMLInputElement, gameX: number, gameY: number): void {
    const canvas = this.game.canvas;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / GAME_WIDTH;
    const scaleY = rect.height / GAME_HEIGHT;

    input.style.left = `${rect.left + gameX * scaleX - 90}px`;
    input.style.top = `${rect.top + gameY * scaleY}px`;
    input.style.transform = `scale(${scaleX})`;
    input.style.transformOrigin = 'top left';
  }

  private createGenerateButton(x: number, y: number, slotIndex: number): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    const bg = this.add.graphics();
    bg.fillStyle(0x44aa44, 1);
    bg.fillRoundedRect(-80, -20, 160, 40, 8);
    bg.lineStyle(2, 0x66cc66);
    bg.strokeRoundedRect(-80, -20, 160, 40, 8);

    const text = this.add.text(0, 0, 'GENERATE', {
      font: 'bold 16px monospace',
      color: '#ffffff',
    });
    text.setOrigin(0.5);

    container.add([bg, text]);

    const hitArea = new Phaser.Geom.Rectangle(-80, -20, 160, 40);
    container.setInteractive(hitArea, Phaser.Geom.Rectangle.Contains);

    container.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0x55bb55, 1);
      bg.fillRoundedRect(-80, -20, 160, 40, 8);
      bg.lineStyle(2, 0x77dd77);
      bg.strokeRoundedRect(-80, -20, 160, 40, 8);
      this.game.canvas.style.cursor = 'pointer';
    });

    container.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(0x44aa44, 1);
      bg.fillRoundedRect(-80, -20, 160, 40, 8);
      bg.lineStyle(2, 0x66cc66);
      bg.strokeRoundedRect(-80, -20, 160, 40, 8);
      this.game.canvas.style.cursor = 'default';
    });

    container.on('pointerdown', () => this.generateCharacter(slotIndex));

    return container;
  }

  private async generateCharacter(slotIndex: number): Promise<void> {
    const slot = this.slots[slotIndex];
    const name = slot.nameInput.value.trim();

    if (!name) {
      slot.statusText.setText('Please enter a name!');
      slot.statusText.setColor('#ff4444');
      return;
    }

    slot.statusText.setText('Generating character...');
    slot.statusText.setColor('#ffff00');
    slot.isReady = false;
    this.updateStartButton();

    try {
      // Generate character data
      let characterData: CharacterData;

      if (this.characterService) {
        characterData = await this.characterService.generateCharacter(name, slot.isAI);
      } else {
        // Fallback generation without API
        characterData = this.generateFallbackCharacter(name, slot.isAI);
      }

      slot.characterData = characterData;
      slot.statusText.setText('Generating sprite...');

      // Generate sprite
      let spriteData: SpriteData;

      if (this.imageService) {
        spriteData = await this.imageService.generateSprite(name, characterData.visualDescription);
      } else {
        // Fallback sprite
        const { SpriteSheetGenerator } = await import('../utils/SpriteSheetGenerator');
        const generator = new SpriteSheetGenerator();
        spriteData = generator.generateProceduralSprite(name, characterData.visualDescription);
      }

      slot.spriteData = spriteData;

      // Load and display sprite
      await this.loadAndDisplaySprite(slotIndex, spriteData);

      slot.statusText.setText(`${characterData.name} - Ready!`);
      slot.statusText.setColor('#00ff00');
      slot.isReady = true;
      this.updateStartButton();

    } catch (error) {
      console.error('Character generation error:', error);
      slot.statusText.setText('Generation failed. Try again.');
      slot.statusText.setColor('#ff4444');
    }
  }

  private generateFallbackCharacter(name: string, isAI: boolean): CharacterData {
    const stats = {
      attack: 5 + Math.floor(Math.random() * 3),
      defense: 5 + Math.floor(Math.random() * 3),
      speed: 5 + Math.floor(Math.random() * 3),
      agility: 5 + Math.floor(Math.random() * 3),
      special: 5 + Math.floor(Math.random() * 3),
    };

    return {
      id: `char_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name,
      visualDescription: `A warrior named ${name}`,
      personality: 'A fierce fighter',
      combatStyle: 'balanced',
      stats,
      abilities: [
        {
          name: 'Quick Strike',
          type: 'melee_attack',
          damage: 15,
          range: 60,
          cooldown: 1000,
          currentCooldown: 0,
          castTime: 200,
          hitbox: { width: 50, height: 40, offsetX: 30, offsetY: 0 },
          effects: [{ type: 'damage', value: 15 }],
          description: 'A quick attack',
        },
        {
          name: 'Power Attack',
          type: 'melee_attack',
          damage: 30,
          range: 70,
          cooldown: 3000,
          currentCooldown: 0,
          castTime: 400,
          hitbox: { width: 60, height: 50, offsetX: 35, offsetY: 0 },
          effects: [{ type: 'damage', value: 30 }],
          description: 'A powerful attack',
        },
      ],
      maxHealth: 100 + stats.defense * 10,
    };
  }

  private async loadAndDisplaySprite(slotIndex: number, spriteData: SpriteData): Promise<void> {
    const slot = this.slots[slotIndex];

    // Remove old preview if exists
    if (slot.previewSprite) {
      slot.previewSprite.destroy();
    }

    return new Promise((resolve) => {
      // Load texture from canvas
      if (spriteData.texture instanceof HTMLCanvasElement) {
        this.textures.addCanvas(spriteData.key, spriteData.texture);
      }

      // Add spritesheet
      const texture = this.textures.get(spriteData.key);
      if (texture) {
        // Create spritesheet frames manually
        const frameWidth = spriteData.frameWidth;
        const frameHeight = spriteData.frameHeight;
        const cols = 8;
        const rows = 6;

        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const frameIndex = row * cols + col;
            texture.add(frameIndex, 0, col * frameWidth, row * frameHeight, frameWidth, frameHeight);
          }
        }

        // Create sprite
        const slotX = slotIndex === 0 ? GAME_WIDTH / 4 : (GAME_WIDTH / 4) * 3;
        const sprite = this.add.sprite(slotX, 330, spriteData.key, 0);
        sprite.setScale(2);

        // Create idle animation
        const animKey = `${spriteData.key}_idle`;
        if (!this.anims.exists(animKey)) {
          this.anims.create({
            key: animKey,
            frames: spriteData.animations.idle.map(f => ({ key: spriteData.key, frame: f })),
            frameRate: 6,
            repeat: -1,
          });
        }
        sprite.play(animKey);

        slot.previewSprite = sprite;
      }

      resolve();
    });
  }

  private createStartButton(): Phaser.GameObjects.Container {
    const container = this.add.container(GAME_WIDTH / 2, GAME_HEIGHT - 100);

    const bg = this.add.graphics();
    bg.fillStyle(0x666666, 1);
    bg.fillRoundedRect(-100, -25, 200, 50, 10);
    bg.lineStyle(2, 0x888888);
    bg.strokeRoundedRect(-100, -25, 200, 50, 10);

    const text = this.add.text(0, 0, 'START BATTLE', {
      font: 'bold 20px monospace',
      color: '#888888',
    });
    text.setOrigin(0.5);

    container.add([bg, text]);
    container.setData('bg', bg);
    container.setData('text', text);

    return container;
  }

  private updateStartButton(): void {
    const allReady = this.slots.every(s => s && s.isReady);
    const bg = this.startButton.getData('bg') as Phaser.GameObjects.Graphics;
    const text = this.startButton.getData('text') as Phaser.GameObjects.Text;

    if (allReady) {
      bg.clear();
      bg.fillStyle(0xff6600, 1);
      bg.fillRoundedRect(-100, -25, 200, 50, 10);
      bg.lineStyle(3, 0xff8833);
      bg.strokeRoundedRect(-100, -25, 200, 50, 10);
      text.setColor('#ffffff');

      const hitArea = new Phaser.Geom.Rectangle(-100, -25, 200, 50);
      this.startButton.setInteractive(hitArea, Phaser.Geom.Rectangle.Contains);

      this.startButton.on('pointerover', () => {
        bg.clear();
        bg.fillStyle(0xff8833, 1);
        bg.fillRoundedRect(-100, -25, 200, 50, 10);
        bg.lineStyle(3, 0xffaa55);
        bg.strokeRoundedRect(-100, -25, 200, 50, 10);
        this.game.canvas.style.cursor = 'pointer';
      });

      this.startButton.on('pointerout', () => {
        bg.clear();
        bg.fillStyle(0xff6600, 1);
        bg.fillRoundedRect(-100, -25, 200, 50, 10);
        bg.lineStyle(3, 0xff8833);
        bg.strokeRoundedRect(-100, -25, 200, 50, 10);
        this.game.canvas.style.cursor = 'default';
      });

      this.startButton.on('pointerdown', () => this.startBattle());
    } else {
      this.startButton.disableInteractive();
    }
  }

  private createBackButton(): void {
    const text = this.add.text(50, 30, '< BACK', {
      font: '18px monospace',
      color: '#888888',
    });
    text.setInteractive();

    text.on('pointerover', () => {
      text.setColor('#ffffff');
      this.game.canvas.style.cursor = 'pointer';
    });

    text.on('pointerout', () => {
      text.setColor('#888888');
      this.game.canvas.style.cursor = 'default';
    });

    text.on('pointerdown', () => {
      this.cleanupInputs();
      this.scene.start('MenuScene');
    });
  }

  private cleanupInputs(): void {
    this.slots.forEach(slot => {
      if (slot && slot.nameInput && slot.nameInput.parentNode) {
        slot.nameInput.parentNode.removeChild(slot.nameInput);
      }
    });
  }

  private startBattle(): void {
    // Create full character objects
    const characters: Character[] = this.slots.map((slot, index) => {
      const data = slot.characterData!;
      const x = index === 0 ? 200 : GAME_WIDTH - 200;

      return {
        ...data,
        sprite: slot.spriteData!,
        currentHealth: data.maxHealth,
        position: { x, y: GAME_HEIGHT - 150 },
        velocity: { x: 0, y: 0 },
        state: 'idle' as const,
        isAIControlled: slot.isAI,
        facingRight: index === 0,
        jumpCount: 0,
        lastAction: '',
        stateTimer: 0,
        activeAbilityIndex: -1,
      };
    });

    this.registry.set('characters', characters);
    this.cleanupInputs();
    this.scene.start('CombatScene');
  }

  shutdown(): void {
    this.cleanupInputs();
  }
}
