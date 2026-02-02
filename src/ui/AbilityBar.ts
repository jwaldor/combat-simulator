import Phaser from 'phaser';
import type { Ability } from '../models';

export class AbilityBar {
  private scene: Phaser.Scene;
  private x: number;
  private y: number;
  private abilities: Ability[];
  private containers: Phaser.GameObjects.Container[] = [];
  private cooldownOverlays: Phaser.GameObjects.Graphics[] = [];

  constructor(scene: Phaser.Scene, x: number, y: number, abilities: Ability[]) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.abilities = abilities;

    this.create();
  }

  private create(): void {
    this.abilities.forEach((ability, index) => {
      const abilityX = this.x + index * 55;
      const container = this.scene.add.container(abilityX, this.y);

      // Background
      const bg = this.scene.add.graphics();
      bg.fillStyle(0x333355, 1);
      bg.fillRect(0, 0, 50, 50);
      bg.lineStyle(2, 0x5555aa);
      bg.strokeRect(0, 0, 50, 50);

      // Key number
      const keyText = this.scene.add.text(25, 15, (index + 1).toString(), {
        font: 'bold 18px monospace',
        color: '#ffffff',
      });
      keyText.setOrigin(0.5);

      // Ability name (truncated)
      const nameText = this.scene.add.text(25, 35, ability.name.substring(0, 6), {
        font: '10px monospace',
        color: '#aaaaaa',
      });
      nameText.setOrigin(0.5);

      // Cooldown overlay
      const cooldownOverlay = this.scene.add.graphics();
      this.cooldownOverlays.push(cooldownOverlay);

      container.add([bg, keyText, nameText, cooldownOverlay]);
      this.containers.push(container);
    });
  }

  update(abilities: Ability[]): void {
    abilities.forEach((ability, index) => {
      if (index >= this.cooldownOverlays.length) return;

      const overlay = this.cooldownOverlays[index];
      overlay.clear();

      if (ability.currentCooldown > 0) {
        const cooldownPercent = ability.currentCooldown / ability.cooldown;
        overlay.fillStyle(0x000000, 0.7);
        overlay.fillRect(0, 0, 50, 50 * cooldownPercent);
      }
    });
  }

  destroy(): void {
    this.containers.forEach(c => c.destroy());
    this.containers = [];
    this.cooldownOverlays = [];
  }
}
