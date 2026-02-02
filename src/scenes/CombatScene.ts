import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, ARENA_BOUNDS } from '../config/game.config';
import { COMBAT_CONFIG, AI_CONFIG, AI_BONUSES } from '../config/combat.config';
import type { Character, AIAction } from '../models';
import { AIDecisionService } from '../services/AIDecisionService';
import { getOpenRouterService } from '../services/OpenRouterService';

interface CharacterSprite extends Phaser.Physics.Arcade.Sprite {
  characterData: Character;
}

export class CombatScene extends Phaser.Scene {
  private characters: Character[] = [];
  private sprites: CharacterSprite[] = [];
  private aiService?: AIDecisionService;
  private healthBars: Phaser.GameObjects.Graphics[] = [];
  private dialogueBubbles: Map<string, Phaser.GameObjects.Container> = new Map();
  private dialogueTimers: Map<string, Phaser.Time.TimerEvent> = new Map();
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: { [key: string]: Phaser.Input.Keyboard.Key };
  private isPaused: boolean = false;
  private roundTimer: number = 99;
  private timerText!: Phaser.GameObjects.Text;
  private lastAIDecisionTime: Map<string, number> = new Map();
  private lastDialogueTime: Map<string, number> = new Map();
  private hitEffects: Phaser.GameObjects.Particles.ParticleEmitter[] = [];

  constructor() {
    super({ key: 'CombatScene' });
  }

  create(): void {
    this.characters = this.registry.get('characters') as Character[];

    // Initialize AI service if API key exists
    try {
      getOpenRouterService();
      this.aiService = new AIDecisionService();
    } catch {
      console.log('No API key, using heuristic AI only');
    }

    // Create arena
    this.createArena();

    // Create character sprites
    this.createCharacterSprites();

    // Create UI
    this.createUI();

    // Setup input
    this.setupInput();

    // Create particle effects
    this.createParticleEffects();

    // Start round timer
    this.time.addEvent({
      delay: 1000,
      callback: this.updateTimer,
      callbackScope: this,
      loop: true,
    });

    // AI decision loop
    this.time.addEvent({
      delay: 100, // Check every 100ms
      callback: this.updateAI,
      callbackScope: this,
      loop: true,
    });

    // Dialogue loop
    this.time.addEvent({
      delay: 1000,
      callback: this.updateDialogue,
      callbackScope: this,
      loop: true,
    });

    // Start fight announcement
    this.showAnnouncement('FIGHT!');
  }

  private createArena(): void {
    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x1a1a2e, 0x1a1a2e, 0x0f0f1a, 0x0f0f1a, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Floor
    const floor = this.add.graphics();
    floor.fillStyle(0x333355, 1);
    floor.fillRect(0, ARENA_BOUNDS.floor, GAME_WIDTH, GAME_HEIGHT - ARENA_BOUNDS.floor);
    floor.lineStyle(4, 0x5555aa);
    floor.lineBetween(0, ARENA_BOUNDS.floor, GAME_WIDTH, ARENA_BOUNDS.floor);

    // Arena decorations
    for (let i = 0; i < GAME_WIDTH; i += 64) {
      const tile = this.add.graphics();
      tile.fillStyle(0x444466, 1);
      tile.fillRect(i, ARENA_BOUNDS.floor + 10, 60, 20);
      tile.lineStyle(1, 0x555588);
      tile.strokeRect(i, ARENA_BOUNDS.floor + 10, 60, 20);
    }

    // Side boundaries (visual)
    const leftWall = this.add.graphics();
    leftWall.fillStyle(0x333355, 0.5);
    leftWall.fillRect(0, 0, ARENA_BOUNDS.left, GAME_HEIGHT);

    const rightWall = this.add.graphics();
    rightWall.fillStyle(0x333355, 0.5);
    rightWall.fillRect(ARENA_BOUNDS.right, 0, GAME_WIDTH - ARENA_BOUNDS.right, GAME_HEIGHT);
  }

