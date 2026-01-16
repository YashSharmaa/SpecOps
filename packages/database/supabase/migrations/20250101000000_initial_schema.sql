-- SpecOrchestrator Enterprise - Initial Database Schema
-- Created: 2025-01-01
-- FIXED VERSION

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ==============================================
-- CORE TABLES
-- ==============================================

-- Organizations (multi-tenant root)
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  subscription_tier TEXT DEFAULT 'free' CHECK (subscription_tier IN ('free', 'professional', 'enterprise')),
  stripe_customer_id TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users (extends Clerk user)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, -- Clerk user ID
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Organization members
CREATE TABLE IF NOT EXISTS organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  added_by TEXT REFERENCES users(id),
  added_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, user_id)
);

-- Workspaces (projects)
CREATE TABLE IF NOT EXISTS workspaces (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'archived', 'deleted')),
  metadata JSONB DEFAULT '{}',
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Roles
CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE, -- NULL for system roles
  name TEXT NOT NULL,
  description TEXT,
  is_system BOOLEAN DEFAULT false,
  permissions JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, name)
);

-- Insert default system roles (only if not exists)
INSERT INTO roles (name, description, is_system, permissions)
SELECT * FROM (VALUES
  ('project_manager', 'Full workspace admin - can manage all aspects', true, '["*"]'::jsonb),
  ('architect', 'Can edit architecture documentation and comment on requirements', true, '["view_all", "edit_architecture", "comment", "create_links"]'::jsonb),
  ('developer', 'Can edit engineering documentation and tasks', true, '["view_all", "edit_engineering", "edit_tasks", "comment"]'::jsonb),
  ('designer', 'Can edit UI/UX documentation', true, '["view_all", "edit_design", "comment"]'::jsonb),
  ('qa', 'Can edit test plans and acceptance criteria', true, '["view_all", "edit_qa", "comment"]'::jsonb),
  ('devops', 'Can edit infrastructure and deployment documentation', true, '["view_all", "edit_devops", "comment"]'::jsonb),
  ('data_scientist', 'Can edit data science and ML documentation', true, '["view_all", "edit_data_science", "comment"]'::jsonb),
  ('executive', 'Read-only viewer with full visibility', true, '["view_all"]'::jsonb),
  ('guest', 'Limited viewer - can only view assigned items', true, '["view_assigned", "comment"]'::jsonb)
) AS v(name, description, is_system, permissions)
WHERE NOT EXISTS (SELECT 1 FROM roles WHERE is_system = true LIMIT 1);

-- Workspace members
CREATE TABLE IF NOT EXISTS workspace_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID REFERENCES roles(id),
  added_by TEXT REFERENCES users(id),
  added_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(workspace_id, user_id)
);

-- ==============================================
-- DOCUMENT TABLES
-- ==============================================

-- Documents
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('master_spec', 'architecture', 'engineering', 'design', 'qa', 'devops', 'data_science', 'agents_md', 'custom')),
  title TEXT NOT NULL,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'in_review', 'approved', 'archived')),
  current_version INT DEFAULT 1,
  metadata JSONB DEFAULT '{}',
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_edited_by TEXT REFERENCES users(id),
  last_edited_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document Y.js CRDT state
CREATE TABLE IF NOT EXISTS document_ydoc_state (
  document_id UUID PRIMARY KEY REFERENCES documents(id) ON DELETE CASCADE,
  ydoc_state BYTEA NOT NULL, -- Binary Y.js state
  clock INT DEFAULT 0,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document versions (snapshots)
CREATE TABLE IF NOT EXISTS document_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  snapshot_html TEXT, -- Rendered HTML snapshot
  snapshot_markdown TEXT, -- Markdown snapshot
  snapshot_ydoc BYTEA, -- Y.js snapshot at this version
  changes_summary TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  label TEXT, -- Optional: "v1.0 approved", "Release 1.0", etc.
  UNIQUE(document_id, version_number)
);

