import { MODELS, PROMPTS } from '../config/llm.config';
import { getOpenRouterService, OpenRouterService } from './OpenRouterService';
import type { SpriteData } from '../models';
import { SpriteSheetGenerator } from '../utils/SpriteSheetGenerator';

export class ImageGenerationService {
  private openRouter: OpenRouterService;
  private spriteSheetGenerator: SpriteSheetGenerator;

  constructor() {
    this.openRouter = getOpenRouterService();
    this.spriteSheetGenerator = new SpriteSheetGenerator();
  }

  async generateSprite(characterName: string, visualDescription: string): Promise<SpriteData> {
    const prompt = PROMPTS.SPRITE_GENERATION.replace('{{description}}', visualDescription);
    console.debug('[ImageGeneration] generateSprite', {
      characterName,
      descriptionLength: visualDescription.length,
      model: MODELS.SPRITE_GENERATION,
    });

    try {
      const imageData = await this.openRouter.generateImage(
        MODELS.SPRITE_GENERATION,
        prompt,
        { timeout: 60000 }
      );

      // If we got valid image data, process it
      if (imageData && imageData.startsWith('data:image')) {
        console.debug('[ImageGeneration] image data received', {
          characterName,
          dataLength: imageData.length,
        });
        return await this.spriteSheetGenerator.generateFromImage(characterName, imageData);
      }

      // Fallback to procedural sprite
      console.warn('[ImageGeneration] invalid image data, using procedural sprite', {
        characterName,
        dataPreview: imageData ? imageData.slice(0, 120) : '',
      });
      return this.spriteSheetGenerator.generateProceduralSprite(characterName, visualDescription);
    } catch (error) {
      console.error('[ImageGeneration] sprite generation failed, using procedural sprite', error);
      return this.spriteSheetGenerator.generateProceduralSprite(characterName, visualDescription);
    }
  }
}
