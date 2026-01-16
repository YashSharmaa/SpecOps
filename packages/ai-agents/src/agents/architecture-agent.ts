import { BaseAgent } from './base-agent';
import { AgentResult, SpecificationContext } from '../types';
import { ARCHITECTURE_AGENT_PROMPT } from '../prompts/architecture';

/**
 * Architecture Agent
 * Creates technical architecture documents from requirements
 */
export class ArchitectureAgent extends BaseAgent {
  protected getSystemPrompt(): string {
    return this.config.systemPrompt || ARCHITECTURE_AGENT_PROMPT;
  }

  async execute(input: {
    masterSpec: string;
    context?: SpecificationContext;
  }): Promise<AgentResult> {
    try {
      let prompt = `Create a comprehensive Technical Architecture Document based on the following Software Requirements Specification:\n\n${input.masterSpec}`;

      // Add organizational preferences if provided
      if (input.context?.organizationPreferences) {
        const prefs = input.context.organizationPreferences;
        prompt += `\n\n## Organizational Preferences:`;

        if (prefs.cloudProvider) {
          prompt += `\n- Cloud Provider: ${prefs.cloudProvider}`;
        }
        if (prefs.techStack && prefs.techStack.length > 0) {
          prompt += `\n- Preferred Tech Stack: ${prefs.techStack.join(', ')}`;
        }
        if (prefs.designSystem) {
          prompt += `\n- Design System: ${prefs.designSystem}`;
        }
        if (prefs.ssoProvider) {
          prompt += `\n- SSO Provider: ${prefs.ssoProvider}`;
        }

        prompt += `\n\nPlease incorporate these preferences into your architecture recommendations.`;
      }

      const response = await this.callLLM(prompt);

      // Extract traceability links from the response
      const traceabilityLinks = this.extractTraceabilityLinks(response);

      return {
        success: true,
        content: response,
        metadata: {
          documentType: 'architecture',
          traceabilityLinks,
          diagramCount: this.countMermaidDiagrams(response),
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
   * Extract requirement IDs mentioned in the architecture document
   */
  private extractTraceabilityLinks(content: string): Array<{
    targetSection: string;
    linkType: string;
  }> {
    const links: Array<{ targetSection: string; linkType: string }> = [];

    // Find all REQ-XXX references
    const reqRegex = /REQ-\d+/g;
    const matches = content.match(reqRegex);

    if (matches) {
      const uniqueReqs = [...new Set(matches)];
      uniqueReqs.forEach((reqId) => {
        links.push({
          targetSection: reqId,
          linkType: 'implements',
        });
      });
    }

    return links;
  }

  /**
   * Count Mermaid diagrams in the document
   */
  private countMermaidDiagrams(content: string): number {
    const mermaidRegex = /```mermaid/g;
    const matches = content.match(mermaidRegex);
    return matches ? matches.length : 0;
  }
}
