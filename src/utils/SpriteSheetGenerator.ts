import type { SpriteData } from '../models';

const SPRITE_SIZE = 64;
const SHEET_COLS = 8;
const SHEET_ROWS = 6;

export class SpriteSheetGenerator {
  private hashString(input: string): number {
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      hash = input.charCodeAt(i) + ((hash << 5) - hash);
      hash |= 0;
    }
    return hash;
  }

  private seededRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  private deriveStyle(name: string, description: string): ProceduralStyle {
    const text = `${name} ${description}`.toLowerCase();
    const seed = this.hashString(text);
    const rnd = this.seededRandom(seed);
    const pick = <T,>(items: T[]): T => items[Math.floor(rnd() * items.length)];
    const randInt = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;

    const archetype =
      text.includes('robot') || text.includes('cyborg') || text.includes('android') || text.includes('mech')
        ? 'robot'
        : text.includes('undead') || text.includes('zombie') || text.includes('skeleton') || text.includes('ghost')
        ? 'undead'
        : text.includes('alien') || text.includes('extraterrestrial')
        ? 'alien'
        : text.includes('dragon') || text.includes('beast') || text.includes('wolf') || text.includes('tiger') || text.includes('lion')
        ? 'beast'
        : text.includes('mage') || text.includes('wizard') || text.includes('sorcerer')
        ? 'mage'
        : text.includes('ninja') || text.includes('assassin')
        ? 'ninja'
        : text.includes('samurai') || text.includes('knight') || text.includes('paladin')
        ? 'knight'
        : text.includes('pirate')
        ? 'pirate'
        : text.includes('cowboy') || text.includes('gunslinger')
        ? 'cowboy'
        : 'default';

    const baseStyle: ProceduralStyle = {
      headSize: randInt(2, 4),
      bodyWidth: randInt(3, 5),
      bodyHeight: randInt(4, 7),
      legLength: randInt(2, 4),
      armLength: randInt(2, 4),
      eyeType: pick(['double', 'double', 'single']),
      hair: pick(['short', 'spiky', 'mohawk', 'none']),
      accessory: pick(['none', 'cape', 'shoulder', 'belt']),
      weapon: pick(['none', 'sword', 'staff', 'gun']),
      tail: rnd() > 0.8,
      paletteType: 'default',
      mask: false,
    };

    switch (archetype) {
      case 'robot':
        return { ...baseStyle, eyeType: 'visor', hair: 'helmet', weapon: pick(['none', 'gun']), paletteType: 'robot' };
      case 'undead':
        return { ...baseStyle, hair: pick(['none', 'short']), accessory: pick(['belt', 'none']), paletteType: 'undead' };
      case 'alien':
        return { ...baseStyle, headSize: randInt(3, 4), eyeType: 'single', paletteType: 'alien', tail: true };
      case 'beast':
        return { ...baseStyle, hair: 'horns', weapon: 'claws', tail: true, paletteType: 'beast' };
      case 'mage':
        return { ...baseStyle, hair: pick(['hood', 'short']), accessory: 'cape', weapon: 'staff', paletteType: 'mage' };
      case 'ninja':
        return { ...baseStyle, hair: 'hood', mask: true, accessory: 'belt', weapon: pick(['sword', 'none']), paletteType: 'ninja' };
      case 'knight':
        return { ...baseStyle, hair: 'helmet', accessory: 'shoulder', weapon: pick(['sword', 'none']), paletteType: 'knight' };
      case 'pirate':
        return { ...baseStyle, hair: pick(['short', 'mohawk']), accessory: 'belt', weapon: pick(['sword', 'gun']), paletteType: 'pirate' };
      case 'cowboy':
        return { ...baseStyle, hair: 'short', accessory: 'belt', weapon: 'gun', paletteType: 'cowboy' };
      default:
        return baseStyle;
    }
  }

  private applyPalette(colors: { primary: string; secondary: string; accent: string; skin: string }, style: ProceduralStyle) {
    switch (style.paletteType) {
      case 'robot':
        return { primary: '#3f4a59', secondary: '#58667a', accent: '#9fb3c8', skin: '#8a949f' };
      case 'undead':
        return { primary: '#4a5d50', secondary: '#3d4b3f', accent: '#a0c97a', skin: '#8fbf8a' };
      case 'alien':
        return { primary: '#4b3b7a', secondary: '#2e6f8a', accent: '#7ed6c2', skin: '#7ad9ff' };
      case 'beast':
        return { primary: '#6b4b2a', secondary: '#4a311c', accent: '#d4a25a', skin: '#c38b5f' };
      case 'mage':
        return { primary: '#3a2f6e', secondary: '#6a3fa0', accent: '#d5b3ff', skin: colors.skin };
      case 'ninja':
        return { primary: '#1f2430', secondary: '#2d3644', accent: '#6bb2ff', skin: colors.skin };
      case 'knight':
        return { primary: '#4a4f5c', secondary: '#7a7f8b', accent: '#c0c7d8', skin: colors.skin };
      case 'pirate':
        return { primary: '#5b3a2b', secondary: '#2f1f18', accent: '#d4a24a', skin: colors.skin };
      case 'cowboy':
        return { primary: '#5a3b2e', secondary: '#2b1f1b', accent: '#c28b4a', skin: colors.skin };
      default:
        return colors;
    }
  }
  async generateFromImage(characterName: string, imageData: string): Promise<SpriteData> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const spriteSheet = this.createAnimatedSpriteSheet(img);
          resolve({
            key: `sprite_${characterName.toLowerCase().replace(/\s+/g, '_')}`,
            texture: spriteSheet,
            frameWidth: SPRITE_SIZE,
            frameHeight: SPRITE_SIZE,
            animations: {
              idle: [0, 1, 2, 1],
              walk: [8, 9, 10, 11, 12, 13],
              attack: [16, 17, 18, 19, 20],
              hit: [24, 25, 26],
              block: [32, 33],
              jump: [40, 41, 42],
            },
          });
        } catch (error) {
          reject(error);
        }
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = imageData;
    });
  }

  private createAnimatedSpriteSheet(baseImage: HTMLImageElement): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = SPRITE_SIZE * SHEET_COLS;
    canvas.height = SPRITE_SIZE * SHEET_ROWS;
    const ctx = canvas.getContext('2d')!;

    // Scale and center the base image to SPRITE_SIZE
    const scale = Math.min(SPRITE_SIZE / baseImage.width, SPRITE_SIZE / baseImage.height);
    const scaledWidth = baseImage.width * scale;
    const scaledHeight = baseImage.height * scale;
    const offsetX = (SPRITE_SIZE - scaledWidth) / 2;
    const offsetY = (SPRITE_SIZE - scaledHeight) / 2;

    // Generate animation frames
    // Row 0: Idle animation (breathing effect)
    for (let i = 0; i < 4; i++) {
      const frameX = i * SPRITE_SIZE;
      const breathScale = 1 + Math.sin(i * Math.PI / 2) * 0.02;
      this.drawScaledFrame(ctx, baseImage, frameX, 0, offsetX, offsetY, scaledWidth, scaledHeight, breathScale);
    }

    // Row 1: Walk animation (bobbing + lean)
    for (let i = 0; i < 6; i++) {
      const frameX = i * SPRITE_SIZE;
      const bob = Math.sin(i * Math.PI / 3) * 3;
      const lean = Math.sin(i * Math.PI / 3) * 0.05;
      this.drawTransformedFrame(ctx, baseImage, frameX, SPRITE_SIZE, offsetX, offsetY + bob, scaledWidth, scaledHeight, lean);
    }

    // Row 2: Attack animation (wind up + strike + follow through)
    for (let i = 0; i < 5; i++) {
      const frameX = i * SPRITE_SIZE;
      let rotation = 0;
      let scaleX = 1;
      if (i === 0) rotation = -0.1; // Wind up
      else if (i === 1) rotation = -0.15;
      else if (i === 2) { rotation = 0.2; scaleX = 1.1; } // Strike
      else if (i === 3) rotation = 0.1;
      else rotation = 0;
      this.drawRotatedFrame(ctx, baseImage, frameX, SPRITE_SIZE * 2, offsetX, offsetY, scaledWidth * scaleX, scaledHeight, rotation);
    }

    // Row 3: Hit stun animation (flash + recoil)
    for (let i = 0; i < 3; i++) {
      const frameX = i * SPRITE_SIZE;
      const recoil = i === 1 ? -5 : 0;
      ctx.save();
      ctx.translate(frameX + SPRITE_SIZE / 2, SPRITE_SIZE * 3 + SPRITE_SIZE / 2);
      if (i === 1) {
        ctx.filter = 'brightness(2) saturate(0)'; // Flash white
      }
      ctx.drawImage(baseImage, -scaledWidth / 2 + recoil, -scaledHeight / 2 + offsetY, scaledWidth, scaledHeight);
      ctx.restore();
    }

    // Row 4: Block animation
    for (let i = 0; i < 2; i++) {
      const frameX = i * SPRITE_SIZE;
      const squish = i === 1 ? 0.9 : 1;
      this.drawScaledFrame(ctx, baseImage, frameX, SPRITE_SIZE * 4, offsetX, offsetY, scaledWidth * squish, scaledHeight, 1);
    }

    // Row 5: Jump animation
    for (let i = 0; i < 3; i++) {
      const frameX = i * SPRITE_SIZE;
      let rotation = 0;
      let yOffset = 0;
      if (i === 0) { rotation = -0.1; yOffset = 5; } // Crouch
      else if (i === 1) { rotation = 0; yOffset = -5; } // Rise
      else { rotation = 0.05; yOffset = 0; } // Fall
      this.drawRotatedFrame(ctx, baseImage, frameX, SPRITE_SIZE * 5, offsetX, offsetY + yOffset, scaledWidth, scaledHeight, rotation);
    }

    return canvas;
  }

  private drawScaledFrame(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    frameX: number,
    frameY: number,
    offsetX: number,
    offsetY: number,
    width: number,
    height: number,
    scale: number
  ): void {
    ctx.save();
    ctx.translate(frameX + SPRITE_SIZE / 2, frameY + SPRITE_SIZE / 2);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -width / 2, -height / 2 + offsetY - SPRITE_SIZE / 2 + height / 2, width, height);
    ctx.restore();
  }

  private drawTransformedFrame(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    frameX: number,
    frameY: number,
    offsetX: number,
    offsetY: number,
    width: number,
    height: number,
    skewX: number
  ): void {
    ctx.save();
    ctx.translate(frameX + SPRITE_SIZE / 2, frameY + SPRITE_SIZE / 2);
    ctx.transform(1, 0, skewX, 1, 0, 0);
    ctx.drawImage(img, -width / 2, -height / 2 + offsetY - SPRITE_SIZE / 2 + height / 2, width, height);
    ctx.restore();
  }

  private drawRotatedFrame(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    frameX: number,
    frameY: number,
    offsetX: number,
    offsetY: number,
    width: number,
    height: number,
    rotation: number
  ): void {
    ctx.save();
    ctx.translate(frameX + SPRITE_SIZE / 2, frameY + SPRITE_SIZE / 2);
    ctx.rotate(rotation);
    ctx.drawImage(img, -width / 2, -height / 2 + offsetY - SPRITE_SIZE / 2 + height / 2, width, height);
    ctx.restore();
  }

  generateProceduralSprite(characterName: string, description: string): SpriteData {
    const canvas = document.createElement('canvas');
    canvas.width = SPRITE_SIZE * SHEET_COLS;
    canvas.height = SPRITE_SIZE * SHEET_ROWS;
    const ctx = canvas.getContext('2d')!;

    const style = this.deriveStyle(characterName, description);
    const colors = this.applyPalette(this.generateColorsFromName(characterName), style);

    // Draw all animation frames
    this.drawProceduralAnimations(ctx, colors, style);

    return {
      key: `sprite_${characterName.toLowerCase().replace(/\s+/g, '_')}`,
      texture: canvas,
      frameWidth: SPRITE_SIZE,
      frameHeight: SPRITE_SIZE,
      animations: {
        idle: [0, 1, 2, 1],
        walk: [8, 9, 10, 11, 12, 13],
        attack: [16, 17, 18, 19, 20],
        hit: [24, 25, 26],
        block: [32, 33],
        jump: [40, 41, 42],
      },
    };
  }

  private generateColorsFromName(name: string): { primary: string; secondary: string; accent: string; skin: string } {
    // Generate consistent colors based on character name hash
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }

    const hue1 = Math.abs(hash % 360);
    const hue2 = (hue1 + 120) % 360;
    const hue3 = (hue1 + 240) % 360;

    return {
      primary: `hsl(${hue1}, 70%, 50%)`,
      secondary: `hsl(${hue2}, 60%, 40%)`,
      accent: `hsl(${hue3}, 80%, 60%)`,
      skin: `hsl(30, 50%, ${60 + (hash % 20)}%)`,
    };
  }

  private drawProceduralAnimations(
    ctx: CanvasRenderingContext2D,
    colors: ReturnType<typeof this.generateColorsFromName>,
    style: ProceduralStyle
  ): void {
    // Idle animation (row 0)
    for (let i = 0; i < 4; i++) {
      const breathOffset = Math.sin(i * Math.PI / 2) * 2;
      this.drawPixelCharacter(ctx, i * SPRITE_SIZE, 0, colors, style, 0, breathOffset, 1);
    }

    // Walk animation (row 1)
    for (let i = 0; i < 6; i++) {
      const walkPhase = i / 6;
      const bob = Math.sin(walkPhase * Math.PI * 2) * 3;
      const lean = Math.sin(walkPhase * Math.PI * 2) * 0.1;
      this.drawPixelCharacter(ctx, i * SPRITE_SIZE, SPRITE_SIZE, colors, style, lean, bob, 1, walkPhase);
    }

    // Attack animation (row 2)
    for (let i = 0; i < 5; i++) {
      const attackPhase = i / 4;
      let armExtend = 0;
      if (i < 2) armExtend = -0.2 + i * 0.1;
      else if (i === 2) armExtend = 0.8;
      else armExtend = 0.8 - (i - 2) * 0.4;
      this.drawPixelCharacter(ctx, i * SPRITE_SIZE, SPRITE_SIZE * 2, colors, style, 0, 0, 1, 0, armExtend);
    }

    // Hit stun (row 3)
    for (let i = 0; i < 3; i++) {
      const flash = i === 1;
      this.drawPixelCharacter(ctx, i * SPRITE_SIZE, SPRITE_SIZE * 3, colors, style, 0.1, 0, 1, 0, 0, flash);
    }

    // Block (row 4)
    for (let i = 0; i < 2; i++) {
      this.drawPixelCharacter(ctx, i * SPRITE_SIZE, SPRITE_SIZE * 4, colors, style, -0.05, 2, 0.95, 0, -0.5);
    }

    // Jump (row 5)
    for (let i = 0; i < 3; i++) {
      const jumpPhase = i / 2;
      const vertOffset = i === 0 ? 5 : i === 1 ? -5 : 0;
      this.drawPixelCharacter(ctx, i * SPRITE_SIZE, SPRITE_SIZE * 5, colors, style, 0, vertOffset, 1, 0, 0.3);
    }
  }

  private drawPixelCharacter(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    colors: ReturnType<typeof this.generateColorsFromName>,
    style: ProceduralStyle,
    lean: number = 0,
    vertOffset: number = 0,
    scale: number = 1,
    walkPhase: number = 0,
    armExtend: number = 0,
    flash: boolean = false
  ): void {
    ctx.save();
    ctx.translate(x + SPRITE_SIZE / 2, y + SPRITE_SIZE / 2 + vertOffset);
    ctx.rotate(lean);
    ctx.scale(scale, scale);

    const px = 4; // Pixel size
    const drawPixel = (px_x: number, px_y: number, color: string) => {
      ctx.fillStyle = flash ? '#ffffff' : color;
      ctx.fillRect(px_x * px - 24, px_y * px - 32, px, px);
    };

    const headHalf = Math.floor(style.headSize / 2);
    const headTop = -1;
    const headBottom = headTop + style.headSize - 1;
    for (let hx = -headHalf; hx <= headHalf; hx++) {
      for (let hy = headTop; hy <= headBottom; hy++) {
        drawPixel(hx, hy, colors.skin);
      }
    }

    // Hair / helmet / horns
    if (style.hair === 'spiky') {
      drawPixel(-1, headTop - 1, colors.secondary);
      drawPixel(0, headTop - 2, colors.secondary);
      drawPixel(1, headTop - 1, colors.secondary);
    } else if (style.hair === 'mohawk') {
      for (let hy = headTop - 2; hy <= headTop; hy++) {
        drawPixel(0, hy, colors.secondary);
      }
    } else if (style.hair === 'helmet') {
      for (let hx = -headHalf; hx <= headHalf; hx++) {
        drawPixel(hx, headTop, colors.secondary);
      }
    } else if (style.hair === 'hood') {
      for (let hx = -headHalf - 1; hx <= headHalf + 1; hx++) {
        drawPixel(hx, headTop, colors.secondary);
      }
    } else if (style.hair === 'horns') {
      drawPixel(-headHalf, headTop - 1, colors.accent);
      drawPixel(headHalf, headTop - 1, colors.accent);
    } else if (style.hair === 'short') {
      drawPixel(-1, headTop, colors.secondary);
      drawPixel(0, headTop, colors.secondary);
      drawPixel(1, headTop, colors.secondary);
    }

    // Eyes / visor
    if (style.eyeType === 'visor') {
      for (let hx = -headHalf; hx <= headHalf; hx++) {
        drawPixel(hx, headTop + 1, colors.accent);
      }
    } else if (style.eyeType === 'single') {
      drawPixel(0, headTop + 1, '#000000');
    } else {
      drawPixel(-1, headTop + 1, '#000000');
      drawPixel(1, headTop + 1, '#000000');
    }

    if (style.mask) {
      for (let hx = -headHalf; hx <= headHalf; hx++) {
        drawPixel(hx, headTop + 2, colors.secondary);
      }
    }

    const bodyTop = headBottom + 1;
    const bodyBottom = bodyTop + style.bodyHeight - 1;
    const bodyHalf = Math.floor(style.bodyWidth / 2);

    // Body
    for (let by = bodyTop; by <= bodyBottom; by++) {
      for (let bx = -bodyHalf; bx <= bodyHalf; bx++) {
        drawPixel(bx, by, colors.primary);
      }
    }

    // Accessories
    if (style.accessory === 'cape') {
      for (let by = bodyTop; by <= bodyBottom + 2; by++) {
        drawPixel(-bodyHalf - 1, by, colors.accent);
      }
    } else if (style.accessory === 'shoulder') {
      drawPixel(-bodyHalf - 1, bodyTop, colors.secondary);
      drawPixel(bodyHalf + 1, bodyTop, colors.secondary);
    } else if (style.accessory === 'belt') {
      for (let bx = -bodyHalf; bx <= bodyHalf; bx++) {
        drawPixel(bx, bodyBottom - 1, colors.secondary);
      }
    }

    // Arms
    const leftArmX = -bodyHalf - 1 + (armExtend < 0 ? armExtend * 2 : 0);
    const rightArmX = bodyHalf + 1 + (armExtend > 0 ? armExtend * 3 : 0);
    for (let ay = 0; ay < style.armLength; ay++) {
      drawPixel(leftArmX, bodyTop + 1 + ay, colors.skin);
      drawPixel(rightArmX, bodyTop + 1 + ay, colors.skin);
    }

    // Weapon
    if (style.weapon === 'sword') {
      drawPixel(rightArmX + 1, bodyTop + 2, colors.accent);
      drawPixel(rightArmX + 1, bodyTop + 3, colors.accent);
      drawPixel(rightArmX + 1, bodyTop + 4, colors.accent);
    } else if (style.weapon === 'staff') {
      for (let wy = 0; wy < style.armLength + 2; wy++) {
        drawPixel(rightArmX + 1, bodyTop + wy, colors.accent);
      }
    } else if (style.weapon === 'gun') {
      drawPixel(rightArmX + 1, bodyTop + 2, colors.accent);
      drawPixel(rightArmX + 2, bodyTop + 2, colors.accent);
    } else if (style.weapon === 'claws') {
      drawPixel(rightArmX + 1, bodyTop + 2, colors.accent);
      drawPixel(rightArmX + 1, bodyTop + 3, colors.accent);
      drawPixel(leftArmX - 1, bodyTop + 2, colors.accent);
      drawPixel(leftArmX - 1, bodyTop + 3, colors.accent);
    }

    // Legs with walk animation
    const legOffset = Math.sin(walkPhase * Math.PI * 2) * 2;
    const leftLegX = -1;
    const rightLegX = 0;
    for (let ly = 0; ly < style.legLength; ly++) {
      drawPixel(leftLegX, bodyBottom + 1 + ly + (legOffset > 0 ? legOffset : 0), colors.secondary);
      drawPixel(rightLegX, bodyBottom + 1 + ly + (legOffset < 0 ? -legOffset : 0), colors.secondary);
    }

    // Feet
    drawPixel(leftLegX - 1, bodyBottom + style.legLength + (legOffset > 0 ? legOffset : 0), colors.accent);
    drawPixel(rightLegX + 1, bodyBottom + style.legLength + (legOffset < 0 ? -legOffset : 0), colors.accent);

    if (style.tail) {
      drawPixel(-bodyHalf - 1, bodyBottom + 1, colors.accent);
      drawPixel(-bodyHalf - 2, bodyBottom + 2, colors.accent);
    }

    ctx.restore();
  }
}

interface ProceduralStyle {
  headSize: number;
  bodyWidth: number;
  bodyHeight: number;
  legLength: number;
  armLength: number;
  eyeType: 'single' | 'double' | 'visor';
  hair: 'none' | 'short' | 'spiky' | 'mohawk' | 'helmet' | 'hood' | 'horns';
  accessory: 'none' | 'cape' | 'shoulder' | 'belt';
  weapon: 'none' | 'sword' | 'staff' | 'gun' | 'claws';
  tail: boolean;
  paletteType:
    | 'default'
    | 'robot'
    | 'undead'
    | 'alien'
    | 'beast'
    | 'mage'
    | 'ninja'
    | 'knight'
    | 'pirate'
    | 'cowboy';
  mask: boolean;
}