-- Comments
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES comments(id) ON DELETE CASCADE, -- For threading
  content TEXT NOT NULL,
  position JSONB, -- {line: 10, ch: 5, nodeId: "uuid"} or similar
  mentions JSONB DEFAULT '[]', -- Array of user IDs mentioned
  author_id TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  resolved BOOLEAN DEFAULT false,
  resolved_by TEXT REFERENCES users(id),
  resolved_at TIMESTAMPTZ
);

-- Comment reactions
CREATE TABLE IF NOT EXISTS comment_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  reaction TEXT NOT NULL, -- emoji or reaction type
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(comment_id, user_id, reaction)
);

-- Traceability links
CREATE TABLE IF NOT EXISTS traceability_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  source_section_id TEXT, -- e.g., "req-123" or node ID
  target_document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  target_section_id TEXT,
  link_type TEXT NOT NULL CHECK (link_type IN ('implements', 'tests', 'depends_on', 'related_to', 'derived_from')),
  auto_generated BOOLEAN DEFAULT false,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- AI SYSTEM TABLES
-- ==============================================

-- AI Sessions (requirements elicitation)
CREATE TABLE IF NOT EXISTS ai_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id),
  session_type TEXT DEFAULT 'requirements' CHECK (session_type IN ('requirements', 'refinement', 'validation', 'generation')),
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused', 'error')),
  context JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- AI Messages
CREATE TABLE IF NOT EXISTS ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES ai_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'function')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}', -- function calls, attachments, etc.
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI Generations (track all AI outputs)
CREATE TABLE IF NOT EXISTS ai_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  agent_type TEXT NOT NULL,
  input_context JSONB,
  output_content TEXT,
  output_metadata JSONB DEFAULT '{}',
  model_used TEXT,
  tokens_used INT,
  cost_usd DECIMAL(10,6),
  duration_ms INT,
  status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Agent Configurations
CREATE TABLE IF NOT EXISTS agent_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  agent_type TEXT NOT NULL,
  model_provider TEXT DEFAULT 'openai' CHECK (model_provider IN ('openai', 'anthropic', 'azure_openai', 'custom')),
  model_name TEXT DEFAULT 'gpt-4-turbo-preview',
  custom_endpoint TEXT,
  system_prompt TEXT,
  temperature DECIMAL(3,2) DEFAULT 0.7,
  max_tokens INT DEFAULT 4000,
  additional_config JSONB DEFAULT '{}',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, agent_type)
);

-- Prompts library
CREATE TABLE IF NOT EXISTS prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE, -- NULL for system prompts
  agent_type TEXT NOT NULL,
  name TEXT NOT NULL,
  template TEXT NOT NULL,
  variables JSONB DEFAULT '[]', -- List of variables in template
  is_system BOOLEAN DEFAULT false,
  version INT DEFAULT 1,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document embeddings for semantic search
CREATE TABLE IF NOT EXISTS document_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  section_id TEXT,
  content TEXT NOT NULL,
  embedding vector(1536), -- OpenAI embedding dimension
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- INTEGRATION TABLES
-- ==============================================

-- GitHub connections
CREATE TABLE IF NOT EXISTS github_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  repo_owner TEXT NOT NULL,
  repo_name TEXT NOT NULL,
  repo_url TEXT NOT NULL,
  branch TEXT DEFAULT 'main',
  access_token_encrypted TEXT, -- Encrypted token
  installation_id TEXT,
  auto_sync BOOLEAN DEFAULT false,
  last_sync_at TIMESTAMPTZ,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(workspace_id, repo_url)
);

