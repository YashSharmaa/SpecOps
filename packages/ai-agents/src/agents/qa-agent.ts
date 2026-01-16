import { BaseAgent } from './base-agent';
import { AgentResult } from '../types';
import { QA_AGENT_PROMPT } from '../prompts/qa';

export class QAAgent extends BaseAgent {
  protected getSystemPrompt(): string {
    return this.config.systemPrompt || QA_AGENT_PROMPT;
  }

  async execute(input: {
    masterSpec: string;
    architectureDoc?: string;
    engineeringPlan?: string;
  }): Promise<AgentResult> {
    try {
      let prompt = `Create a comprehensive Test Plan and QA Strategy based on the following:\n\n## Software Requirements:\n${input.masterSpec}`;

      if (input.architectureDoc) {
        prompt += `\n\n## Architecture:\n${input.architectureDoc}`;
      }

      if (input.engineeringPlan) {
        prompt += `\n\n## Engineering Plan:\n${input.engineeringPlan}`;
      }

      const response = await this.callLLM(prompt);

      return {
        success: true,
        content: response,
        metadata: {
          documentType: 'qa',
          testCaseCount: this.countTestCases(response),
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

  private countTestCases(content: string): number {
    const tcRegex = /TC-\d+/g;
    const matches = content.match(tcRegex);
    return matches ? new Set(matches).size : 0;
  }
}
