import { BaseAgent } from './base-agent';
import { AgentResult, SpecificationContext } from '../types';
import { ENGINEERING_AGENT_PROMPT } from '../prompts/engineering';

/**
 * Engineering Plan Agent
 * Creates detailed engineering plans and task breakdowns
 */
export class EngineeringPlanAgent extends BaseAgent {
  protected getSystemPrompt(): string {
    return this.config.systemPrompt || ENGINEERING_AGENT_PROMPT;
  }

  async execute(input: {
    masterSpec: string;
    architectureDoc?: string;
    context?: SpecificationContext;
  }): Promise<AgentResult> {
    try {
      let prompt = `Create a detailed Engineering Plan based on the following:\n\n## Software Requirements Specification:\n${input.masterSpec}`;

      if (input.architectureDoc) {
        prompt += `\n\n## Technical Architecture Document:\n${input.architectureDoc}`;
      }

      if (input.context?.organizationPreferences) {
        const prefs = input.context.organizationPreferences;
        prompt += `\n\n## Organization Preferences:`;

        if (prefs.techStack && prefs.techStack.length > 0) {
          prompt += `\n- Required Technologies: ${prefs.techStack.join(', ')}`;
        }
        if (prefs.designSystem) {
          prompt += `\n- Design System: ${prefs.designSystem}`;
        }

        prompt += `\n\nPlease ensure the engineering plan uses these technologies and follows these constraints.`;
      }

      const response = await this.callLLM(prompt);

      // Extract tasks and their links to requirements
      const tasks = this.extractTasks(response);
      const traceabilityLinks = this.extractTaskLinks(response);

      return {
        success: true,
        content: response,
        metadata: {
          documentType: 'engineering',
          taskCount: tasks.length,
          traceabilityLinks,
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

  /**
   * Extract tasks from the engineering plan
   */
  private extractTasks(content: string): Array<{ id: string; title: string; priority: string }> {
    const tasks: Array<{ id: string; title: string; priority: string }> = [];
    const taskRegex = /TASK-(\d+)[:\s]+(.+?)(?:\(Priority:\s*(P\d)\))?/gi;

    let match;
    while ((match = taskRegex.exec(content)) !== null) {
      tasks.push({
        id: `TASK-${match[1]}`,
        title: match[2].trim(),
        priority: match[3] || 'P2',
      });
    }

    return tasks;
  }

  /**
   * Extract traceability links from tasks to requirements
   */
  private extractTaskLinks(content: string): Array<{
    taskId: string;
    requirementId: string;
  }> {
    const links: Array<{ taskId: string; requirementId: string }> = [];

    // Look for patterns like "TASK-001 implements REQ-005"
    const linkRegex = /(TASK-\d+).*?(?:implements|addresses|fulfills)\s+(REQ-\d+)/gi;

    let match;
    while ((match = linkRegex.exec(content)) !== null) {
      links.push({
        taskId: match[1],
        requirementId: match[2],
      });
    }

    return links;
  }
}
