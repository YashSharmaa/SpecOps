import { BaseAgent } from './base-agent';
import { AgentResult } from '../types';
import { OVERSEER_AGENT_PROMPT } from '../prompts/overseer';

interface ChangeInput {
  changedDocumentId: string;
  changedDocumentType: string;
  changeDescription: string;
  relatedDocuments: Array<{
    id: string;
    type: string;
    content: string;
  }>;
  traceabilityLinks?: Array<{
    sourceSection: string;
    targetDocumentId: string;
    targetSection: string;
  }>;
}

interface UpdateProposal {
  documentId: string;
  documentType: string;
  sectionId?: string;
  changeType: 'add' | 'modify' | 'remove';
  currentContent?: string;
  proposedContent: string | null;
  rationale: string;
  priority: 'high' | 'medium' | 'low';
}

/**
 * Overseer Agent
 * Maintains consistency across all specification documents
 */
export class OverseerAgent extends BaseAgent {
  protected getSystemPrompt(): string {
    return this.config.systemPrompt || OVERSEER_AGENT_PROMPT;
  }

  async execute(input: ChangeInput): Promise<AgentResult> {
    try {
      const prompt = this.buildAnalysisPrompt(input);

      const response = await this.extractStructuredData<{
        impactAnalysis: any;
        proposedUpdates: UpdateProposal[];
      }>(prompt);

      return {
        success: true,
        content: JSON.stringify(response, null, 2),
        metadata: {
          affectedDocuments: response.impactAnalysis.affectedDocuments,
          updateCount: response.proposedUpdates.length,
          highPriorityUpdates: response.proposedUpdates.filter(
            (u) => u.priority === 'high'
          ).length,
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

  private buildAnalysisPrompt(input: ChangeInput): string {
    let prompt = `Analyze the following change and generate update proposals:\n\n`;
    prompt += `## Changed Document:\n`;
    prompt += `Type: ${input.changedDocumentType}\n`;
    prompt += `Change: ${input.changeDescription}\n\n`;

    prompt += `## Related Documents:\n`;
    input.relatedDocuments.forEach((doc) => {
      prompt += `\n### ${doc.type} (ID: ${doc.id})\n`;
      prompt += `${doc.content.substring(0, 2000)}...\n`;
    });

    if (input.traceabilityLinks && input.traceabilityLinks.length > 0) {
      prompt += `\n## Traceability Links:\n`;
      input.traceabilityLinks.forEach((link) => {
        prompt += `- ${link.sourceSection} → ${link.targetDocumentId}:${link.targetSection}\n`;
      });
    }

    return prompt;
  }
}
