import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { exportAsMarkdown } from '@/lib/export/markdown-converter';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
} from '@/lib/api-helpers';
import type { ExportMarkdownRequest } from '@/types/api-requests';

// POST /api/export/markdown - Export document as Markdown
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const { documentId } = body as ExportMarkdownRequest;

  if (!documentId) {
    throw new Error('documentId is required');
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
  const content = document.metadata?.initialContent || '# ' + document.title;

  // Get author info
  const { data: author } = await supabase
    .from('users')
    .select('full_name')
    .eq('id', document.created_by)
    .single();

  // Export as Markdown
  const markdown = exportAsMarkdown({
    title: document.title,
    content,
    includeMetadata: true,
    metadata: {
      author: author?.full_name || 'Unknown',
      created: document.created_at,
      version: document.current_version,
    },
  });

  // Create export record
  await supabase.from('exports').insert({
    workspace_id: document.workspace_id,
    document_ids: [documentId],
    export_type: 'markdown',
    status: 'completed',
    created_by: userId,
    completed_at: new Date().toISOString(),
  });

  // Return Markdown as download
  return new NextResponse(markdown, {
    headers: {
      'Content-Type': 'text/markdown',
      'Content-Disposition': `attachment; filename="${document.title}.md"`,
    },
  });
});
