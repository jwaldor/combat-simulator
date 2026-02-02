// Combat balance constants
export const COMBAT_CONFIG = {
  // Base stats ranges
  BASE_HEALTH: 100,
  MIN_STAT: 1,
  MAX_STAT: 10,

  // Movement
  MOVEMENT_SPEED: 200,
  JUMP_VELOCITY: -450,
  MAX_JUMPS: 2,

  // Combat timing
  HIT_STUN_DURATION: 300, // ms
  BLOCK_STUN_DURATION: 150, // ms
  KNOCKBACK_FORCE: 200,

  // Damage calculation
  BASE_DAMAGE: 10,
  DEFENSE_REDUCTION_FACTOR: 0.1, // Each defense point reduces damage by 10%
  CRITICAL_CHANCE: 0.1,
  CRITICAL_MULTIPLIER: 1.5,

  // Blocking
  BLOCK_DAMAGE_REDUCTION: 0.7,
  BLOCK_WINDOW: 500, // ms to react
};

// AI stat compensation to offset slower reaction times
export const AI_BONUSES = {
  DAMAGE_MULTIPLIER: 1.15,      // +15%
  DEFENSE_MULTIPLIER: 1.10,     // +10%
  HEALTH_MULTIPLIER: 1.20,      // +20%
  COOLDOWN_MULTIPLIER: 0.90,    // -10%
  AUTO_BLOCK_CHANCE: 0.25,      // 25%
};

// AI decision timing
export const AI_CONFIG = {
  DECISION_INTERVAL: 1500,       // ms between LLM decisions
  DECISION_TIMEOUT: 2000,        // ms before falling back to heuristic
  DIALOGUE_INTERVAL: 8000,       // ms between trash talk
  DIALOGUE_CHANCE: 0.4,          // 40% chance each interval
};

// Ability types and their base properties
export const ABILITY_DEFAULTS = {
  melee_attack: {
    range: 60,
    castTime: 200,
    cooldown: 1000,
  },
  ranged_attack: {
    range: 300,
    castTime: 400,
    cooldown: 2000,
  },
  area_of_effect: {
    range: 150,
    castTime: 600,
    cooldown: 4000,
  },
  buff: {
    range: 0,
    castTime: 300,
    cooldown: 8000,
  },
  heal: {
    range: 0,
    castTime: 500,
    cooldown: 10000,
  },
};
