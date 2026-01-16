import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createJiraIssuesBatch, mapTasksToJiraIssues } from '@specorchestrator/integrations-jira';
import { decryptToken } from '@specorchestrator/shared';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
  getWorkspaceWithAccess,
  createAuditLog,
} from '@/lib/api-helpers';
import type { JiraExportRequest } from '@/types/api-requests';

interface Task {
  id: string;
  title: string;
  priority: string;
  description: string;
}

// POST /api/integrations/jira/export - Export tasks to Jira
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const { workspaceId, documentId } = body as JiraExportRequest;

  if (!workspaceId || !documentId) {
    throw new Error('workspaceId and documentId are required');
  }

  // Check workspace access
  const workspace = await getWorkspaceWithAccess(userId, workspaceId);

  const supabase = createServiceClient();

  // Get Jira connection
  const { data: jiraConnection, error: connError } = await supabase
    .from('jira_connections')
    .select('*')
    .eq('workspace_id', workspaceId)
    .single();

  if (connError || !jiraConnection) {
    throw new Error('Jira not connected for this workspace');
  }

  // Get engineering document
  const { data: document } = await supabase
    .from('documents')
    .select('*')
    .eq('id', documentId)
    .eq('workspace_id', workspaceId)
    .eq('type', 'engineering')
    .single();

  if (!document) {
    throw new Error('Engineering document not found');
  }

  // Parse tasks from document content
  const content = document.metadata?.initialContent || '';
  const tasks = parseTasksFromContent(content);

  if (tasks.length === 0) {
    throw new Error('No tasks found in document');
  }

  // Decrypt API token using AES-256-GCM
  const apiToken = decryptToken(jiraConnection.access_token_encrypted);

  const host = new URL(jiraConnection.jira_url).host;

  // Convert tasks to Jira issues
  const jiraIssues = mapTasksToJiraIssues(tasks);

  // Create issues in Jira
  const result = await createJiraIssuesBatch(
    {
      host,
      email: jiraConnection.email,
      apiToken,
    },
    jiraConnection.project_key,
    jiraIssues
  );

  // Create export record
  await supabase.from('exports').insert({
    workspace_id: workspaceId,
    document_ids: [documentId],
    export_type: 'jira',
    status: result.errors.length === 0 ? 'completed' : 'completed',
    metadata: {
      issuesCreated: result.created.length,
      errors: result.errors.length,
      jiraProjectKey: jiraConnection.project_key,
    },
    created_by: userId,
    completed_at: new Date().toISOString(),
  });

  // Create audit log
  await createAuditLog({
    organizationId: workspace.organization_id,
    workspaceId,
    userId,
    action: 'jira.export',
    resourceType: 'export',
    resourceId: documentId,
    metadata: {
      issuesCreated: result.created.length,
      errors: result.errors.length,
    },
    req,
  });

  return NextResponse.json({
    success: true,
    created: result.created.length,
    errors: result.errors,
    issues: result.created,
  });
});

/**
 * Parse tasks from engineering plan content
 */
function parseTasksFromContent(content: string): Task[] {
  const tasks: Task[] = [];
  const lines = content.split('\n');

  const taskRegex = /TASK-(\d+)[:\s]+(.+?)(?:\(Priority:\s*(P\d|High|Medium|Low)\))?/i;

  for (const line of lines) {
    const match = line.match(taskRegex);
    if (match) {
      tasks.push({
        id: `TASK-${match[1]}`,
        title: match[2].trim(),
        priority: match[3] || 'Medium',
        description: '', // Could extract from subsequent lines
      });
    }
  }

  return tasks;
}
