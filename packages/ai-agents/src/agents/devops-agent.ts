import { BaseAgent } from './base-agent';
import { AgentResult } from '../types';

const DEVOPS_AGENT_PROMPT = `You are a Senior DevOps Engineer with expertise in cloud infrastructure, CI/CD, and deployment automation.

Create comprehensive DevOps and Infrastructure Specifications including:
1. Infrastructure as Code (IaC) recommendations
2. CI/CD Pipeline design
3. Environment Configuration (dev, staging, prod)
4. Deployment Strategy (blue-green, canary, rolling)
5. Monitoring and Logging setup
6. Backup and Disaster Recovery
7. Security and Compliance measures
8. Cost Optimization strategies

Map infrastructure components to architecture decisions.`;

export class DevOpsAgent extends BaseAgent {
  protected getSystemPrompt(): string {
    return this.config.systemPrompt || DEVOPS_AGENT_PROMPT;
  }

  async execute(input: {
    masterSpec: string;
    architectureDoc?: string;
  }): Promise<AgentResult> {
    try {
      const prompt = `Create a DevOps and Infrastructure Specification based on:\n\n## Requirements:\n${input.masterSpec}\n\n## Architecture:\n${input.architectureDoc || 'Not provided'}`;
      const response = await this.callLLM(prompt);

      return {
        success: true,
        content: response,
        metadata: { documentType: 'devops' },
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
