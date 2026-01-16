// Application-wide constants

export const APP_NAME = 'SpecOrchestrator Enterprise';
export const APP_DESCRIPTION = 'AI-Driven Collaborative Specification Development Platform';

// Subscription tiers
export const SUBSCRIPTION_TIERS = {
  FREE: 'free',
  PROFESSIONAL: 'professional',
  ENTERPRISE: 'enterprise',
} as const;

export const SUBSCRIPTION_LIMITS = {
  free: {
    workspaces: 3,
    membersPerWorkspace: 5,
    documentsPerWorkspace: 10,
    aiGenerationsPerMonth: 50,
    storageGB: 1,
  },
  professional: {
    workspaces: 20,
    membersPerWorkspace: 50,
    documentsPerWorkspace: 100,
    aiGenerationsPerMonth: 500,
    storageGB: 50,
  },
  enterprise: {
    workspaces: Infinity,
    membersPerWorkspace: Infinity,
    documentsPerWorkspace: Infinity,
    aiGenerationsPerMonth: Infinity,
    storageGB: Infinity,
  },
};

// Document types
export const DOCUMENT_TYPES = {
  MASTER_SPEC: 'master_spec',
  ARCHITECTURE: 'architecture',
  ENGINEERING: 'engineering',
  DESIGN: 'design',
  QA: 'qa',
  DEVOPS: 'devops',
  DATA_SCIENCE: 'data_science',
  AGENTS_MD: 'agents_md',
  CUSTOM: 'custom',
} as const;

export const DOCUMENT_TYPE_LABELS = {
  master_spec: 'Master Specification',
  architecture: 'Architecture',
  engineering: 'Engineering',
  design: 'UI/UX Design',
  qa: 'QA & Testing',
  devops: 'DevOps',
  data_science: 'Data Science',
  agents_md: 'AGENTS.md',
  custom: 'Custom',
};

// Document statuses
export const DOCUMENT_STATUSES = {
  DRAFT: 'draft',
  IN_REVIEW: 'in_review',
  APPROVED: 'approved',
  ARCHIVED: 'archived',
} as const;

// Workspace statuses
export const WORKSPACE_STATUSES = {
  ACTIVE: 'active',
  ARCHIVED: 'archived',
  DELETED: 'deleted',
} as const;

// System roles
export const SYSTEM_ROLES = {
  PROJECT_MANAGER: 'project_manager',
  ARCHITECT: 'architect',
  DEVELOPER: 'developer',
  DESIGNER: 'designer',
  QA: 'qa',
  DEVOPS: 'devops',
  DATA_SCIENTIST: 'data_scientist',
  EXECUTIVE: 'executive',
  GUEST: 'guest',
} as const;

// AI session types
export const AI_SESSION_TYPES = {
  REQUIREMENTS: 'requirements',
  REFINEMENT: 'refinement',
  VALIDATION: 'validation',
  GENERATION: 'generation',
} as const;

// AI agent types
export const AI_AGENT_TYPES = {
  REQUIREMENTS_ASSISTANT: 'requirements_assistant',
  REQUIREMENTS_QUALITY_CHECKER: 'requirements_quality_checker',
  ARCHITECTURE: 'architecture',
  ENGINEERING: 'engineering',
  UIUX: 'uiux',
  QA: 'qa',
  DEVOPS: 'devops',
  DATA_SCIENCE: 'data_science',
  AGENTS_MD_GENERATOR: 'agents_md_generator',
  OVERSEER: 'overseer',
} as const;

// Export types
export const EXPORT_TYPES = {
  PDF: 'pdf',
  WORD: 'word',
  MARKDOWN: 'markdown',
  CSV: 'csv',
  AGENTS_MD: 'agents_md',
  JIRA: 'jira',
} as const;

// Notification types
export const NOTIFICATION_TYPES = {
  MENTION: 'mention',
  COMMENT: 'comment',
  CHANGE_PROPOSAL: 'change_proposal',
  DOCUMENT_UPDATE: 'document_update',
  INVITATION: 'invitation',
  SYSTEM: 'system',
} as const;

// Invitation expiry (in days)
export const INVITATION_EXPIRY_DAYS = 7;

// Max file upload size (in bytes)
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

// Pagination defaults
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
