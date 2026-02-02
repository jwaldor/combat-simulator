import { OPENROUTER_BASE_URL } from '../config/llm.config';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
}

interface OpenRouterResponse {
  id: string;
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export class OpenRouterService {
  private apiKey: string;
  private baseUrl: string = OPENROUTER_BASE_URL;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async chat(
    model: string,
    messages: ChatMessage[],
    options: {
      temperature?: number;
      maxTokens?: number;
      timeout?: number;
    } = {}
  ): Promise<string> {
    const { temperature = 0.7, maxTokens = 1024, timeout = 30000 } = options;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'Combat Simulator',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
          max_tokens: maxTokens,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
      }

      const data: OpenRouterResponse = await response.json();
      return data.choices[0]?.message?.content || '';
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Request timed out');
      }
      throw error;
    }
  }

  async generateImage(
    model: string,
    prompt: string,
    options: {
      timeout?: number;
    } = {}
  ): Promise<string> {
    const { timeout = 60000 } = options;
    const requestId = `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    // For Gemini image generation, we use the chat endpoint with image generation capability
    const messages: ChatMessage[] = [
      {
        role: 'user',
        content: prompt,
      },
    ];

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      console.debug('[OpenRouter] image request start', { requestId, model, timeout });
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': window.location.origin,
          'X-Title': 'Combat Simulator',
        },
        body: JSON.stringify({
          model,
          messages,
          max_tokens: 4096,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.warn('[OpenRouter] image request failed', {
          requestId,
          status: response.status,
          statusText: response.statusText,
        });
        throw new Error(`OpenRouter API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();

      // The response may contain base64 image data or a URL
      const content = data.choices[0]?.message?.content;
      console.debug('[OpenRouter] image response received', {
        requestId,
        contentType: typeof content,
        contentLength: content ? String(content).length : 0,
      });

      // Check if it's a data URL or base64
      if (content && (content.startsWith('data:image') || content.includes('base64'))) {
        return content;
      }

      // If the model returns a description instead of an image, return empty
      // and the caller will use fallback
      return content || '';
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        console.warn('[OpenRouter] image request timeout', { requestId });
        throw new Error('Image generation timed out');
      }
      console.warn('[OpenRouter] image request error', { requestId, error });
      throw error;
    }
  }

  // Helper to parse JSON from potentially messy LLM output
  static parseJSON<T>(text: string): T | null {
    try {
      // Try direct parse first
      return JSON.parse(text);
    } catch {
      // Try to extract JSON from markdown code blocks
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonMatch) {
        try {
          return JSON.parse(jsonMatch[1].trim());
        } catch {
          // Fall through
        }
      }

      // Try to find JSON object in text
      const objectMatch = text.match(/\{[\s\S]*\}/);
      if (objectMatch) {
        try {
          return JSON.parse(objectMatch[0]);
        } catch {
          // Fall through
        }
      }

      return null;
    }
  }
}

// Singleton instance - API key will be set by the user
let instance: OpenRouterService | null = null;

export function getOpenRouterService(): OpenRouterService {
  if (!instance) {
    throw new Error('OpenRouterService not initialized. Call initOpenRouterService first.');
  }
  return instance;
}

export function initOpenRouterService(apiKey: string): OpenRouterService {
  instance = new OpenRouterService(apiKey);
  return instance;
}
