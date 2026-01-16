import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  exportTasksToCSV,
  exportRequirementsToCSV,
  extractTasksFromMarkdown,
  extractRequirementsFromMarkdown,
} from '@/lib/export/csv-generator';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
} from '@/lib/api-helpers';
import type { ExportCSVRequest } from '@/types/api-requests';

// POST /api/export/csv - Export tasks/requirements as CSV
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const { documentId, exportType } = body as ExportCSVRequest;

  if (!documentId || !exportType) {
    throw new Error('documentId and exportType are required');
  }

  const supabase = createServiceClient();

  // Get document with access check
  const { data: document } = await supabase
    .from('documents')
    .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
    .eq('id', documentId)
    .eq('workspaces.workspace_members.user_id', userId)
    .single();

  if (!document) {
    throw new Error('Document not found or access denied');
  }

  // Get document content
  const content = document.metadata?.initialContent || '';

  let csv: string;
  let filename: string;

  if (exportType === 'tasks') {
    const tasks = extractTasksFromMarkdown(content);
    csv = exportTasksToCSV(tasks);
    filename = `${document.title}-tasks.csv`;
  } else if (exportType === 'requirements') {
    const requirements = extractRequirementsFromMarkdown(content);
    csv = exportRequirementsToCSV(requirements);
    filename = `${document.title}-requirements.csv`;
  } else {
    throw new Error('Invalid export type. Use "tasks" or "requirements"');
  }

  // Create export record
  await supabase.from('exports').insert({
    workspace_id: document.workspace_id,
    document_ids: [documentId],
    export_type: 'csv',
    status: 'completed',
    metadata: { exportType },
    created_by: userId,
    completed_at: new Date().toISOString(),
  });

  // Return CSV as download
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
});