-- GitHub sync history
CREATE TABLE IF NOT EXISTS github_syncs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id UUID REFERENCES github_connections(id) ON DELETE CASCADE,
  sync_type TEXT CHECK (sync_type IN ('push', 'pull')),
  files_changed JSONB DEFAULT '[]',
  commit_sha TEXT,
  status TEXT CHECK (status IN ('pending', 'in_progress', 'completed', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Jira connections
CREATE TABLE IF NOT EXISTS jira_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  jira_url TEXT NOT NULL,
  project_key TEXT NOT NULL,
  email TEXT NOT NULL,
  access_token_encrypted TEXT,
  cloud_id TEXT,
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(workspace_id, project_key)
);

-- Export history
CREATE TABLE IF NOT EXISTS exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  document_ids JSONB DEFAULT '[]', -- Array of document IDs
  export_type TEXT NOT NULL CHECK (export_type IN ('pdf', 'word', 'markdown', 'csv', 'agents_md', 'jira')),
  file_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  metadata JSONB DEFAULT '{}',
  created_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- ==============================================
-- CHANGE MANAGEMENT TABLES
-- ==============================================

-- Pending changes (cross-document update proposals)
CREATE TABLE IF NOT EXISTS pending_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  source_document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  target_document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  change_type TEXT CHECK (change_type IN ('add', 'modify', 'remove', 'refactor')),
  section_id TEXT,
  proposed_content TEXT,
  diff TEXT, -- Unified diff format
  reason TEXT,
  auto_generated BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'saved_for_later')),
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  review_comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('mention', 'comment', 'change_proposal', 'document_update', 'invitation', 'system')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  metadata JSONB DEFAULT '{}',
  read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id),
  workspace_id UUID REFERENCES workspaces(id),
  user_id TEXT REFERENCES users(id),
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT, -- Changed from UUID to TEXT to avoid type mismatch
  changes JSONB,
  metadata JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invitations
CREATE TABLE IF NOT EXISTS invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID REFERENCES workspaces(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role_id UUID REFERENCES roles(id),
  token TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  invited_by TEXT REFERENCES users(id),
  accepted_by TEXT REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ
);

-- Document shares (public share links)
CREATE TABLE IF NOT EXISTS document_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  share_token TEXT UNIQUE NOT NULL,
  created_by TEXT REFERENCES users(id),
  expires_at TIMESTAMPTZ,
  allow_comments BOOLEAN DEFAULT false,
  view_count INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_accessed_at TIMESTAMPTZ
);

-- ==============================================
-- INDEXES FOR PERFORMANCE
-- ==============================================

CREATE INDEX IF NOT EXISTS idx_organizations_slug ON organizations(slug);
CREATE INDEX IF NOT EXISTS idx_organization_members_org ON organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_organization_members_user ON organization_members(user_id);

CREATE INDEX IF NOT EXISTS idx_workspaces_org ON workspaces(organization_id);
CREATE INDEX IF NOT EXISTS idx_workspaces_created_by ON workspaces(created_by);

CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace ON workspace_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON workspace_members(user_id);

CREATE INDEX IF NOT EXISTS idx_documents_workspace ON documents(workspace_id);
CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(type);
CREATE INDEX IF NOT EXISTS idx_documents_created_by ON documents(created_by);

CREATE INDEX IF NOT EXISTS idx_document_versions_document ON document_versions(document_id);

CREATE INDEX IF NOT EXISTS idx_comments_document ON comments(document_id);
CREATE INDEX IF NOT EXISTS idx_comments_author ON comments(author_id);
CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_id);

CREATE INDEX IF NOT EXISTS idx_traceability_source ON traceability_links(source_document_id);
CREATE INDEX IF NOT EXISTS idx_traceability_target ON traceability_links(target_document_id);

CREATE INDEX IF NOT EXISTS idx_ai_sessions_workspace ON ai_sessions(workspace_id);
CREATE INDEX IF NOT EXISTS idx_ai_sessions_user ON ai_sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_ai_messages_session ON ai_messages(session_id);

CREATE INDEX IF NOT EXISTS idx_ai_generations_workspace ON ai_generations(workspace_id);
CREATE INDEX IF NOT EXISTS idx_ai_generations_agent_type ON ai_generations(agent_type);

CREATE INDEX IF NOT EXISTS idx_document_embeddings_document ON document_embeddings(document_id);
CREATE INDEX IF NOT EXISTS idx_document_embeddings_vector ON document_embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

