/**
 * Type definitions for API request bodies
 * Eliminates need for `any` types in parseBody results
 */

// Export routes
export interface ExportPDFRequest {
  documentId: string;
}

export interface ExportMarkdownRequest {
  documentId: string;
}

export interface ExportCSVRequest {
  documentId: string;
  exportType: 'tasks' | 'requirements';
}

// Integration routes
export interface GitHubConnectRequest {
  workspaceId: string;
  repoUrl: string;
  branch: string;
  accessToken: string;
}

export interface GitHubPushRequest {
  workspaceId: string;
  documentIds?: string[];
}

export interface JiraConnectRequest {
  workspaceId: string;
  jiraUrl: string;
  projectKey: string;
  email: string;
  apiToken: string;
}

export interface JiraExportRequest {
  workspaceId: string;
  documentId: string;
}

// Stripe routes
export interface CreateCheckoutRequest {
  organizationId: string;
  priceId: string;
}

export interface CancelSubscriptionRequest {
  organizationId: string;
}

export interface CreatePortalRequest {
  organizationId: string;
}

// Admin routes
export interface AgentConfigRequest {
  organizationId: string;
  agentType: string;
  modelProvider: string;
  modelName: string;
  temperature: number;
  maxTokens: number;
}

export interface CreatePromptRequest {
  organizationId: string;
  agentType: string;
  name: string;
  template: string;
  variables?: string[];
}

export interface UpdatePromptRequest {
  name?: string;
  template?: string;
  variables?: string[];
}

// Multi-agent
export interface TriggerMultiAgentRequest {
  masterSpecDocumentId: string;
  organizationPreferences?: Record<string, unknown>;
}

// Documents/Versions
export interface CreateVersionRequest {
  html?: string;
  markdown?: string;
  changesSummary?: string;
  label?: string;
}

// User data
export interface UserExportRequest {
  userId: string;
}
