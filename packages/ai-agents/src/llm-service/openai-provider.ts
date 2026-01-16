import OpenAI from 'openai';
import { BaseLLMProvider } from './base-provider';
import { ChatCompletionRequest, ChatCompletionResponse } from '../types';

/**
 * OpenAI GPT provider
 */
export class OpenAIProvider extends BaseLLMProvider {
  private client: OpenAI;
  private modelName: string;

  constructor(config: { apiKey: string; modelName?: string; temperature?: number; maxTokens?: number }) {
    super(config);
    this.client = new OpenAI({ apiKey: config.apiKey });
    this.modelName = config.modelName || 'gpt-4-turbo-preview';
  }

  async chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    try {
      const completion = await this.client.chat.completions.create({
        model: this.modelName,
        messages: request.messages as any,
        temperature: request.temperature ?? this.config.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? this.config.maxTokens,
        functions: request.functions,
      });

      const choice = completion.choices[0];

      return {
        content: choice.message.content || '',
        role: choice.message.role,
        functionCall: choice.message.function_call,
        usage: {
          promptTokens: completion.usage?.prompt_tokens || 0,
          completionTokens: completion.usage?.completion_tokens || 0,
          totalTokens: completion.usage?.total_tokens || 0,
        },
      };
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw new Error(`OpenAI request failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async *streamChat(request: ChatCompletionRequest): AsyncGenerator<string, void, unknown> {
    try {
      const stream = await this.client.chat.completions.create({
        model: this.modelName,
        messages: request.messages as any,
        temperature: request.temperature ?? this.config.temperature ?? 0.7,
        max_tokens: request.maxTokens ?? this.config.maxTokens,
        stream: true,
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          yield content;
        }
      }
    } catch (error) {
      console.error('OpenAI streaming error:', error);
      throw new Error(`OpenAI streaming failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async embed(text: string | string[]): Promise<number[][]> {
    try {
      const input = Array.isArray(text) ? text : [text];

      const response = await this.client.embeddings.create({
        model: 'text-embedding-3-small',
        input,
      });

      return response.data.map((d) => d.embedding);
    } catch (error) {
      console.error('OpenAI embedding error:', error);
      throw new Error(`Embedding failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  getModelInfo() {
    return {
      provider: 'openai',
      model: this.modelName,
      maxTokens: this.config.maxTokens || 4096,
    };
  }

  protected calculateCost(promptTokens: number, completionTokens: number): number {
    // GPT-4 Turbo pricing (as of Jan 2025)
    const promptCostPer1K = 0.01; // $0.01 per 1K prompt tokens
    const completionCostPer1K = 0.03; // $0.03 per 1K completion tokens

    const promptCost = (promptTokens / 1000) * promptCostPer1K;
    const completionCost = (completionTokens / 1000) * completionCostPer1K;

    return promptCost + completionCost;
  }
}
