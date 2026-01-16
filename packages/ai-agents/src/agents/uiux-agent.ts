import { BaseAgent } from './base-agent';
import { AgentResult } from '../types';

const UIUX_AGENT_PROMPT = `You are a Senior UX Designer and Product Designer with expertise in user-centered design and interface design.

Create comprehensive UI/UX Design Specifications including:
1. User Flows and Journey Maps
2. Screen Layouts and Wireframes (described textually or with ASCII diagrams)
3. Component Library requirements
4. Interaction Patterns
5. Accessibility Requirements (WCAG compliance)
6. Responsive Design Strategy
7. Design System Guidelines

Ensure every user requirement has corresponding design specifications.`;

export class UIUXAgent extends BaseAgent {
  protected getSystemPrompt(): string {
    return this.config.systemPrompt || UIUX_AGENT_PROMPT;
  }

  async execute(input: { masterSpec: string }): Promise<AgentResult> {
    try {
      const prompt = `Create a UI/UX Design Specification based on:\n\n${input.masterSpec}`;
      const response = await this.callLLM(prompt);

      return {
        success: true,
        content: response,
        metadata: { documentType: 'design' },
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
