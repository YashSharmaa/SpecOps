import Anthropic from '@anthropic-ai/sdk';
import { BaseLLMProvider } from './base-provider';
import { ChatCompletionRequest, ChatCompletionResponse } from '../types';

/**
 * Anthropic Claude provider
 */
export class AnthropicProvider extends BaseLLMProvider {
  private client: Anthropic;
  private modelName: string;

  constructor(config: { apiKey: string; modelName?: string; temperature?: number; maxTokens?: number }) {
    super(config);
    this.client = new Anthropic({ apiKey: config.apiKey });
    this.modelName = config.modelName || 'claude-3-opus-20240229';
  }

  async chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    try {
      // Convert messages to Anthropic format
      const systemMessage = request.messages.find((m) => m.role === 'system');
      const conversationMessages = request.messages.filter((m) => m.role !== 'system');

      const response = await (this.client as any).messages.create({
        model: this.modelName,
        max_tokens: request.maxTokens ?? this.config.maxTokens ?? 4096,
        temperature: request.temperature ?? this.config.temperature ?? 0.7,
        system: systemMessage?.content,
        messages: conversationMessages.map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })),
      });

      const textContent = response.content.find((c: any) => c.type === 'text');

      return {
        content: textContent && textContent.type === 'text' ? textContent.text : '',
        role: 'assistant',
        usage: {
          promptTokens: response.usage.input_tokens,
          completionTokens: response.usage.output_tokens,
          totalTokens: response.usage.input_tokens + response.usage.output_tokens,
        },
      };
    } catch (error) {
      console.error('Anthropic API error:', error);
      throw new Error(`Anthropic request failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async *streamChat(request: ChatCompletionRequest): AsyncGenerator<string, void, unknown> {
    try {
      const systemMessage = request.messages.find((m) => m.role === 'system');
      const conversationMessages = request.messages.filter((m) => m.role !== 'system');

      const stream = await (this.client as any).messages.stream({
        model: this.modelName,
        max_tokens: request.maxTokens ?? this.config.maxTokens ?? 4096,
        temperature: request.temperature ?? this.config.temperature ?? 0.7,
        system: systemMessage?.content,
        messages: conversationMessages.map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })),
      });

      for await (const chunk of stream) {
        if (
          chunk.type === 'content_block_delta' &&
          chunk.delta.type === 'text_delta'
        ) {
          yield chunk.delta.text;
        }
      }
    } catch (error) {
      console.error('Anthropic streaming error:', error);
      throw new Error(`Anthropic streaming failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async embed(_text: string | string[]): Promise<number[][]> {
    // Anthropic doesn't have embeddings API
    // Fall back to Voyage AI or use OpenAI for embeddings
    throw new Error('Anthropic does not provide embeddings API. Use OpenAI or Voyage AI.');
  }

  getModelInfo() {
    return {
      provider: 'anthropic',
      model: this.modelName,
      maxTokens: this.config.maxTokens || 4096,
    };
  }

  protected calculateCost(promptTokens: number, completionTokens: number): number {
    // Claude 3 Opus pricing (as of Jan 2025)
    const promptCostPer1K = 0.015; // $0.015 per 1K input tokens
    const completionCostPer1K = 0.075; // $0.075 per 1K output tokens

    const promptCost = (promptTokens / 1000) * promptCostPer1K;
    const completionCost = (completionTokens / 1000) * completionCostPer1K;

    return promptCost + completionCost;
  }
}
