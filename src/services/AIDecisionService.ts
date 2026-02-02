import { MODELS, PROMPTS } from '../config/llm.config';
import { AI_CONFIG } from '../config/combat.config';
import { getOpenRouterService, OpenRouterService } from './OpenRouterService';
import type { Character, AIDecision, AIAction } from '../models';

export class AIDecisionService {
  private openRouter: OpenRouterService;
  private pendingDecisions: Map<string, Promise<AIDecision>> = new Map();
  private lastDecisions: Map<string, AIDecision> = new Map();

  constructor() {
    this.openRouter = getOpenRouterService();
  }

  async getDecision(character: Character, opponent: Character): Promise<AIAction> {
    const characterId = character.id;

    // Check if we have a pending decision
    const pending = this.pendingDecisions.get(characterId);
    if (pending) {
      // Use last decision while waiting
      const lastDecision = this.lastDecisions.get(characterId);
      if (lastDecision && Date.now() - lastDecision.timestamp < AI_CONFIG.DECISION_INTERVAL) {
        return lastDecision.action;
      }
      // Fall back to heuristic
      return this.getHeuristicDecision(character, opponent);
    }

    // Start a new decision request
    const decisionPromise = this.requestLLMDecision(character, opponent);
    this.pendingDecisions.set(characterId, decisionPromise);

    try {
      const decision = await Promise.race([
        decisionPromise,
        this.createTimeoutPromise(AI_CONFIG.DECISION_TIMEOUT),
      ]);

      if (decision) {
        this.lastDecisions.set(characterId, decision);
        return decision.action;
      }
    } catch (error) {
      console.warn('AI decision timeout, using heuristic');
    } finally {
      this.pendingDecisions.delete(characterId);
    }

    return this.getHeuristicDecision(character, opponent);
  }

  private async requestLLMDecision(character: Character, opponent: Character): Promise<AIDecision> {
    const distance = Math.abs(character.position.x - opponent.position.x);
    const abilitiesInfo = character.abilities
      .map((a, i) => `ability_${i}: ${a.name} (${a.type}, dmg:${a.damage}, cd:${a.currentCooldown > 0 ? 'cooling' : 'ready'})`)
      .join(', ');

    const prompt = PROMPTS.AI_DECISION
      .replace('{{name}}', character.name)
      .replace('{{health}}', character.currentHealth.toString())
      .replace('{{maxHealth}}', character.maxHealth.toString())
      .replace('{{position}}', `x:${Math.round(character.position.x)}`)
      .replace('{{combatStyle}}', character.combatStyle)
      .replace('{{abilities}}', abilitiesInfo)
      .replace('{{state}}', character.state)
      .replace('{{opponentHealth}}', opponent.currentHealth.toString())
      .replace('{{opponentMaxHealth}}', opponent.maxHealth.toString())
      .replace('{{opponentPosition}}', `x:${Math.round(opponent.position.x)}`)
      .replace('{{distance}}', Math.round(distance).toString())
      .replace('{{opponentState}}', opponent.state);

    try {
      const response = await this.openRouter.chat(
        MODELS.AI_DECISIONS,
        [{ role: 'user', content: prompt }],
        { temperature: 0.5, maxTokens: 20, timeout: AI_CONFIG.DECISION_TIMEOUT }
      );

      const action = this.parseAction(response.trim().toLowerCase());

      return {
        action,
        timestamp: Date.now(),
        confidence: 1,
      };
    } catch (error) {
      throw error;
    }
  }

  private parseAction(response: string): AIAction {
    const validActions: AIAction[] = [
      'move_left', 'move_right', 'jump', 'attack', 'block',
      'ability_0', 'ability_1', 'ability_2', 'ability_3', 'idle'
    ];

    // Clean up response
    const cleaned = response.replace(/[^a-z0-9_]/g, '');

    // Check for exact match
    if (validActions.includes(cleaned as AIAction)) {
      return cleaned as AIAction;
    }

    // Check for partial matches
    for (const action of validActions) {
      if (cleaned.includes(action.replace('_', ''))) {
        return action;
      }
    }

    // Default fallback
    return 'idle';
  }

