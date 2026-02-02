import { MODELS, PROMPTS } from '../config/llm.config';
import { COMBAT_CONFIG, ABILITY_DEFAULTS, AI_BONUSES } from '../config/combat.config';
import { getOpenRouterService, OpenRouterService } from './OpenRouterService';
import type { CharacterData, CharacterGenerationResponse, Ability, AbilityType, Stats } from '../models';

export class CharacterGenerationService {
  private openRouter: OpenRouterService;

  constructor() {
    this.openRouter = getOpenRouterService();
  }

  async generateCharacter(name: string, isAI: boolean = false): Promise<CharacterData> {
    const prompt = PROMPTS.CHARACTER_GENERATION.replace('{{name}}', name);

    try {
      const response = await this.openRouter.chat(
        MODELS.CHARACTER_GENERATION,
        [{ role: 'user', content: prompt }],
        { temperature: 0.8, maxTokens: 1024 }
      );

      const parsed = OpenRouterService.parseJSON<CharacterGenerationResponse>(response);

      if (!parsed) {
        console.warn('Failed to parse character generation response, using fallback');
        return this.generateFallbackCharacter(name, isAI);
      }

      return this.createCharacterFromResponse(name, parsed, isAI);
    } catch (error) {
      console.error('Character generation failed:', error);
      return this.generateFallbackCharacter(name, isAI);
    }
  }

  private createCharacterFromResponse(
    name: string,
    response: CharacterGenerationResponse,
    isAI: boolean
  ): CharacterData {
    // Normalize stats to be within bounds
    const stats = this.normalizeStats(response.stats);

    // Apply AI bonuses if applicable
    const maxHealth = this.calculateMaxHealth(stats, isAI);

    // Convert abilities to full format
    const abilities = this.processAbilities(response.abilities, isAI);

    return {
      id: this.generateId(),
      name,
      visualDescription: response.visualDescription || `A warrior named ${name}`,
      personality: response.personality || 'A fierce competitor',
      combatStyle: response.combatStyle || 'balanced',
      stats: isAI ? this.applyAIStatBonuses(stats) : stats,
      abilities,
      maxHealth,
    };
  }

  private normalizeStats(stats: Stats): Stats {
    const clamp = (val: number) =>
      Math.max(COMBAT_CONFIG.MIN_STAT, Math.min(COMBAT_CONFIG.MAX_STAT, Math.round(val)));

    return {
      attack: clamp(stats.attack || 5),
      defense: clamp(stats.defense || 5),
      speed: clamp(stats.speed || 5),
      agility: clamp(stats.agility || 5),
      special: clamp(stats.special || 5),
    };
  }

  private applyAIStatBonuses(stats: Stats): Stats {
    return {
      attack: Math.round(stats.attack * AI_BONUSES.DAMAGE_MULTIPLIER),
      defense: Math.round(stats.defense * AI_BONUSES.DEFENSE_MULTIPLIER),
      speed: stats.speed,
      agility: stats.agility,
      special: stats.special,
    };
  }

  private calculateMaxHealth(stats: Stats, isAI: boolean): number {
    const baseHealth = COMBAT_CONFIG.BASE_HEALTH + (stats.defense * 10);
    return Math.round(baseHealth * (isAI ? AI_BONUSES.HEALTH_MULTIPLIER : 1));
  }

  private processAbilities(
    rawAbilities: CharacterGenerationResponse['abilities'],
    isAI: boolean
  ): Ability[] {
    return rawAbilities.slice(0, 4).map((raw, index) => {
      const defaults = ABILITY_DEFAULTS[raw.type] || ABILITY_DEFAULTS.melee_attack;
      const cooldown = defaults.cooldown * (isAI ? AI_BONUSES.COOLDOWN_MULTIPLIER : 1);

      return {
        name: raw.name,
        type: raw.type,
        damage: Math.max(5, Math.min(50, raw.damage || 15)),
        range: defaults.range,
        cooldown,
        currentCooldown: 0,
        castTime: defaults.castTime,
        hitbox: this.getHitboxForType(raw.type),
        effects: this.getEffectsForType(raw.type, raw.damage || 15),
        description: raw.description || `Ability ${index + 1}`,
      };
    });
  }

