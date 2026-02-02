// OpenRouter Model IDs
export const MODELS = {
  CHARACTER_GENERATION: 'google/gemini-2.0-flash-001',
  SPRITE_GENERATION: 'google/gemini-3-flash-preview',
  AI_DECISIONS: 'google/gemma-3-12b-it:free',
  DIALOGUE: 'google/gemma-3-12b-it:free',
};

// Prompt templates
export const PROMPTS = {
  CHARACTER_GENERATION: `You are a fighting game character designer. Given a character name, generate a complete fighter profile.

Character Name: {{name}}

Respond with ONLY valid JSON in this exact format:
{
  "visualDescription": "A detailed visual description for pixel art generation (appearance, outfit, colors, distinctive features)",
  "personality": "Brief personality description for dialogue generation",
  "combatStyle": "aggressive" | "defensive" | "balanced",
  "stats": {
    "attack": 1-10,
    "defense": 1-10,
    "speed": 1-10,
    "agility": 1-10,
    "special": 1-10
  },
  "abilities": [
    {
      "name": "Ability name",
      "type": "melee_attack" | "ranged_attack" | "area_of_effect" | "buff" | "heal",
      "damage": 10-50,
      "description": "Brief description of the ability"
    }
  ]
}

Stats should total roughly 30 points. Generate 3-4 abilities that fit the character's theme. Make the character fun and balanced for a 2D fighting game.`,

  SPRITE_GENERATION: `Create a 64x64 pixel art character sprite for a 2D fighting game.

Character Description: {{description}}

Requirements:
- Pixel art style with clear, bold outlines
- Character facing right in an idle fighting stance
- Full body visible, centered in frame
- Limited color palette (8-12 colors max)
- Transparent or solid color background
- Heroic/combat-ready pose

The sprite should be suitable for a retro-style fighting game like Street Fighter or Mortal Kombat.`,

  AI_DECISION: `You are controlling a fighter named {{name}} in a 2D combat game.

Your character:
- Health: {{health}}/{{maxHealth}}
- Position: {{position}}
- Combat Style: {{combatStyle}}
- Available abilities: {{abilities}}
- Current state: {{state}}

Opponent:
- Health: {{opponentHealth}}/{{opponentMaxHealth}}
- Position: {{opponentPosition}}
- Distance: {{distance}} pixels
- State: {{opponentState}}

Choose ONE action from: move_left, move_right, jump, attack, block, ability_0, ability_1, ability_2, ability_3

Consider:
- Distance to opponent (melee range is ~60px)
- Your health vs opponent health
- Ability cooldowns
- Opponent's current state (attack if they're vulnerable)

Respond with ONLY the action name, nothing else.`,

  DIALOGUE: `You are {{name}}, a fighter with this personality: {{personality}}

Current situation:
- Your health: {{health}}%
- Opponent health: {{opponentHealth}}%
- You just: {{lastAction}}
- Opponent just: {{opponentLastAction}}

Generate a short trash talk line (max 10 words) that fits your personality. Be creative and funny but keep it PG-13.

Respond with ONLY the dialogue line, no quotes or explanation.`,
};

export const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
