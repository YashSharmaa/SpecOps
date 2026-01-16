import { BaseAgent } from './base-agent';
import { AgentResult, Message, RequirementsContext } from '../types';
import { REQUIREMENTS_ASSISTANT_PROMPT } from '../prompts/requirements-assistant';

/**
 * Requirements Assistant Agent
 * Conducts interactive requirements elicitation interviews
 */
export class RequirementsAssistantAgent extends BaseAgent {
  protected getSystemPrompt(): string {
    return this.config.systemPrompt || REQUIREMENTS_ASSISTANT_PROMPT;
  }

  /**
   * Start a new requirements elicitation session
   */
  async startElicitation(context: RequirementsContext): Promise<AgentResult> {
    try {
      let contextPrompt = 'Start a requirements elicitation interview for a new software project.';

      if (context.uploadedDocuments && context.uploadedDocuments.length > 0) {
        const docSummary = await this.summarizeDocuments(context.uploadedDocuments);
        contextPrompt = `I have uploaded the following documents:\n\n${docSummary}\n\nPlease analyze these documents, summarize the key points, and ask me clarifying questions to flesh out the complete requirements.`;
      }

      const response = await this.callLLM(contextPrompt);

      return {
        success: true,
        content: response,
        metadata: {
          stage: 'started',
          documentsAnalyzed: context.uploadedDocuments?.length || 0,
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
   * Continue the conversation
   */
  async continueConversation(
    userMessage: string,
    conversationHistory: Message[]
  ): Promise<AgentResult> {
    try {
      const response = await this.callLLM(userMessage, conversationHistory);

      return {
        success: true,
        content: response,
        metadata: {
          stage: 'ongoing',
          messageCount: conversationHistory.length + 1,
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
   * Generate final Software Requirements Specification (SRS)
   */
  async generateSRS(conversationHistory: Message[]): Promise<AgentResult> {
    try {
      const prompt = `Based on our conversation, generate a comprehensive Software Requirements Specification (SRS) document following IEEE 29148 standards.

Include the following sections:
1. Introduction (Purpose, Scope, Definitions)
2. Overall Description (Product Perspective, Product Functions, User Classes)
3. Specific Requirements (Functional Requirements with unique IDs, Non-Functional Requirements)
4. External Interface Requirements
5. System Features (detailed feature descriptions)
6. Other Requirements (legal, regulatory, etc.)

For each requirement:
- Assign a unique ID (e.g., REQ-001, REQ-002)
- Make it specific, measurable, and testable
- Include priority (High/Medium/Low)
- Include acceptance criteria

Format the output as a well-structured Markdown document.`;

      const response = await this.callLLM(prompt, conversationHistory);

      return {
        success: true,
        content: response,
        metadata: {
          stage: 'completed',
          documentType: 'master_spec',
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
   * Summarize uploaded documents
   */
  private async summarizeDocuments(documents: string[]): Promise<string> {
    const summaryPrompt = `Summarize the following documents and extract key requirements, goals, and constraints:\n\n${documents.join('\n\n---\n\n')}`;

    const summary = await this.callLLM(summaryPrompt);
    return summary;
  }

  /**
   * Execute method (required by BaseAgent)
   */
  async execute(input: {
    action: 'start' | 'continue' | 'generate_srs';
    context?: RequirementsContext;
    userMessage?: string;
    conversationHistory?: Message[];
  }): Promise<AgentResult> {
    switch (input.action) {
      case 'start':
        return this.startElicitation(input.context || {});
      case 'continue':
        return this.continueConversation(
          input.userMessage!,
          input.conversationHistory || []
        );
      case 'generate_srs':
        return this.generateSRS(input.conversationHistory || []);
      default:
        return {
          success: false,
          content: '',
          error: 'Unknown action',
        };
    }
  }
}