  private getHitboxForType(type: AbilityType): Ability['hitbox'] {
    switch (type) {
      case 'melee_attack':
        return { width: 50, height: 40, offsetX: 30, offsetY: 0 };
      case 'ranged_attack':
        return { width: 20, height: 20, offsetX: 0, offsetY: 0 };
      case 'area_of_effect':
        return { width: 100, height: 80, offsetX: 0, offsetY: 0 };
      case 'buff':
      case 'heal':
        return { width: 0, height: 0, offsetX: 0, offsetY: 0 };
      default:
        return { width: 40, height: 40, offsetX: 20, offsetY: 0 };
    }
  }

  private getEffectsForType(type: AbilityType, damage: number): Ability['effects'] {
    switch (type) {
      case 'melee_attack':
        return [
          { type: 'damage', value: damage },
          { type: 'knockback', value: 150 },
        ];
      case 'ranged_attack':
        return [{ type: 'damage', value: damage }];
      case 'area_of_effect':
        return [
          { type: 'damage', value: damage * 0.7 },
          { type: 'stun', value: 0, duration: 500 },
        ];
      case 'buff':
        return [{ type: 'buff', value: 1.2, duration: 5000 }];
      case 'heal':
        return [{ type: 'heal', value: damage * 2 }];
      default:
        return [{ type: 'damage', value: damage }];
    }
  }

  private generateFallbackCharacter(name: string, isAI: boolean): CharacterData {
    const stats: Stats = {
      attack: 5 + Math.floor(Math.random() * 3),
      defense: 5 + Math.floor(Math.random() * 3),
      speed: 5 + Math.floor(Math.random() * 3),
      agility: 5 + Math.floor(Math.random() * 3),
      special: 5 + Math.floor(Math.random() * 3),
    };

    const abilities: Ability[] = [
      {
        name: 'Quick Strike',
        type: 'melee_attack',
        damage: 15,
        range: 60,
        cooldown: isAI ? 900 : 1000,
        currentCooldown: 0,
        castTime: 200,
        hitbox: { width: 50, height: 40, offsetX: 30, offsetY: 0 },
        effects: [{ type: 'damage', value: 15 }, { type: 'knockback', value: 100 }],
        description: 'A quick melee attack',
      },
      {
        name: 'Power Slam',
        type: 'melee_attack',
        damage: 30,
        range: 70,
        cooldown: isAI ? 2700 : 3000,
        currentCooldown: 0,
        castTime: 400,
        hitbox: { width: 60, height: 50, offsetX: 35, offsetY: 0 },
        effects: [{ type: 'damage', value: 30 }, { type: 'knockback', value: 250 }],
        description: 'A powerful overhead attack',
      },
      {
        name: 'Energy Blast',
        type: 'ranged_attack',
        damage: 20,
        range: 300,
        cooldown: isAI ? 1800 : 2000,
        currentCooldown: 0,
        castTime: 350,
        hitbox: { width: 25, height: 25, offsetX: 0, offsetY: 0 },
        effects: [{ type: 'damage', value: 20 }],
        description: 'A ranged energy projectile',
      },
    ];

    return {
      id: this.generateId(),
      name,
      visualDescription: `A mysterious warrior named ${name} with glowing eyes and battle-worn armor`,
      personality: 'A determined fighter who never backs down',
      combatStyle: 'balanced',
      stats: isAI ? this.applyAIStatBonuses(stats) : stats,
      abilities,
      maxHealth: this.calculateMaxHealth(stats, isAI),
    };
  }

  private generateId(): string {
    return `char_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
