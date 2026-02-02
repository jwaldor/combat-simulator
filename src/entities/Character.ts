import Phaser from 'phaser';
import type { Character as CharacterData, CharacterState, Ability } from '../models';
import { COMBAT_CONFIG } from '../config/combat.config';

export class CharacterEntity {
  public sprite: Phaser.Physics.Arcade.Sprite;
  public data: CharacterData;
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene, data: CharacterData) {
    this.scene = scene;
    this.data = data;

    // Create sprite
    this.sprite = scene.physics.add.sprite(
      data.position.x,
      data.position.y,
      data.sprite.key,
      0
    );

    this.sprite.setScale(2);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setBounce(0);
    this.sprite.setDrag(800, 0);
    this.sprite.setMaxVelocity(400, 600);

    // Set body size
    this.sprite.body?.setSize(32, 56);
    this.sprite.body?.setOffset(16, 8);

    // Create animations
    this.createAnimations();
  }

  private createAnimations(): void {
    const key = this.data.sprite.key;
    const anims = this.data.sprite.animations;

    const createAnim = (name: string, frames: number[], frameRate: number, repeat: number = -1) => {
      const animKey = `${key}_${name}`;
      if (!this.scene.anims.exists(animKey)) {
        this.scene.anims.create({
          key: animKey,
          frames: frames.map(f => ({ key, frame: f })),
          frameRate,
          repeat,
        });
      }
    };

    createAnim('idle', anims.idle, 6);
    createAnim('walk', anims.walk, 10);
    createAnim('attack', anims.attack, 15, 0);
    createAnim('hit', anims.hit, 8, 0);
    createAnim('block', anims.block, 4);
    createAnim('jump', anims.jump, 8, 0);
  }

  update(delta: number): void {
    // Update state timer
    if (this.data.stateTimer > 0) {
      this.data.stateTimer -= delta;
      if (this.data.stateTimer <= 0) {
        this.data.state = 'idle';
      }
    }

    // Update ability cooldowns
    this.data.abilities.forEach(ability => {
      if (ability.currentCooldown > 0) {
        ability.currentCooldown -= delta;
      }
    });

    // Update position tracking
    this.data.position.x = this.sprite.x;
    this.data.position.y = this.sprite.y;

    // Ground check
    if (this.sprite.body && this.sprite.body.blocked.down) {
      this.data.jumpCount = 0;
    }

    // Update animation
    this.updateAnimation();
  }

  private updateAnimation(): void {
    const animName = this.getAnimationName(this.data.state);
    const animKey = `${this.data.sprite.key}_${animName}`;

    if (this.sprite.anims.currentAnim?.key !== animKey) {
      this.sprite.play(animKey, true);
    }
  }

  private getAnimationName(state: CharacterState): string {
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

  moveLeft(): void {
    if (this.data.state === 'hit_stun' || this.data.state === 'attacking') return;

    const speed = COMBAT_CONFIG.MOVEMENT_SPEED * (this.data.stats.speed / 5);
    this.sprite.setVelocityX(-speed);
    if (this.data.state === 'idle') this.data.state = 'walking';
  }

  moveRight(): void {
    if (this.data.state === 'hit_stun' || this.data.state === 'attacking') return;

    const speed = COMBAT_CONFIG.MOVEMENT_SPEED * (this.data.stats.speed / 5);
    this.sprite.setVelocityX(speed);
    if (this.data.state === 'idle') this.data.state = 'walking';
  }

  stop(): void {
    if (this.data.state === 'walking') {
      this.data.state = 'idle';
    }
  }

  jump(): void {
    if (this.data.state === 'hit_stun' || this.data.state === 'attacking') return;
    if (this.data.jumpCount >= COMBAT_CONFIG.MAX_JUMPS) return;

    this.sprite.setVelocityY(COMBAT_CONFIG.JUMP_VELOCITY);
    this.data.jumpCount++;
    this.data.state = 'jumping';
  }

  block(): void {
    if (this.data.state === 'hit_stun' || this.data.state === 'attacking') return;
    this.data.state = 'blocking';
  }

  unblock(): void {
    if (this.data.state === 'blocking') {
      this.data.state = 'idle';
    }
  }

  canUseAbility(index: number): boolean {
    if (this.data.state === 'attacking' || this.data.state === 'hit_stun') return false;
    if (index >= this.data.abilities.length) return false;
    return this.data.abilities[index].currentCooldown <= 0;
  }

  useAbility(index: number): Ability | null {
    if (!this.canUseAbility(index)) return null;

    const ability = this.data.abilities[index];
    this.data.state = 'attacking';
    this.data.activeAbilityIndex = index;
    this.data.lastAction = `used ${ability.name}`;
    ability.currentCooldown = ability.cooldown;
    this.data.stateTimer = ability.castTime + 100;

    return ability;
  }

  takeDamage(damage: number, knockbackDirection: number): void {
    this.data.currentHealth -= damage;
    this.data.state = 'hit_stun';
    this.data.stateTimer = COMBAT_CONFIG.HIT_STUN_DURATION;
    this.data.lastAction = 'got hit';

    this.sprite.setVelocityX(COMBAT_CONFIG.KNOCKBACK_FORCE * knockbackDirection);

    if (this.data.currentHealth <= 0) {
      this.data.currentHealth = 0;
      this.data.state = 'dead';
    }
  }

  faceOpponent(opponentX: number): void {
    if (this.data.state !== 'hit_stun') {
      const shouldFaceRight = this.sprite.x < opponentX;
      this.sprite.setFlipX(!shouldFaceRight);
      this.data.facingRight = shouldFaceRight;
    }
  }

  get isAlive(): boolean {
    return this.data.currentHealth > 0;
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  destroy(): void {
    this.sprite.destroy();
  }
}
