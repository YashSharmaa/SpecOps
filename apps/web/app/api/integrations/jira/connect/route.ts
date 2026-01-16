import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { testJiraConnection } from '@specorchestrator/integrations-jira';
import { encryptToken } from '@specorchestrator/shared';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
  getWorkspaceWithAccess,
  createAuditLog,
} from '@/lib/api-helpers';
import type { JiraConnectRequest } from '@/types/api-requests';

// POST /api/integrations/jira/connect - Connect Jira project
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const { workspaceId, jiraUrl, projectKey, email, apiToken } = body as JiraConnectRequest;

  if (!workspaceId || !jiraUrl || !projectKey || !email || !apiToken) {
    throw new Error('All fields are required');
  }

  // Check workspace access
  const workspace = await getWorkspaceWithAccess(userId, workspaceId);

  // Test connection
  const host = new URL(jiraUrl).host;
  const isValid = await testJiraConnection({
    host,
    email,
    apiToken,
  });

  if (!isValid) {
    throw new Error('Failed to connect to Jira. Please check your credentials.');
  }

  const supabase = createServiceClient();

  // Encrypt API token using AES-256-GCM
  const encryptedToken = encryptToken(apiToken);

  // Create or update connection
  const { data: connection, error } = await supabase
    .from('jira_connections')
    .upsert(
      {
        workspace_id: workspaceId,
        jira_url: jiraUrl,
        project_key: projectKey,
        email,
        access_token_encrypted: encryptedToken,
        created_by: userId,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: 'workspace_id,project_key',
      }
    )
    .select()
    .single();

  if (error) {
    throw new Error('Failed to save Jira connection');
  }

  // Create audit log
  await createAuditLog({
    organizationId: workspace.organization_id,
    workspaceId,
    userId,
    action: 'jira.connected',
    resourceType: 'jira_connection',
    resourceId: connection.id,
    metadata: {
      jiraUrl,
      projectKey,
    },
    req,
  });

  return NextResponse.json(connection, { status: 201 });
});

// GET /api/integrations/jira/connect - Get Jira connection
export const GET = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const url = new URL(req.url);
  const workspaceId = url.searchParams.get('workspaceId');

  if (!workspaceId) {
    throw new Error('workspaceId query parameter is required');
  }

  // Check workspace access
  await getWorkspaceWithAccess(userId, workspaceId);

  const supabase = createServiceClient();

  const { data: connection } = await supabase
    .from('jira_connections')
    .select('id, jira_url, project_key, email, created_at, updated_at')
    .eq('workspace_id', workspaceId)
    .single();

  return NextResponse.json({ connection });
});
