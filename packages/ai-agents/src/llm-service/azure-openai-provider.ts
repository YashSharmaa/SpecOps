import { OpenAIClient, AzureKeyCredential } from '@azure/openai';
import { BaseLLMProvider } from './base-provider';
import { ChatCompletionRequest, ChatCompletionResponse } from '../types';

/**
 * Azure OpenAI provider
 */
export class AzureOpenAIProvider extends BaseLLMProvider {
  private client: OpenAIClient;
  private deploymentName: string;

  constructor(config: {
    apiKey: string;
    endpoint: string;
    deploymentName: string;
    temperature?: number;
    maxTokens?: number;
  }) {
    super(config);
    this.client = new OpenAIClient(config.endpoint, new AzureKeyCredential(config.apiKey));
    this.deploymentName = config.deploymentName;
  }

  async chat(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    try {
      const completion = await this.client.getChatCompletions(
        this.deploymentName,
        request.messages.map((m) => ({
          role: m.role as 'system' | 'user' | 'assistant',
          content: m.content,
        })),
        {
          temperature: request.temperature ?? this.config.temperature ?? 0.7,
          maxTokens: request.maxTokens ?? this.config.maxTokens,
        }
      );

      const choice = completion.choices[0];
      if (!choice) {
        throw new Error('No response from Azure OpenAI');
      }

      return {
        content: choice.message?.content || '',
        role: choice.message?.role || 'assistant',
        usage: {
          promptTokens: completion.usage?.promptTokens || 0,
          completionTokens: completion.usage?.completionTokens || 0,
          totalTokens: completion.usage?.totalTokens || 0,
        },
      };
    } catch (error) {
      console.error('Azure OpenAI API error:', error);
      throw new Error(
        `Azure OpenAI request failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async *streamChat(request: ChatCompletionRequest): AsyncGenerator<string, void, unknown> {
    try {
      const stream = await this.client.streamChatCompletions(
        this.deploymentName,
        request.messages.map((m) => ({
          role: m.role as 'system' | 'user' | 'assistant',
          content: m.content,
        })),
        {
          temperature: request.temperature ?? this.config.temperature ?? 0.7,
          maxTokens: request.maxTokens ?? this.config.maxTokens,
        }
      );

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          yield content;
        }
      }
    } catch (error) {
      console.error('Azure OpenAI streaming error:', error);
      throw new Error(
        `Azure OpenAI streaming failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  async embed(text: string | string[]): Promise<number[][]> {
    try {
      const input = Array.isArray(text) ? text : [text];

      const embeddings = await this.client.getEmbeddings(
        this.config.embeddingDeployment || this.deploymentName,
        input
      );

      return embeddings.data.map((d) => d.embedding);
    } catch (error) {
      console.error('Azure OpenAI embedding error:', error);
      throw new Error(
        `Embedding failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  getModelInfo() {
    return {
      provider: 'azure_openai',
      model: this.deploymentName,
      maxTokens: this.config.maxTokens || 4096,
    };
  }

  protected calculateCost(promptTokens: number, completionTokens: number): number {
    // Azure OpenAI pricing is similar to OpenAI
    const promptCostPer1K = 0.01;
    const completionCostPer1K = 0.03;

    const promptCost = (promptTokens / 1000) * promptCostPer1K;
    const completionCost = (completionTokens / 1000) * completionCostPer1K;

    return promptCost + completionCost;
  }
}
