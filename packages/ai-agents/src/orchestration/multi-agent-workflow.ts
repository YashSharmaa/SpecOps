import { RequirementsQualityChecker } from '../agents/requirements-quality-checker';
import { ArchitectureAgent } from '../agents/architecture-agent';
import { EngineeringPlanAgent } from '../agents/engineering-agent';
import { QAAgent } from '../agents/qa-agent';
import { UIUXAgent } from '../agents/uiux-agent';
import { DevOpsAgent } from '../agents/devops-agent';
import { DataScienceAgent } from '../agents/data-science-agent';
import { AgentsMdGenerator } from '../agents/agents-md-generator';
import { loadAgentConfig } from '../llm-service/factory';
import { MultiAgentResult, GeneratedDocument, SpecificationContext } from '../types';

interface WorkflowState {
  masterSpec: string;
  context?: SpecificationContext;
  architectureDoc?: string;
  engineeringPlan?: string;
  designDoc?: string;
  qaDoc?: string;
  devopsDoc?: string;
  dataScienceDoc?: string;
  agentsMd?: string;
  qualityReport?: string;
  documents: GeneratedDocument[];
  errors: string[];
  totalTokens: number;
  totalCost: number;
}

/**
 * Multi-Agent Workflow for generating all specification documents
 */
export class MultiAgentWorkflow {
  private organizationId?: string;
  private supabase?: any;

  constructor(organizationId?: string, supabase?: any) {
    this.organizationId = organizationId;
    this.supabase = supabase;
  }

  /**
   * Run the complete multi-agent workflow
   */
  async run(masterSpec: string, context?: SpecificationContext): Promise<MultiAgentResult> {
    const startTime = Date.now();
    const state: WorkflowState = {
      masterSpec,
      context,
      documents: [],
      errors: [],
      totalTokens: 0,
      totalCost: 0,
    };

    try {
      // Step 1: Quality Check (parallel with main flow)
      const qualityCheckPromise = this.runQualityCheck(state);

      // Step 2: Architecture
      state.architectureDoc = await this.runArchitectureAgent(state);
      if (state.architectureDoc) {
        state.documents.push({
          type: 'architecture',
          title: 'Technical Architecture Document',
          content: state.architectureDoc,
        });
      }

      // Step 3: Engineering Plan (depends on architecture)
      state.engineeringPlan = await this.runEngineeringAgent(state);
      if (state.engineeringPlan) {
        state.documents.push({
          type: 'engineering',
          title: 'Engineering Plan & Task Breakdown',
          content: state.engineeringPlan,
        });
      }

      // Step 4: Run remaining agents in parallel
      const [designDoc, qaDoc, devopsDoc, dataScienceDoc, agentsMd] = await Promise.all([
        this.runUIUXAgent(state),
        this.runQAAgent(state),
        this.runDevOpsAgent(state),
        this.runDataScienceAgent(state),
        this.runAgentsMdGenerator(state),
      ]);

      if (designDoc) {
        state.documents.push({
          type: 'design',
          title: 'UI/UX Design Specification',
          content: designDoc,
        });
      }

      if (qaDoc) {
        state.documents.push({
          type: 'qa',
          title: 'Test Plan & QA Strategy',
          content: qaDoc,
        });
      }

      if (devopsDoc) {
        state.documents.push({
          type: 'devops',
          title: 'DevOps & Infrastructure Specification',
          content: devopsDoc,
        });
      }

      if (dataScienceDoc) {
        state.documents.push({
          type: 'data_science',
          title: 'Data Science & ML Specification',
          content: dataScienceDoc,
        });
      }

      if (agentsMd) {
        state.documents.push({
          type: 'agents_md',
          title: 'AGENTS.md',
          content: agentsMd,
        });
      }

      // Wait for quality check to complete
      state.qualityReport = await qualityCheckPromise;

      const endTime = Date.now();

      return {
        documents: state.documents,
        traceabilityLinks: this.extractAllTraceabilityLinks(state),
        metadata: {
          timeElapsed: endTime - startTime,
          totalTokens: state.totalTokens,
          totalCost: state.totalCost,
        },
      };
    } catch (error) {
      console.error('Multi-agent workflow error:', error);
      throw error;
    }
  }

  private async runQualityCheck(state: WorkflowState): Promise<string | undefined> {
    try {
      const config = await loadAgentConfig(
        'requirements_quality_checker',
        this.organizationId,
        this.supabase
      );
      const agent = new RequirementsQualityChecker(config);
      const result = await agent.execute({ masterSpec: state.masterSpec });

      // Collect usage statistics
      const usage = agent.getUsage();
      state.totalTokens += usage.tokens;
      state.totalCost += usage.cost;

      return result.success ? result.content : undefined;
    } catch (error) {
      console.error('Quality check error:', error);
      state.errors.push('Quality check failed');
      return undefined;
    }
  }