CREATE INDEX IF NOT EXISTS idx_github_connections_workspace ON github_connections(workspace_id);
CREATE INDEX IF NOT EXISTS idx_github_syncs_connection ON github_syncs(connection_id);

CREATE INDEX IF NOT EXISTS idx_jira_connections_workspace ON jira_connections(workspace_id);

CREATE INDEX IF NOT EXISTS idx_exports_workspace ON exports(workspace_id);
CREATE INDEX IF NOT EXISTS idx_exports_created_by ON exports(created_by);

CREATE INDEX IF NOT EXISTS idx_pending_changes_workspace ON pending_changes(workspace_id);
CREATE INDEX IF NOT EXISTS idx_pending_changes_target_doc ON pending_changes(target_document_id);

CREATE INDEX IF NOT EXISTS idx_document_shares_document ON document_shares(document_id);
CREATE INDEX IF NOT EXISTS idx_document_shares_token ON document_shares(share_token);
CREATE INDEX IF NOT EXISTS idx_pending_changes_status ON pending_changes(status);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);

CREATE INDEX IF NOT EXISTS idx_audit_logs_org ON audit_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_workspace ON audit_logs(workspace_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);

CREATE INDEX IF NOT EXISTS idx_invitations_workspace ON invitations(workspace_id);
CREATE INDEX IF NOT EXISTS idx_invitations_email ON invitations(email);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON invitations(token);

-- ==============================================
-- FUNCTIONS AND TRIGGERS
-- ==============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to relevant tables
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_organizations_updated_at') THEN
    CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_users_updated_at') THEN
    CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_workspaces_updated_at') THEN
    CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON workspaces
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_documents_updated_at') THEN
    CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_comments_updated_at') THEN
    CREATE TRIGGER update_comments_updated_at BEFORE UPDATE ON comments
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_ai_sessions_updated_at') THEN
    CREATE TRIGGER update_ai_sessions_updated_at BEFORE UPDATE ON ai_sessions
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_agent_configs_updated_at') THEN
    CREATE TRIGGER update_agent_configs_updated_at BEFORE UPDATE ON agent_configs
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_github_connections_updated_at') THEN
    CREATE TRIGGER update_github_connections_updated_at BEFORE UPDATE ON github_connections
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_jira_connections_updated_at') THEN
    CREATE TRIGGER update_jira_connections_updated_at BEFORE UPDATE ON jira_connections
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END$$;

-- Function to create notification on mention
CREATE OR REPLACE FUNCTION notify_on_mention()
RETURNS TRIGGER AS $$
DECLARE
  mentioned_user_id TEXT;
  workspace_uuid UUID;
BEGIN
  -- Get workspace_id for the document
  SELECT workspace_id INTO workspace_uuid FROM documents WHERE id = NEW.document_id;

  -- Extract mentioned user IDs and create notifications
  IF jsonb_array_length(NEW.mentions) > 0 THEN
    FOR mentioned_user_id IN SELECT jsonb_array_elements_text(NEW.mentions)
    LOOP
      INSERT INTO notifications (user_id, type, title, message, link, metadata)
      VALUES (
        mentioned_user_id,
        'mention',
        'You were mentioned in a comment',
        LEFT(NEW.content, 100),
        '/workspaces/' || workspace_uuid::text || '/documents/' || NEW.document_id::text,
        jsonb_build_object('comment_id', NEW.id, 'author_id', NEW.author_id)
      );
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'create_mention_notifications') THEN
    CREATE TRIGGER create_mention_notifications AFTER INSERT ON comments
      FOR EACH ROW EXECUTE FUNCTION notify_on_mention();
  END IF;
END$$;

-- ==============================================
-- SEED DATA (for development)
-- ==============================================

-- Note: In production, this will be empty
-- Users will be created via Clerk webhooks
-- Organizations will be created via onboarding flow

COMMENT ON SCHEMA public IS 'SpecOrchestrator Enterprise Database Schema v1.0';
