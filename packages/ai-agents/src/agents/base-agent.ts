import { BaseLLMProvider } from '../llm-service/base-provider';
import { createLLMProvider } from '../llm-service/factory';
import { AgentConfig, Message, AgentResult } from '../types';

/**
 * Base class for all AI agents
 */
export abstract class BaseAgent {
  protected llm: BaseLLMProvider;
  protected config: AgentConfig;
  protected usage: { tokens: number; cost: number } = { tokens: 0, cost: 0 };

  constructor(config: AgentConfig) {
    this.config = config;
    this.llm = createLLMProvider(config);
  }

  /**
   * Get the system prompt for this agent
   */
  protected abstract getSystemPrompt(): string;

  /**
   * Main execution method - to be implemented by each agent
   */
  abstract execute(input: any): Promise<AgentResult>;

  /**
   * Get accumulated usage statistics
   */
  public getUsage() {
    return this.usage;
  }

  /**
   * Helper method to call LLM with system prompt and track usage
   */
  protected async callLLM(userMessage: string, conversationHistory?: Message[]): Promise<string> {
    const messages: Message[] = [
      { role: 'system', content: this.getSystemPrompt() },
      ...(conversationHistory || []),
      { role: 'user', content: userMessage },
    ];

    const response = await this.llm.chat({ messages });

    // Track token usage
    if (response.usage) {
      this.usage.tokens += response.usage.totalTokens;
      // Calculate cost (providers have calculateCost method)
      const cost = (this.llm as any).calculateCost?.(
        response.usage.promptTokens,
        response.usage.completionTokens
      ) || 0;
      this.usage.cost += cost;
    }

    return response.content;
  }

  /**
   * Stream response from LLM
   */
  protected async *streamLLM(userMessage: string, conversationHistory?: Message[]): AsyncGenerator<string> {
    const messages: Message[] = [
      { role: 'system', content: this.getSystemPrompt() },
      ...(conversationHistory || []),
      { role: 'user', content: userMessage },
    ];

    for await (const chunk of this.llm.streamChat({ messages })) {
      yield chunk;
    }
  }

  /**
   * Extract structured data from LLM response using JSON
   */
  protected async extractStructuredData<T>(prompt: string): Promise<T> {
    const response = await this.callLLM(
      `${prompt}\n\nReturn ONLY valid JSON, no other text.`
    );

    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || response.match(/```\n([\s\S]*?)\n```/);
      const jsonStr = jsonMatch ? jsonMatch[1] : response;

      return JSON.parse(jsonStr.trim());
    } catch (error) {
      console.error('Failed to parse JSON:', response);
      throw new Error('LLM did not return valid JSON');
    }
  }
}