  private async runArchitectureAgent(state: WorkflowState): Promise<string | undefined> {
    try {
      const config = await loadAgentConfig(
        'architecture',
        this.organizationId,
        this.supabase
      );
      const agent = new ArchitectureAgent(config);
      const result = await agent.execute({
        masterSpec: state.masterSpec,
        context: state.context,
      });

      // Collect usage statistics
      const usage = agent.getUsage();
      state.totalTokens += usage.tokens;
      state.totalCost += usage.cost;

      return result.success ? result.content : undefined;
    } catch (error) {
      console.error('Architecture agent error:', error);
      state.errors.push('Architecture generation failed');
      return undefined;
    }
  }

  private async runEngineeringAgent(state: WorkflowState): Promise<string | undefined> {
    try {
      const config = await loadAgentConfig(
        'engineering',
        this.organizationId,
        this.supabase
      );
      const agent = new EngineeringPlanAgent(config);
      const result = await agent.execute({
        masterSpec: state.masterSpec,
        architectureDoc: state.architectureDoc,
        context: state.context,
      });

      // Collect usage statistics
      const usage = agent.getUsage();
      state.totalTokens += usage.tokens;
      state.totalCost += usage.cost;

      return result.success ? result.content : undefined;
    } catch (error) {
      console.error('Engineering agent error:', error);
      state.errors.push('Engineering plan generation failed');
      return undefined;
    }
  }

  private async runUIUXAgent(state: WorkflowState): Promise<string | undefined> {
    try {
      const config = await loadAgentConfig('uiux', this.organizationId, this.supabase);
      const agent = new UIUXAgent(config);
      const result = await agent.execute({ masterSpec: state.masterSpec });

      // Collect usage statistics
      const usage = agent.getUsage();
      state.totalTokens += usage.tokens;
      state.totalCost += usage.cost;

      return result.success ? result.content : undefined;
    } catch (error) {
      console.error('UI/UX agent error:', error);
      return undefined;
    }
  }

  private async runQAAgent(state: WorkflowState): Promise<string | undefined> {
    try {
      const config = await loadAgentConfig('qa', this.organizationId, this.supabase);
      const agent = new QAAgent(config);
      const result = await agent.execute({
        masterSpec: state.masterSpec,
        architectureDoc: state.architectureDoc,
        engineeringPlan: state.engineeringPlan,
      });

      // Collect usage statistics
      const usage = agent.getUsage();
      state.totalTokens += usage.tokens;
      state.totalCost += usage.cost;

      return result.success ? result.content : undefined;
    } catch (error) {
      console.error('QA agent error:', error);
      return undefined;
    }
  }

  private async runDevOpsAgent(state: WorkflowState): Promise<string | undefined> {
    try {
      const config = await loadAgentConfig('devops', this.organizationId, this.supabase);
      const agent = new DevOpsAgent(config);
      const result = await agent.execute({
        masterSpec: state.masterSpec,
        architectureDoc: state.architectureDoc,
      });

      // Collect usage statistics
      const usage = agent.getUsage();
      state.totalTokens += usage.tokens;
      state.totalCost += usage.cost;

      return result.success ? result.content : undefined;
    } catch (error) {
      console.error('DevOps agent error:', error);
      return undefined;
    }
  }

  private async runDataScienceAgent(state: WorkflowState): Promise<string | undefined> {
    try {
      const config = await loadAgentConfig(
        'data_science',
        this.organizationId,
        this.supabase
      );
      const agent = new DataScienceAgent(config);
      const result = await agent.execute({ masterSpec: state.masterSpec });

      // Collect usage statistics (only if not skipped)
      if (result.success && !result.metadata?.skipped) {
        const usage = agent.getUsage();
        state.totalTokens += usage.tokens;
        state.totalCost += usage.cost;
      }

      // Agent might skip if not needed
      return result.success && !result.metadata?.skipped ? result.content : undefined;
    } catch (error) {
      console.error('Data science agent error:', error);
      return undefined;
    }
  }

