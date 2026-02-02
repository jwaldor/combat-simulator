# Total Combat Simulator

An AI-powered 2D combat simulator where users enter character names to generate pixel art avatars and abilities via LLM, with AI-controlled combat using lightweight LLMs for decision-making.

![Game Screenshot](https://via.placeholder.com/800x400?text=Total+Combat+Simulator)

## Features

- **LLM-Generated Characters**: Enter any name and watch as AI generates unique stats, abilities, and personality
- **Procedural Pixel Art**: Auto-generated animated sprites with idle, walk, attack, block, and jump animations
- **3 Game Modes**:
  - **Spectator Mode**: Watch two AI fighters battle it out
  - **Player vs AI**: Control one character against an AI opponent
  - **Player vs Player**: Local 2-player combat
- **Smart AI Combat**: Real-time decision making with heuristic fallbacks and stat compensation
- **Dynamic Trash Talk**: AI-generated dialogue during battles
- **Fallback Mode**: Works without API key using procedural generation

## Tech Stack

| Component | Technology | Purpose |
|-----------|------------|---------|
| Game Framework | Phaser 3 | Built-in physics, sprite animation, input handling |
| Language | TypeScript | Type safety for complex game state |
| Build Tool | Vite | Fast HMR, excellent TS support |
| Character/Ability Gen | Gemini 2.0 Flash | Strong reasoning for stats/abilities |
| Sprite Generation | Gemini 2.0 Flash | Fast pixel art generation |
| AI Combat Decisions | Gemma 3 12B (free) | Low latency, free tier |
| API Gateway | OpenRouter | Single API for all models |

## Setup

### Prerequisites

- Node.js 18+ and npm
- OpenRouter API key (optional, for full LLM features)

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/total-combat-simulator.git
cd total-combat-simulator
```

2. Install dependencies:
```bash
npm install
```

3. (Optional) Set up your API key:
```bash
cp .env.example .env
# Edit .env and add your OpenRouter API key
```

4. Start the development server:
```bash
npm run dev
```

5. Open your browser to `http://localhost:5173`

### Build for Production

```bash
npm run build
npm run preview
```

## How to Play

1. **Select Game Mode**: Choose Spectator, Player vs AI, or Player vs Player
2. **Create Characters**: Enter character names (e.g., "Gandalf", "Neo", "Pikachu")
3. **Generate**: Click generate to create characters with AI
4. **Fight!**: 
   - **WASD**: Move and jump
   - **Space**: Basic attack
   - **Q**: Block
   - **1-4**: Use special abilities
   - **ESC**: Pause

## Architecture

### LLM Orchestration

```
┌─────────────────────┐  ┌─────────────────────┐  ┌──────────────┐
│  Character Creation │  │   AI Decisions      │  │  Dialogue    │
│  (One-time, 5-10s)  │  │   (Every 1.5s)      │  │  (Periodic)  │
├─────────────────────┤  ├─────────────────────┤  ├──────────────┤
│ Gemini 2.0 Flash    │  │ Gemma 3 12B (free)  │  │ Gemma 3 12B  │
│ - Stats & abilities │  │ - Decision buffering│  │ - Trash talk │
│ - Personality       │  │ - Heuristic fallback│  │ - Reactions  │
└─────────────────────┘  └─────────────────────┘  └──────────────┘
```

### AI Stat Compensation

AI characters receive bonuses to offset slower reaction times:
- Damage: +15%
- Defense: +10%
- Health: +20%
- Cooldowns: -10%
- Auto-block chance: 25%

### Sprite Generation Pipeline

1. User enters character name
2. Gemini 2.0 Flash generates visual description + stats/abilities
3. Gemini 2.0 Flash generates pixel art sprite
4. `SpriteSheetGenerator` creates animation frames procedurally
5. Phaser loads dynamic sprite sheet

## Project Structure

```
combat-simulator/
├── src/
│   ├── main.ts                      # Entry point
│   ├── config/
│   │   ├── game.config.ts           # Phaser config
│   │   ├── combat.config.ts         # Balance constants, AI bonuses
│   │   └── llm.config.ts            # Model IDs, prompts
│   ├── scenes/
│   │   ├── BootScene.ts             # Asset preloading
│   │   ├── MenuScene.ts             # Main menu, mode selection
│   │   ├── CharacterCreationScene.ts
│   │   ├── CombatScene.ts           # Main battle arena
│   │   └── ResultsScene.ts
│   ├── entities/
│   │   └── Character.ts             # Character entity wrapper
│   ├── services/
│   │   ├── OpenRouterService.ts     # Base API client
│   │   ├── CharacterGenerationService.ts
│   │   ├── ImageGenerationService.ts
│   │   └── AIDecisionService.ts
│   ├── models/                      # TypeScript interfaces
│   ├── ui/                          # HealthBar, AbilityBar, DialogueBubble
│   └── utils/
│       └── SpriteSheetGenerator.ts  # Procedural animation
├── index.html
├── package.json
└── .env.example
```

## Original Implementation Plan

This project was implemented based on the following plan:

<details>
<summary>Click to expand original plan</summary>

# Total Combat Simulator - Implementation Plan

## Overview
A web-based 2D combat simulator where users enter character names to generate pixel art avatars and abilities via LLM, with AI-controlled combat using lightweight LLMs for decision-making.

## Tech Stack
| Component | Technology | Rationale |
|-----------|------------|-----------|
| Game Framework | **Phaser 3** | Built-in physics, sprite animation, input handling |
| Language | TypeScript | Type safety for complex game state |
| Build Tool | Vite | Fast HMR, excellent TS support |
| Character/Ability Gen | Gemini 3 Flash Preview | Strong reasoning for stats/abilities |
| Sprite Generation | Gemini 2.5 Flash Image | Fast pixel art generation |
| AI Combat Decisions | Gemma 3 12B (free) | Low latency (~500ms), free tier |
| API Gateway | OpenRouter | Single API for all models |

## Implementation Phases

### Phase 1: Foundation
- [x] Initialize Vite + TypeScript + Phaser 3 project
- [x] Implement `OpenRouterService` base client
- [x] Create `BootScene` and `MenuScene`
- [x] Test basic sprite rendering

### Phase 2: Character System
- [x] Implement `CharacterGenerationService` (stats, abilities, personality)
- [x] Implement `ImageGenerationService` + `SpriteSheetGenerator`
- [x] Create `CharacterCreationScene` with name input UI
- [x] Test end-to-end character creation

### Phase 3: Combat Core
- [x] Implement `MovementSystem` (gravity, movement, jumping, boundaries)
- [x] Implement `CombatSystem` (hitboxes, damage, blocking, knockback)
- [x] Implement `AbilitySystem` (cooldowns, effects)
- [x] Create `CombatScene` with basic combat loop

### Phase 4: AI Integration
- [x] Implement `AIDecisionService` with decision buffering
- [x] Implement `AISystem` with heuristic fallbacks
- [x] Add AI stat compensation
- [x] Test AI vs AI combat

### Phase 5: Polish
- [x] Implement `DialogueSystem` for trash talk
- [x] Add spectator mode (AI vs AI) and human vs AI mode
- [x] Create UI components (health bars, ability cooldowns, dialogue bubbles)
- [x] Add results screen

### Phase 6: Testing
- [x] Test with various character names
- [x] Tune combat balance
- [x] Optimize API calls and caching

## Key Data Models

```typescript
interface Character {
  id: string;
  name: string;
  sprite: SpriteData;
  stats: { attack, defense, speed, agility, special };
  abilities: Ability[];
  currentHealth: number;
  maxHealth: number;
  position: Vector2;
  state: 'idle' | 'walking' | 'attacking' | 'hit_stun' | 'blocking' | 'dead';
  isAIControlled: boolean;
  personality: string;  // For dialogue
  combatStyle: string;  // aggressive, defensive, balanced
}

interface Ability {
  name: string;
  type: 'melee_attack' | 'ranged_attack' | 'area_of_effect' | 'buff' | 'heal';
  damage: number;
  range: number;
  cooldown: number;
  castTime: number;
  hitbox: { width, height, offsetX, offsetY };
  effects: AbilityEffect[];
}
```

## OpenRouter Models
| Use Case | Model | ID | Cost |
|----------|-------|-----|------|
| Character Generation | Gemini 2.0 Flash | `google/gemini-2.0-flash-001` | ~$0.002/char |
| Sprite Generation | Gemini 2.0 Flash | `google/gemini-2.0-flash-exp:free` | Free |
| AI Decisions | Gemma 3 12B | `google/gemma-3-12b-it:free` | Free |
| Dialogue | Gemma 3 12B | `google/gemma-3-12b-it:free` | Free |

## Potential Challenges
| Challenge | Mitigation |
|-----------|------------|
| LLM latency causes choppy AI | Decision buffering + heuristic fallbacks + stat bonuses |
| Inconsistent sprite quality | Detailed prompts + procedural animation + template fallback |
| Unbalanced abilities | Stat normalization + post-generation validation |

</details>

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Acknowledgments

- Built with [Phaser 3](https://phaser.io/)
- AI powered by [OpenRouter](https://openrouter.ai/)
- Inspired by classic 2D fighters
