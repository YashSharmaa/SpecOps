import { ChatCompletionRequest, ChatCompletionResponse } from '../types';

/**
 * Abstract base class for LLM providers
 */
export abstract class BaseLLMProvider {
  protected config: any;

  constructor(config: any) {
    this.config = config;
  }

  /**
   * Send a chat completion request
   */
  abstract chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse>;

  /**
   * Stream a chat completion
   */
  abstract streamChat(
    request: ChatCompletionRequest
  ): AsyncGenerator<string, void, unknown>;

  /**
   * Generate embeddings for text
   */
  abstract embed(text: string | string[]): Promise<number[][]>;

  /**
   * Get model information
   */
  abstract getModelInfo(): {
    provider: string;
    model: string;
    maxTokens: number;
  };

  /**
   * Calculate cost for usage
   */
  protected calculateCost(_promptTokens: number, _completionTokens: number): number {
    // Override in subclasses with provider-specific pricing
    return 0;
  }
}
