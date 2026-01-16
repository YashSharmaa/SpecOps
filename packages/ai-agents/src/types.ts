// Common types for AI agents

export type ModelProvider = 'openai' | 'anthropic' | 'azure_openai' | 'custom';

export interface LLMConfig {
  provider: ModelProvider;
  modelName: string;
  apiKey?: string;
  customEndpoint?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  additionalConfig?: Record<string, any>;
}

export interface AgentConfig extends LLMConfig {
  agentType: string;
  systemPrompt?: string;
  organizationId?: string;
}

export interface Message {
  role: 'system' | 'user' | 'assistant' | 'function';
  content: string;
  name?: string;
  function_call?: any;
}

export interface ChatCompletionRequest {
  messages: Message[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  functions?: any[];
}

export interface ChatCompletionResponse {
  content: string;
  role: string;
  functionCall?: any;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface AgentResult {
  success: boolean;
  content: string;
  metadata?: Record<string, any>;
  error?: string;
}

export interface RequirementsContext {
  uploadedDocuments?: string[];
  conversationHistory?: Message[];
  projectGoals?: string;
  stakeholders?: string[];
  constraints?: string[];
}

export interface SpecificationContext {
  masterSpec: string;
  organizationPreferences?: {
    cloudProvider?: string;
    techStack?: string[];
    designSystem?: string;
    ssoProvider?: string;
  };
  existingArchitecture?: string;
}

export interface GeneratedDocument {
  type: string;
  title: string;
  content: string;
  metadata?: Record<string, any>;
}

export interface MultiAgentResult {
  documents: GeneratedDocument[];
  traceabilityLinks: TraceabilityLink[];
  metadata: {
    timeElapsed: number;
    totalTokens: number;
    totalCost: number;
  };
}

export interface TraceabilityLink {
  sourceDocumentType: string;
  sourceSectionId: string;
  targetDocumentType: string;
  targetSectionId: string;
  linkType: 'implements' | 'tests' | 'depends_on' | 'related_to';
  description?: string;
}
