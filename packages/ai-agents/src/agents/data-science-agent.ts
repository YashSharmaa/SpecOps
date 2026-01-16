import { BaseAgent } from './base-agent';
import { AgentResult } from '../types';

const DATA_SCIENCE_AGENT_PROMPT = `You are a Senior Data Scientist and ML Engineer with expertise in data systems, machine learning, and analytics.

Create comprehensive Data Science and ML Specifications including:
1. Data Requirements and Sources
2. Data Pipeline Architecture
3. Feature Engineering Strategy
4. Model Selection and Training
5. Evaluation Metrics
6. Deployment and Monitoring
7. A/B Testing Strategy
8. Data Privacy and Compliance

Only generate this document if the project involves data science or ML components.`;

export class DataScienceAgent extends BaseAgent {
  protected getSystemPrompt(): string {
    return this.config.systemPrompt || DATA_SCIENCE_AGENT_PROMPT;
  }

  async execute(input: { masterSpec: string }): Promise<AgentResult> {
    try {
      // First check if the project needs data science
      const checkPrompt = `Does this project require data science or machine learning components? Respond with YES or NO only.\n\n${input.masterSpec}`;
      const needsDataScience = await this.callLLM(checkPrompt);

      if (!needsDataScience.trim().toUpperCase().includes('YES')) {
        return {
          success: true,
          content: '',
          metadata: {
            documentType: 'data_science',
            skipped: true,
            reason: 'Project does not require data science components',
          },
        };
      }

      const prompt = `Create a Data Science and ML Specification based on:\n\n${input.masterSpec}`;
      const response = await this.callLLM(prompt);

      return {
        success: true,
        content: response,
        metadata: { documentType: 'data_science' },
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