  private createCharacterSprites(): void {
    this.characters.forEach((character, index) => {
      const spriteData = character.sprite;

      // Ensure texture exists
      if (!this.textures.exists(spriteData.key)) {
        if (spriteData.texture instanceof HTMLCanvasElement) {
          this.textures.addCanvas(spriteData.key, spriteData.texture);
        }

        // Add frames to texture
        const texture = this.textures.get(spriteData.key);
        if (texture) {
          for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 8; col++) {
              const frameIndex = row * 8 + col;
              texture.add(frameIndex, 0, col * 64, row * 64, 64, 64);
            }
          }
        }
      }

      // Create animations
      this.createCharacterAnimations(spriteData.key, spriteData.animations);

      // Create physics sprite
      const sprite = this.physics.add.sprite(
        character.position.x,
        character.position.y,
        spriteData.key,
        0
      ) as CharacterSprite;

      sprite.setScale(2);
      sprite.setCollideWorldBounds(true);
      sprite.setBounce(0);
      sprite.setDrag(800, 0);
      sprite.setMaxVelocity(400, 600);
      sprite.characterData = character;

      // Flip sprite for player 2
      if (index === 1) {
        sprite.setFlipX(true);
      }

      // Set body size for hitbox
      sprite.body?.setSize(32, 56);
      sprite.body?.setOffset(16, 8);

      this.sprites.push(sprite);
    });

    // Add collision between characters
    this.physics.add.collider(this.sprites[0], this.sprites[1]);
  }

  private createCharacterAnimations(key: string, animations: Character['sprite']['animations']): void {
    const createAnim = (name: string, frames: number[], frameRate: number, repeat: number = -1) => {
      const animKey = `${key}_${name}`;
      if (!this.anims.exists(animKey)) {
        this.anims.create({
          key: animKey,
          frames: frames.map(f => ({ key, frame: f })),
          frameRate,
          repeat,
        });
      }
    };

    createAnim('idle', animations.idle, 6);
    createAnim('walk', animations.walk, 10);
    createAnim('attack', animations.attack, 15, 0);
    createAnim('hit', animations.hit, 8, 0);
    createAnim('block', animations.block, 4);
    createAnim('jump', animations.jump, 8, 0);
  }

  private createUI(): void {
    // Health bars
    this.characters.forEach((character, index) => {
      const x = index === 0 ? 50 : GAME_WIDTH - 250;

      // Name
      this.add.text(x, 20, character.name, {
        font: 'bold 20px monospace',
        color: '#ffffff',
      });

      // Health bar background
      const barBg = this.add.graphics();
      barBg.fillStyle(0x333333, 1);
      barBg.fillRect(x, 50, 200, 25);
      barBg.lineStyle(2, 0x666666);
      barBg.strokeRect(x, 50, 200, 25);

      // Health bar fill
      const bar = this.add.graphics();
      this.healthBars.push(bar);
      this.updateHealthBar(index);

      // Stats display
      const stats = character.stats;
      this.add.text(x, 80, `ATK:${stats.attack} DEF:${stats.defense} SPD:${stats.speed}`, {
        font: '12px monospace',
        color: '#888888',
      });
    });

    // Timer
    this.timerText = this.add.text(GAME_WIDTH / 2, 40, '99', {
      font: 'bold 48px monospace',
      color: '#ffffff',
    });
    this.timerText.setOrigin(0.5);

    // Ability bars (bottom of screen)
    this.characters.forEach((character, index) => {
      const x = index === 0 ? 50 : GAME_WIDTH - 250;
      const y = GAME_HEIGHT - 60;

      character.abilities.forEach((ability, abilityIndex) => {
        const abilityX = x + abilityIndex * 50;
        const container = this.add.container(abilityX, y);

        const bg = this.add.graphics();
        bg.fillStyle(0x333355, 1);
        bg.fillRect(0, 0, 45, 45);
        bg.lineStyle(2, 0x5555aa);
        bg.strokeRect(0, 0, 45, 45);

        const text = this.add.text(22, 22, (abilityIndex + 1).toString(), {
          font: 'bold 16px monospace',
          color: '#ffffff',
        });
        text.setOrigin(0.5);

        const nameText = this.add.text(22, 50, ability.name.substring(0, 6), {
          font: '8px monospace',
          color: '#888888',
        });
        nameText.setOrigin(0.5, 0);

        container.add([bg, text, nameText]);
      });
    });

    // Controls hint
    if (!this.characters[0].isAIControlled) {
      this.add.text(20, GAME_HEIGHT - 100, 'WASD: Move/Jump | SPACE: Attack | Q: Block | 1-4: Abilities', {
        font: '14px monospace',
        color: '#666666',
      });
    }
  }

  private updateHealthBar(index: number): void {
    const character = this.characters[index];
    const bar = this.healthBars[index];
    const x = index === 0 ? 52 : GAME_WIDTH - 248;
    const healthPercent = character.currentHealth / character.maxHealth;

    bar.clear();

    // Color based on health
    let color = 0x00ff00;
    if (healthPercent < 0.3) color = 0xff0000;
    else if (healthPercent < 0.6) color = 0xffff00;

    bar.fillStyle(color, 1);
    bar.fillRect(x, 52, 196 * healthPercent, 21);
  }

  private setupInput(): void {
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = {
      W: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      SPACE: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      Q: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
      ONE: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      TWO: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      THREE: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      FOUR: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.FOUR),
      ESC: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
    };

    this.keys.ESC.on('down', () => this.togglePause());
  }

  private createParticleEffects(): void {
    // Hit effect particles
    const hitEmitter = this.add.particles(0, 0, 'particle', {
      speed: { min: 100, max: 200 },
      scale: { start: 1, end: 0 },
      lifespan: 300,
      blendMode: 'ADD',
      emitting: false,
    });
    this.hitEffects.push(hitEmitter);
  }

  update(time: number, delta: number): void {
    if (this.isPaused) return;

    // Check for winner
    const deadCharacter = this.characters.find(c => c.currentHealth <= 0);
    if (deadCharacter) {
      const winner = this.characters.find(c => c.currentHealth > 0);
      this.endRound(winner || null);
      return;
    }

    // Update each character
    this.sprites.forEach((sprite, index) => {
      const character = this.characters[index];
      const opponent = this.characters[1 - index];

      // Update state timers
      if (character.stateTimer > 0) {
        character.stateTimer -= delta;
        if (character.stateTimer <= 0) {
          character.state = 'idle';
        }
      }

      // Update ability cooldowns
      character.abilities.forEach(ability => {
        if (ability.currentCooldown > 0) {
          ability.currentCooldown -= delta;
        }
      });

      // Handle input or AI
      if (!character.isAIControlled && index === 0) {
        this.handlePlayerInput(sprite, character, opponent);
      }

      // Update sprite facing
      if (character.state !== 'hit_stun') {
        const shouldFaceRight = sprite.x < this.sprites[1 - index].x;
        sprite.setFlipX(!shouldFaceRight);
        character.facingRight = shouldFaceRight;
      }

      // Update position tracking
      character.position.x = sprite.x;
      character.position.y = sprite.y;

      // Ground check
      if (sprite.body && sprite.body.blocked.down) {
        character.jumpCount = 0;
      }

      // Update animation based on state
      this.updateCharacterAnimation(sprite, character);

      // Apply arena boundaries
      this.enforceArenaBounds(sprite);
    });
  }

  private handlePlayerInput(sprite: CharacterSprite, character: Character, opponent: Character): void {
    if (character.state === 'hit_stun' || character.state === 'attacking') return;

    const speed = COMBAT_CONFIG.MOVEMENT_SPEED * (character.stats.speed / 5);

    // Movement
    if (this.keys.A.isDown) {
      sprite.setVelocityX(-speed);
      if (character.state === 'idle') character.state = 'walking';
    } else if (this.keys.D.isDown) {
      sprite.setVelocityX(speed);
      if (character.state === 'idle') character.state = 'walking';
    } else {
      if (character.state === 'walking') character.state = 'idle';
    }

    // Jump
    if (Phaser.Input.Keyboard.JustDown(this.keys.W) && character.jumpCount < COMBAT_CONFIG.MAX_JUMPS) {
      sprite.setVelocityY(COMBAT_CONFIG.JUMP_VELOCITY);
      character.jumpCount++;
      character.state = 'jumping';
    }

    // Block
    if (this.keys.Q.isDown && character.state !== 'blocking') {
      character.state = 'blocking';
    } else if (!this.keys.Q.isDown && character.state === 'blocking') {
      character.state = 'idle';
    }

    // Attack
    if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) {
      this.performAttack(sprite, character, opponent, 0);
    }

    // Abilities
    if (Phaser.Input.Keyboard.JustDown(this.keys.ONE)) {
      this.performAbility(sprite, character, opponent, 0);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.TWO)) {
      this.performAbility(sprite, character, opponent, 1);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.THREE)) {
      this.performAbility(sprite, character, opponent, 2);
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.FOUR)) {
      this.performAbility(sprite, character, opponent, 3);
    }
  }

  private updateAI(): void {
    this.sprites.forEach((sprite, index) => {
      const character = this.characters[index];
      if (!character.isAIControlled) return;

      const opponent = this.characters[1 - index];
      const opponentSprite = this.sprites[1 - index];
      const now = Date.now();
      const lastDecision = this.lastAIDecisionTime.get(character.id) || 0;

      if (now - lastDecision < AI_CONFIG.DECISION_INTERVAL) return;

      this.lastAIDecisionTime.set(character.id, now);

      // Get AI decision
      this.getAIAction(character, opponent).then(action => {
        if (character.state === 'hit_stun' || character.state === 'dead') return;

        this.executeAIAction(sprite, character, opponent, action);
      });
    });
  }

  private async getAIAction(character: Character, opponent: Character): Promise<AIAction> {
    if (this.aiService) {
      try {
        return await this.aiService.getDecision(character, opponent);
      } catch {
        return this.getHeuristicAction(character, opponent);
      }
    }
    return this.getHeuristicAction(character, opponent);
  }

  private getHeuristicAction(character: Character, opponent: Character): AIAction {
    if (this.aiService) {
      return this.aiService.getHeuristicDecision(character, opponent);
    }

    // Basic fallback heuristic
    const distance = Math.abs(character.position.x - opponent.position.x);

    if (distance > 200) {
      return character.position.x < opponent.position.x ? 'move_right' : 'move_left';
    }

    if (distance < 80) {
      // Auto-block chance for AI
      if (opponent.state === 'attacking' && Math.random() < AI_BONUSES.AUTO_BLOCK_CHANCE) {
        return 'block';
      }
      return Math.random() < 0.7 ? 'attack' : 'block';
    }

    return Math.random() < 0.5 ? 'move_right' : 'move_left';
  }

  private executeAIAction(sprite: CharacterSprite, character: Character, opponent: Character, action: AIAction): void {
    if (character.state === 'attacking' || character.state === 'hit_stun') return;

    const speed = COMBAT_CONFIG.MOVEMENT_SPEED * (character.stats.speed / 5);

    switch (action) {
      case 'move_left':
        sprite.setVelocityX(-speed);
        character.state = 'walking';
        character.lastAction = 'moved left';
        break;

      case 'move_right':
        sprite.setVelocityX(speed);
        character.state = 'walking';
        character.lastAction = 'moved right';
        break;

      case 'jump':
        if (character.jumpCount < COMBAT_CONFIG.MAX_JUMPS) {
          sprite.setVelocityY(COMBAT_CONFIG.JUMP_VELOCITY);
          character.jumpCount++;
          character.state = 'jumping';
          character.lastAction = 'jumped';
        }
        break;

      case 'attack':
        this.performAttack(sprite, character, opponent, 0);
        break;

      case 'block':
        character.state = 'blocking';
        character.stateTimer = 500;
        character.lastAction = 'blocked';
        break;

      case 'ability_0':
      case 'ability_1':
      case 'ability_2':
      case 'ability_3':
        const abilityIndex = parseInt(action.split('_')[1]);
        this.performAbility(sprite, character, opponent, abilityIndex);
        break;

      default:
        character.state = 'idle';
    }
  }

  private performAttack(sprite: CharacterSprite, character: Character, opponent: Character, abilityIndex: number): void {
    if (character.state === 'attacking' || character.state === 'hit_stun') return;

    const ability = character.abilities[abilityIndex];
    if (!ability || ability.currentCooldown > 0) return;

    character.state = 'attacking';
    character.activeAbilityIndex = abilityIndex;
    character.lastAction = `used ${ability.name}`;

    // Set cooldown
    ability.currentCooldown = ability.cooldown;

    // After cast time, check for hit
    this.time.delayedCall(ability.castTime, () => {
      if (character.state === 'dead') return;

      const distance = Math.abs(character.position.x - opponent.position.x);

      if (distance <= ability.range) {
        this.applyDamage(character, opponent, ability.damage);
      }

      character.state = 'idle';
      character.activeAbilityIndex = -1;
    });

    // Set attack duration
    character.stateTimer = ability.castTime + 100;
  }

  private performAbility(sprite: CharacterSprite, character: Character, opponent: Character, abilityIndex: number): void {
    if (abilityIndex >= character.abilities.length) return;
    this.performAttack(sprite, character, opponent, abilityIndex);
  }

  private applyDamage(attacker: Character, defender: Character, baseDamage: number): void {
    // Check for block
    if (defender.state === 'blocking') {
      const reducedDamage = baseDamage * (1 - COMBAT_CONFIG.BLOCK_DAMAGE_REDUCTION);
      defender.currentHealth -= reducedDamage;
      defender.stateTimer = COMBAT_CONFIG.BLOCK_STUN_DURATION;
      defender.lastAction = 'blocked an attack';
      this.showDamageNumber(defender, Math.round(reducedDamage), true);
    } else {
      // Calculate damage with stats
      const attackBonus = attacker.stats.attack * 0.1;
      const defenseReduction = defender.stats.defense * COMBAT_CONFIG.DEFENSE_REDUCTION_FACTOR;

      let finalDamage = baseDamage * (1 + attackBonus) * (1 - defenseReduction);

      // AI damage bonus
      if (attacker.isAIControlled) {
        finalDamage *= AI_BONUSES.DAMAGE_MULTIPLIER;
      }

      // Critical hit
      if (Math.random() < COMBAT_CONFIG.CRITICAL_CHANCE) {
        finalDamage *= COMBAT_CONFIG.CRITICAL_MULTIPLIER;
        this.showCriticalEffect(defender);
      }

      defender.currentHealth -= finalDamage;
      defender.state = 'hit_stun';
      defender.stateTimer = COMBAT_CONFIG.HIT_STUN_DURATION;
      defender.lastAction = 'got hit';

      // Apply knockback
      const defenderSprite = this.sprites[this.characters.indexOf(defender)];
      const knockbackDirection = attacker.position.x < defender.position.x ? 1 : -1;
      defenderSprite.setVelocityX(COMBAT_CONFIG.KNOCKBACK_FORCE * knockbackDirection);

      this.showDamageNumber(defender, Math.round(finalDamage), false);
      this.showHitEffect(defender);
    }

    // Update health bars
    const defenderIndex = this.characters.indexOf(defender);
    this.updateHealthBar(defenderIndex);

    // Check for death
    if (defender.currentHealth <= 0) {
      defender.currentHealth = 0;
      defender.state = 'dead';
    }
  }

  private showDamageNumber(target: Character, damage: number, blocked: boolean): void {
    const targetSprite = this.sprites[this.characters.indexOf(target)];
    const color = blocked ? '#ffff00' : '#ff0000';
    const text = blocked ? `-${damage} BLOCKED` : `-${damage}`;

    const damageText = this.add.text(targetSprite.x, targetSprite.y - 50, text, {
      font: 'bold 20px monospace',
      color,
    });
    damageText.setOrigin(0.5);

    this.tweens.add({
      targets: damageText,
      y: damageText.y - 50,
      alpha: 0,
      duration: 1000,
      onComplete: () => damageText.destroy(),
    });
  }

  private showHitEffect(target: Character): void {
    const targetSprite = this.sprites[this.characters.indexOf(target)];

    // Flash effect
    this.tweens.add({
      targets: targetSprite,
      alpha: 0.5,
      duration: 50,
      yoyo: true,
      repeat: 2,
    });

    // Particles
    if (this.hitEffects.length > 0) {
      this.hitEffects[0].setPosition(targetSprite.x, targetSprite.y);
      this.hitEffects[0].explode(10);
    }
  }

  private showCriticalEffect(target: Character): void {
    const targetSprite = this.sprites[this.characters.indexOf(target)];

    const critText = this.add.text(targetSprite.x, targetSprite.y - 80, 'CRITICAL!', {
      font: 'bold 24px monospace',
      color: '#ff6600',
    });
    critText.setOrigin(0.5);

    this.tweens.add({
      targets: critText,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0,
      duration: 500,
      onComplete: () => critText.destroy(),
    });
  }

  private updateDialogue(): void {
    this.characters.forEach(async (character) => {
      if (!character.isAIControlled || !this.aiService) return;

      const now = Date.now();
      const lastDialogue = this.lastDialogueTime.get(character.id) || 0;

      if (now - lastDialogue < AI_CONFIG.DIALOGUE_INTERVAL) return;

      this.lastDialogueTime.set(character.id, now);

      const opponent = this.characters.find(c => c.id !== character.id)!;
      const dialogue = await this.aiService.generateDialogue(character, opponent, character.lastAction);

      if (dialogue) {
        this.showDialogue(character, dialogue);
      }
    });
  }

  private showDialogue(character: Character, text: string): void {
    const sprite = this.sprites[this.characters.indexOf(character)];

    // Remove existing bubble
    const existingBubble = this.dialogueBubbles.get(character.id);
    if (existingBubble) {
      existingBubble.destroy();
    }

    // Cancel existing timer
    const existingTimer = this.dialogueTimers.get(character.id);
    if (existingTimer) {
      existingTimer.destroy();
    }

    // Create new bubble
    const bubble = this.add.container(sprite.x, sprite.y - 100);

    const bg = this.add.graphics();
    bg.fillStyle(0xffffff, 0.95);
    bg.fillRoundedRect(-75, -25, 150, 50, 10);
    bg.lineStyle(2, 0x333333);
    bg.strokeRoundedRect(-75, -25, 150, 50, 10);
    // Tail
    bg.fillStyle(0xffffff, 0.95);
    bg.fillTriangle(-5, 25, 5, 25, 0, 35);

    const dialogueText = this.add.text(0, 0, text, {
      font: '12px monospace',
      color: '#000000',
      wordWrap: { width: 140 },
      align: 'center',
    });
    dialogueText.setOrigin(0.5);

    bubble.add([bg, dialogueText]);
    this.dialogueBubbles.set(character.id, bubble);

    // Remove after delay
    const timer = this.time.delayedCall(3000, () => {
      bubble.destroy();
      this.dialogueBubbles.delete(character.id);
    });
    this.dialogueTimers.set(character.id, timer);
  }

  private updateCharacterAnimation(sprite: CharacterSprite, character: Character): void {
    const animKey = `${character.sprite.key}_${this.getAnimationName(character.state)}`;

    if (sprite.anims.currentAnim?.key !== animKey) {
      sprite.play(animKey, true);
    }

    // Update dialogue bubble position
    const bubble = this.dialogueBubbles.get(character.id);
    if (bubble) {
      bubble.setPosition(sprite.x, sprite.y - 100);
    }
  }

  private getAnimationName(state: Character['state']): string {
    switch (state) {
      case 'walking': return 'walk';
      case 'jumping': return 'jump';
      case 'attacking': return 'attack';
      case 'hit_stun': return 'hit';
      case 'blocking': return 'block';
      case 'dead': return 'hit';
      default: return 'idle';
    }
  }

  private enforceArenaBounds(sprite: CharacterSprite): void {
    if (sprite.x < ARENA_BOUNDS.left) {
      sprite.x = ARENA_BOUNDS.left;
      sprite.setVelocityX(0);
    }
    if (sprite.x > ARENA_BOUNDS.right) {
      sprite.x = ARENA_BOUNDS.right;
      sprite.setVelocityX(0);
    }
  }

  private updateTimer(): void {
    if (this.isPaused) return;

    this.roundTimer--;
    this.timerText.setText(this.roundTimer.toString().padStart(2, '0'));

    if (this.roundTimer <= 0) {
      // Time's up - winner is whoever has more health
      const winner = this.characters[0].currentHealth >= this.characters[1].currentHealth
        ? this.characters[0]
        : this.characters[1];
      this.endRound(winner);
    }
  }

  private showAnnouncement(text: string): void {
    const announcement = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, text, {
      font: 'bold 72px monospace',
      color: '#ff6600',
      stroke: '#000000',
      strokeThickness: 6,
    });
    announcement.setOrigin(0.5);

    this.tweens.add({
      targets: announcement,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0,
      duration: 1500,
      onComplete: () => announcement.destroy(),
    });
  }

  private togglePause(): void {
    this.isPaused = !this.isPaused;

    if (this.isPaused) {
      this.physics.pause();
      this.showPauseMenu();
    } else {
      this.physics.resume();
      this.hidePauseMenu();
    }
  }

  private showPauseMenu(): void {
    const overlay = this.add.graphics();
    overlay.fillStyle(0x000000, 0.7);
    overlay.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    overlay.setDepth(100);
    overlay.setName('pauseOverlay');

    const text = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 50, 'PAUSED', {
      font: 'bold 48px monospace',
      color: '#ffffff',
    });
    text.setOrigin(0.5);
    text.setDepth(101);
    text.setName('pauseText');

    const hint = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20, 'Press ESC to resume', {
      font: '20px monospace',
      color: '#aaaaaa',
    });
    hint.setOrigin(0.5);
    hint.setDepth(101);
    hint.setName('pauseHint');
  }

  private hidePauseMenu(): void {
    this.children.getByName('pauseOverlay')?.destroy();
    this.children.getByName('pauseText')?.destroy();
    this.children.getByName('pauseHint')?.destroy();
  }

  private endRound(winner: Character | null): void {
    this.isPaused = true;
    this.physics.pause();

    // Clear dialogue bubbles
    this.dialogueBubbles.forEach(bubble => bubble.destroy());
    this.dialogueBubbles.clear();

    this.registry.set('winner', winner);
    this.registry.set('combatStats', {
      player1Health: this.characters[0].currentHealth,
      player2Health: this.characters[1].currentHealth,
      timeRemaining: this.roundTimer,
    });

    this.time.delayedCall(1500, () => {
      this.scene.start('ResultsScene');
    });

    // Show winner announcement
    const winnerName = winner ? winner.name : 'Nobody';
    this.showAnnouncement(`${winnerName} WINS!`);
  }
}
