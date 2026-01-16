import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { syncDocumentsToGitHub } from '@specorchestrator/integrations-github';
import { decryptToken } from '@specorchestrator/shared';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
  getWorkspaceWithAccess,
  createAuditLog,
} from '@/lib/api-helpers';
import type { GitHubPushRequest } from '@/types/api-requests';

// POST /api/integrations/github/push - Push documents to GitHub
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const { workspaceId, documentIds } = body as GitHubPushRequest;

  if (!workspaceId) {
    throw new Error('workspaceId is required');
  }

  // Check workspace access
  const workspace = await getWorkspaceWithAccess(userId, workspaceId);

  const supabase = createServiceClient();

  // Get GitHub connection
  const { data: connection } = await supabase
    .from('github_connections')
    .select('*')
    .eq('workspace_id', workspaceId)
    .single();

  if (!connection) {
    throw new Error('No GitHub connection found for this workspace');
  }

  // Decrypt token using AES-256-GCM
  const accessToken = decryptToken(connection.access_token_encrypted);

  // Get documents to push
  let documentsQuery = supabase
    .from('documents')
    .select('id, title, type')
    .eq('workspace_id', workspaceId);

  if (documentIds && documentIds.length > 0) {
    documentsQuery = documentsQuery.in('id', documentIds);
  }

  const { data: documents } = await documentsQuery;

  if (!documents || documents.length === 0) {
    throw new Error('No documents found to push');
  }

  // Get document content (from Y.js state or metadata)
  // For now, we'll use metadata.initialContent if available
  const documentsWithContent = await Promise.all(
    documents.map(async (doc) => {
      const { data: fullDoc } = await supabase
        .from('documents')
        .select('metadata')
        .eq('id', doc.id)
        .single();

      return {
        id: doc.id,
        title: doc.title,
        type: doc.type,
        content: fullDoc?.metadata?.initialContent || '# ' + doc.title + '\n\n*Content will be synced from editor*',
      };
    })
  );

  // Get user info for commit author
  const { data: user } = await supabase
    .from('users')
    .select('full_name, email')
    .eq('id', userId)
    .single();

  // Push to GitHub
  const result = await syncDocumentsToGitHub({
    accessToken,
    owner: connection.repo_owner,
    repo: connection.repo_name,
    branch: connection.branch,
    documents: documentsWithContent,
    authorName: user?.full_name || 'SpecOrchestrator',
    authorEmail: user?.email || 'noreply@specorchestrator.com',
  });

  if (!result.success) {
    throw new Error(result.error || 'Failed to push to GitHub');
  }

  // Update last sync time
  await supabase
    .from('github_connections')
    .update({ last_sync_at: new Date().toISOString() })
    .eq('id', connection.id);

  // Create sync record
  await supabase.from('github_syncs').insert({
    connection_id: connection.id,
    sync_type: 'push',
    files_changed: documentsWithContent.map((d) => ({
      documentId: d.id,
      title: d.title,
      type: d.type,
    })),
    commit_sha: result.commitSha,
    status: 'completed',
    completed_at: new Date().toISOString(),
  });

  // Create audit log
  await createAuditLog({
    organizationId: workspace.organization_id,
    workspaceId,
    userId,
    action: 'github.pushed',
    resourceType: 'github_sync',
    metadata: {
      filesCount: result.filesCreated,
      commitSha: result.commitSha,
      commitUrl: result.commitUrl,
    },
    req,
  });

  return NextResponse.json({
    success: true,
    filesCreated: result.filesCreated,
    commitSha: result.commitSha,
    commitUrl: result.commitUrl,
  });
});
