export type CharacterState = 'idle' | 'walking' | 'jumping' | 'attacking' | 'hit_stun' | 'blocking' | 'dead';
export type CombatStyle = 'aggressive' | 'defensive' | 'balanced';
export type AbilityType = 'melee_attack' | 'ranged_attack' | 'area_of_effect' | 'buff' | 'heal';
export type AIAction = 'move_left' | 'move_right' | 'jump' | 'attack' | 'block' | 'ability_0' | 'ability_1' | 'ability_2' | 'ability_3' | 'idle';

export interface Vector2 {
  x: number;
  y: number;
}

export interface Stats {
  attack: number;
  defense: number;
  speed: number;
  agility: number;
  special: number;
}

export interface AbilityEffect {
  type: 'damage' | 'stun' | 'knockback' | 'heal' | 'buff' | 'debuff';
  value: number;
  duration?: number;
}

export interface Ability {
  name: string;
  type: AbilityType;
  damage: number;
  range: number;
  cooldown: number;
  currentCooldown: number;
  castTime: number;
  hitbox: {
    width: number;
    height: number;
    offsetX: number;
    offsetY: number;
  };
  effects: AbilityEffect[];
  description: string;
}

export interface SpriteData {
  key: string;
  texture: string | HTMLCanvasElement;
  frameWidth: number;
  frameHeight: number;
  animations: {
    idle: number[];
    walk: number[];
    attack: number[];
    hit: number[];
    block: number[];
    jump: number[];
  };
}

export interface CharacterData {
  id: string;
  name: string;
  visualDescription: string;
  personality: string;
  combatStyle: CombatStyle;
  stats: Stats;
  abilities: Ability[];
  maxHealth: number;
}

export interface Character extends CharacterData {
  sprite: SpriteData;
  currentHealth: number;
  position: Vector2;
  velocity: Vector2;
  state: CharacterState;
  isAIControlled: boolean;
  facingRight: boolean;
  jumpCount: number;
  lastAction: string;
  stateTimer: number;
  activeAbilityIndex: number;
}

export interface CombatState {
  player1: Character;
  player2: Character;
  roundNumber: number;
  timeRemaining: number;
  isPaused: boolean;
  winner: Character | null;
}

export interface AIDecision {
  action: AIAction;
  timestamp: number;
  confidence: number;
}

export interface DialogueLine {
  characterId: string;
  text: string;
  timestamp: number;
  duration: number;
}

export interface CharacterGenerationResponse {
  visualDescription: string;
  personality: string;
  combatStyle: CombatStyle;
  stats: Stats;
  abilities: Array<{
    name: string;
    type: AbilityType;
    damage: number;
    description: string;
  }>;
}

export interface GameMode {
  type: 'pvp' | 'pve' | 'spectator';
  player1AI: boolean;
  player2AI: boolean;
}
