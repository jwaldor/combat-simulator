import Phaser from 'phaser';
import { GAME_CONFIG } from './config/game.config';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { CharacterCreationScene } from './scenes/CharacterCreationScene';
import { CombatScene } from './scenes/CombatScene';
import { ResultsScene } from './scenes/ResultsScene';

// Register all scenes
const config: Phaser.Types.Core.GameConfig = {
  ...GAME_CONFIG,
  scene: [BootScene, MenuScene, CharacterCreationScene, CombatScene, ResultsScene],
};

// Initialize game when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  const game = new Phaser.Game(config);

  // Handle window resize
  window.addEventListener('resize', () => {
    game.scale.refresh();
  });

  // Expose game instance for debugging
  (window as unknown as { game: Phaser.Game }).game = game;
});