  private async runAgentsMdGenerator(state: WorkflowState): Promise<string | undefined> {
    try {
      const config = await loadAgentConfig(
        'agents_md_generator',
        this.organizationId,
        this.supabase
      );
      const agent = new AgentsMdGenerator(config);
      const result = await agent.execute({
        masterSpec: state.masterSpec,
        architectureDoc: state.architectureDoc,
        engineeringPlan: state.engineeringPlan,
      });

      // Collect usage statistics
      const usage = agent.getUsage();
      state.totalTokens += usage.tokens;
      state.totalCost += usage.cost;

      return result.success ? result.content : undefined;
    } catch (error) {
      console.error('AGENTS.md generator error:', error);
      return undefined;
    }
  }

  private extractAllTraceabilityLinks(state: WorkflowState) {
    const links: any[] = [];

    // Extract all IDs from documents
    const allIds = {
      requirements: this.extractIds(state.masterSpec, /REQ-\d+/g),
      architecture: this.extractIds(state.architectureDoc || '', /(?:REQ-\d+|ARCH-\d+|COMP-\d+)/g),
      engineering: this.extractIds(state.engineeringPlan || '', /(?:REQ-\d+|TASK-\d+|ARCH-\d+)/g),
      qa: this.extractIds(state.qaDoc || '', /(?:REQ-\d+|TC-\d+|TASK-\d+)/g),
      design: this.extractIds(state.designDoc || '', /(?:REQ-\d+|SCREEN-\d+|FLOW-\d+)/g),
    };

    // Map requirements to architecture components
    if (state.architectureDoc) {
      allIds.requirements.forEach((reqId) => {
        if (state.architectureDoc!.includes(reqId)) {
          // Find architecture components that implement this requirement
          const archMatches = state.architectureDoc!.match(/COMP-\d+/g) || [];
          archMatches.forEach((compId) => {
            const context = this.getContextAroundId(state.architectureDoc!, reqId, 200);
            if (context.includes(compId)) {
              links.push({
                sourceDocumentType: 'master_spec',
                sourceSectionId: reqId,
                targetDocumentType: 'architecture',
                targetSectionId: compId,
                linkType: 'implements',
              });
            }
          });
        }
      });
    }

    // Map requirements to tasks
    if (state.engineeringPlan) {
      allIds.requirements.forEach((reqId) => {
        if (state.engineeringPlan!.includes(reqId)) {
          const taskMatches = state.engineeringPlan!.match(/TASK-\d+/g) || [];
          taskMatches.forEach((taskId) => {
            const context = this.getContextAroundId(state.engineeringPlan!, reqId, 200);
            if (context.includes(taskId)) {
              links.push({
                sourceDocumentType: 'master_spec',
                sourceSectionId: reqId,
                targetDocumentType: 'engineering',
                targetSectionId: taskId,
                linkType: 'implements',
              });
            }
          });
        }
      });
    }

    // Map requirements to test cases
    if (state.qaDoc) {
      allIds.requirements.forEach((reqId) => {
        if (state.qaDoc!.includes(reqId)) {
          const tcMatches = state.qaDoc!.match(/TC-\d+/g) || [];
          tcMatches.forEach((tcId) => {
            const context = this.getContextAroundId(state.qaDoc!, reqId, 200);
            if (context.includes(tcId)) {
              links.push({
                sourceDocumentType: 'master_spec',
                sourceSectionId: reqId,
                targetDocumentType: 'qa',
                targetSectionId: tcId,
                linkType: 'tests',
              });
            }
          });
        }
      });
    }

    // Map tasks to test cases
    if (state.engineeringPlan && state.qaDoc) {
      allIds.engineering.forEach((taskId) => {
        if (taskId.startsWith('TASK-') && state.qaDoc!.includes(taskId)) {
          const tcMatches = state.qaDoc!.match(/TC-\d+/g) || [];
          tcMatches.forEach((tcId) => {
            const context = this.getContextAroundId(state.qaDoc!, taskId, 200);
            if (context.includes(tcId)) {
              links.push({
                sourceDocumentType: 'engineering',
                sourceSectionId: taskId,
                targetDocumentType: 'qa',
                targetSectionId: tcId,
                linkType: 'tests',
              });
            }
          });
        }
      });
    }

    return links;
  }

  /**
   * Extract unique IDs matching a pattern from text
   */
  private extractIds(text: string, pattern: RegExp): string[] {
    const matches = text.match(pattern) || [];
    return [...new Set(matches)];
  }

  /**
   * Get context around an ID in text (for better link detection)
   */
  private getContextAroundId(text: string, id: string, contextLength: number): string {
    const index = text.indexOf(id);
    if (index === -1) return '';

    const start = Math.max(0, index - contextLength);
    const end = Math.min(text.length, index + id.length + contextLength);

    return text.substring(start, end);
  }
}
