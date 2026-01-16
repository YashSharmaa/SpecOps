import { BaseLLMProvider } from './base-provider';
import { ChatCompletionRequest, ChatCompletionResponse } from '../types';

/**
 * Custom LLM Endpoint Provider
 * Supports any OpenAI-compatible API endpoint (LLaMA, Mistral, local models, etc.)
 */
export class CustomProvider extends BaseLLMProvider {
  private endpoint: string;
  private apiKey?: string;
  private modelName: string;

  constructor(config: {
    endpoint: string;
    apiKey?: string;
    modelName?: string;
    temperature?: number;
    maxTokens?: number;
    headers?: Record<string, string>;
  }) {
    super(config);
    this.endpoint = config.endpoint.replace(/\/$/, ''); // Remove trailing slash
    this.apiKey = config.apiKey;
    this.modelName = config.modelName || 'custom-model';
  }

  async chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...this.config.headers,
      };

      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
      }

      const response = await fetch(`${this.endpoint}/v1/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: this.modelName,
          messages: request.messages,
          temperature: request.temperature ?? this.config.temperature ?? 0.7,
          max_tokens: request.maxTokens ?? this.config.maxTokens,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const choice = data.choices?.[0];

      if (!choice) {
        throw new Error('No response from custom endpoint');
      }

      return {
        content: choice.message?.content || '',
        role: choice.message?.role || 'assistant',
        usage: {
          promptTokens: data.usage?.prompt_tokens || 0,
          completionTokens: data.usage?.completion_tokens || 0,
          totalTokens: data.usage?.total_tokens || 0,
        },
      };
    } catch (error) {
      console.error('Custom endpoint API error:', error);
      throw new Error(
        `Custom endpoint request failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async *streamChat(request: ChatCompletionRequest): AsyncGenerator<string, void, unknown> {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...this.config.headers,
      };

      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
      }

      const response = await fetch(`${this.endpoint}/v1/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: this.modelName,
          messages: request.messages,
          temperature: request.temperature ?? this.config.temperature ?? 0.7,
          max_tokens: request.maxTokens ?? this.config.maxTokens,
          stream: true,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body');
      }

      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter((line) => line.trim() !== '');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content;
              if (content) {
                yield content;
              }
            } catch (e) {
              console.error('Error parsing SSE data:', e);
            }
          }
        }
      }
    } catch (error) {
      console.error('Custom endpoint streaming error:', error);
      throw new Error(
        `Custom endpoint streaming failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async embed(text: string | string[]): Promise<number[][]> {
    try {
      const input = Array.isArray(text) ? text : [text];

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...this.config.headers,
      };

      if (this.apiKey) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
      }

      const response = await fetch(`${this.endpoint}/v1/embeddings`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: this.config.embeddingModel || this.modelName,
          input,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      return data.data.map((d: any) => d.embedding);
    } catch (error) {
      console.error('Custom endpoint embedding error:', error);
      throw new Error(
        `Embedding failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  getModelInfo() {
    return {
      provider: 'custom',
      model: this.modelName,
      maxTokens: this.config.maxTokens || 4096,
    };
  }

  protected calculateCost(_promptTokens: number, _completionTokens: number): number {
    // Custom endpoints may have different pricing
    // Return 0 by default, can be configured per deployment
    return 0;
  }
}