  private createTimeoutPromise(ms: number): Promise<null> {
    return new Promise((resolve) => setTimeout(() => resolve(null), ms));
  }

  getHeuristicDecision(character: Character, opponent: Character): AIAction {
    const distance = Math.abs(character.position.x - opponent.position.x);
    const healthRatio = character.currentHealth / character.maxHealth;
    const opponentHealthRatio = opponent.currentHealth / opponent.maxHealth;

    // Check for available abilities
    const readyAbilities = character.abilities
      .map((a, i) => ({ ability: a, index: i }))
      .filter(({ ability }) => ability.currentCooldown <= 0);

    // If opponent is attacking and we're in range, consider blocking
    if (opponent.state === 'attacking' && distance < 100 && Math.random() < 0.4) {
      return 'block';
    }

    // If we're low on health, play defensive
    if (healthRatio < 0.3) {
      if (distance < 80) {
        return Math.random() < 0.5 ? 'block' : (character.position.x < opponent.position.x ? 'move_left' : 'move_right');
      }
      // Look for heal ability
      const healAbility = readyAbilities.find(({ ability }) => ability.type === 'heal');
      if (healAbility) {
        return `ability_${healAbility.index}` as AIAction;
      }
    }

    // Aggressive behavior based on combat style
    const aggressiveness = character.combatStyle === 'aggressive' ? 0.7 :
                          character.combatStyle === 'defensive' ? 0.3 : 0.5;

    // In melee range
    if (distance < 70) {
      if (Math.random() < aggressiveness) {
        // Attack or use melee ability
        const meleeAbility = readyAbilities.find(({ ability }) => ability.type === 'melee_attack');
        if (meleeAbility && Math.random() < 0.6) {
          return `ability_${meleeAbility.index}` as AIAction;
        }
        return 'attack';
      } else {
        // Back off or block
        return Math.random() < 0.5 ? 'block' : (character.position.x < opponent.position.x ? 'move_left' : 'move_right');
      }
    }

    // Medium range
    if (distance < 200) {
      // Try ranged attack
      const rangedAbility = readyAbilities.find(({ ability }) => ability.type === 'ranged_attack');
      if (rangedAbility && Math.random() < 0.5) {
        return `ability_${rangedAbility.index}` as AIAction;
      }

      // Close in or maintain distance
      if (Math.random() < aggressiveness) {
        return character.position.x < opponent.position.x ? 'move_right' : 'move_left';
      }
    }

    // Far range - approach
    if (distance > 200) {
      // Jump occasionally for variety
      if (Math.random() < 0.1) {
        return 'jump';
      }
      return character.position.x < opponent.position.x ? 'move_right' : 'move_left';
    }

    // Default - approach opponent
    return character.position.x < opponent.position.x ? 'move_right' : 'move_left';
  }

  // Generate trash talk dialogue
  async generateDialogue(character: Character, opponent: Character, lastAction: string): Promise<string | null> {
    if (Math.random() > AI_CONFIG.DIALOGUE_CHANCE) {
      return null;
    }

    const prompt = PROMPTS.DIALOGUE
      .replace('{{name}}', character.name)
      .replace('{{personality}}', character.personality)
      .replace('{{health}}', Math.round((character.currentHealth / character.maxHealth) * 100).toString())
      .replace('{{opponentHealth}}', Math.round((opponent.currentHealth / opponent.maxHealth) * 100).toString())
      .replace('{{lastAction}}', lastAction)
      .replace('{{opponentLastAction}}', opponent.lastAction || 'nothing');

    try {
      const response = await this.openRouter.chat(
        MODELS.DIALOGUE,
        [{ role: 'user', content: prompt }],
        { temperature: 0.9, maxTokens: 30, timeout: 3000 }
      );

      // Clean up response
      let dialogue = response.trim();
      // Remove quotes if present
      dialogue = dialogue.replace(/^["']|["']$/g, '');
      // Truncate if too long
      if (dialogue.length > 50) {
        dialogue = dialogue.substring(0, 47) + '...';
      }

      return dialogue;
    } catch (error) {
      console.warn('Dialogue generation failed');
      return null;
    }
  }
}
