import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { verifyGitHubToken } from '@specorchestrator/integrations-github';
import { encryptToken } from '@specorchestrator/shared';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
  getWorkspaceWithAccess,
  createAuditLog,
} from '@/lib/api-helpers';
import type { GitHubConnectRequest } from '@/types/api-requests';

// POST /api/integrations/github/connect - Connect GitHub repository
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const { workspaceId, repoUrl, branch, accessToken } = body as GitHubConnectRequest;

  if (!workspaceId || !repoUrl || !accessToken) {
    throw new Error('workspaceId, repoUrl, and accessToken are required');
  }

  // Check workspace access
  const workspace = await getWorkspaceWithAccess(userId, workspaceId);

  // Verify token
  const isValid = await verifyGitHubToken(accessToken);
  if (!isValid) {
    throw new Error('Invalid GitHub access token');
  }

  // Parse repo URL
  const match = repoUrl.match(/github\.com\/([^/]+)\/([^/]+)/);
  if (!match) {
    throw new Error('Invalid GitHub repository URL');
  }

  const [, owner, repoName] = match;

  const supabase = createServiceClient();

  // Encrypt token using AES-256-GCM
  const encryptedToken = encryptToken(accessToken);

  // Create or update connection
  const { data: connection, error } = await supabase
    .from('github_connections')
    .upsert({
      workspace_id: workspaceId,
      repo_owner: owner,
      repo_name: repoName.replace('.git', ''),
      repo_url: repoUrl,
      branch: branch || 'main',
      access_token_encrypted: encryptedToken,
      created_by: userId,
    })
    .select()
    .single();

  if (error) {
    throw new Error('Failed to create GitHub connection');
  }

  // Create audit log
  await createAuditLog({
    organizationId: workspace.organization_id,
    workspaceId,
    userId,
    action: 'github.connected',
    resourceType: 'github_connection',
    resourceId: connection.id,
    metadata: { repoUrl, branch },
    req,
  });

  return NextResponse.json({
    ...connection,
    access_token_encrypted: undefined, // Don't send token back
  });
});

// GET /api/integrations/github/connect - Get GitHub connection for workspace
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
    .from('github_connections')
    .select('id, workspace_id, repo_owner, repo_name, repo_url, branch, last_sync_at, created_at')
    .eq('workspace_id', workspaceId)
    .single();

  return NextResponse.json({ connection });
});
