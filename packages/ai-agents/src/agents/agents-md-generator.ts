import { BaseAgent } from './base-agent';
import { AgentResult } from '../types';
import { AGENTS_MD_GENERATOR_PROMPT } from '../prompts/agents-md-generator';

export class AgentsMdGenerator extends BaseAgent {
  protected getSystemPrompt(): string {
    return this.config.systemPrompt || AGENTS_MD_GENERATOR_PROMPT;
  }

  async execute(input: {
    masterSpec: string;
    architectureDoc?: string;
    engineeringPlan?: string;
  }): Promise<AgentResult> {
    try {
      const prompt = `Generate an AGENTS.md file based on:\n\n## Requirements:\n${input.masterSpec}\n\n## Architecture:\n${input.architectureDoc || 'Not provided'}\n\n## Engineering Plan:\n${input.engineeringPlan || 'Not provided'}`;

      const response = await this.callLLM(prompt);

      return {
        success: true,
        content: response,
        metadata: {
          documentType: 'agents_md',
        },
      };
    } catch (error) {
      return {
        success: false,
        content: '',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
