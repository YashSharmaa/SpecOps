/**
 * Shared type definitions for Supabase query responses
 * This eliminates the need for `any` type assertions
 */

export interface Organization {
  id: string;
  name: string;
  slug: string;
  subscription_tier: 'free' | 'professional' | 'enterprise';
  stripe_customer_id?: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  is_system: boolean;
  permissions: string[];
}

export interface Workspace {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  status: 'active' | 'archived' | 'deleted';
  metadata: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role_id: string;
  added_by: string | null;
  added_at: string;
  users?: User;
  roles?: Role;
  workspaces?: Workspace;
}

export interface Document {
  id: string;
  workspace_id: string;
  type: string;
  title: string;
  status: 'draft' | 'in_review' | 'approved' | 'archived';
  current_version: number;
  metadata: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  last_edited_by: string | null;
  last_edited_at: string;
}

export interface Comment {
  id: string;
  document_id: string;
  parent_id: string | null;
  author_id: string;
  content: string;
  position: Record<string, unknown> | null;
  resolved: boolean;
  resolved_by: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  author?: User;
}

export interface AISession {
  id: string;
  workspace_id: string;
  user_id: string;
  session_type: string;
  context: Record<string, unknown>;
  status: string;
  created_at: string;
  completed_at: string | null;
}

export interface AIGeneration {
  id: string;
  workspace_id: string;
  agent_type: string;
  input_context: Record<string, unknown>;
  output_content: string | null;
  output_metadata: Record<string, unknown> | null;
  model_used: string | null;
  tokens_used: number | null;
  cost_usd: number | null;
  status: string;
  error_message: string | null;
  created_at: string;
}

export interface GitHubConnection {
  id: string;
  workspace_id: string;
  repo_owner: string;
  repo_name: string;
  repo_url: string;
  branch: string;
  access_token_encrypted: string;
  created_by: string;
  last_sync_at: string | null;
  created_at: string;
}

export interface JiraConnection {
  id: string;
  workspace_id: string;
  jira_url: string;
  project_key: string;
  email: string;
  access_token_encrypted: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Invitation {
  id: string;
  workspace_id: string;
  email: string;
  role_id: string;
  token: string;
  status: 'pending' | 'accepted' | 'expired' | 'revoked';
  invited_by: string;
  expires_at: string;
  accepted_by: string | null;
  accepted_at: string | null;
  created_at: string;
  workspaces?: Workspace;
  roles?: Role;
}

export interface AuditLog {
  id: string;
  organization_id: string | null;
  workspace_id: string | null;
  user_id: string;
  action: string;
  resource_type: string | null;
  resource_id: string | null;
  changes: Record<string, unknown> | null;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
  users?: User;
}

// Joined query results
export interface OrganizationMemberWithOrg {
  role: string;
  organizations: Organization;
}

export interface WorkspaceWithOrgAndMembers extends Workspace {
  organizations: Organization;
  workspace_members: { user_id: string }[];
}

export interface DocumentWithUser extends Document {
  created_by_user?: User;
}

export interface WorkspaceMemberWithDetails extends WorkspaceMember {
  users: User;
  roles: Role;
}
