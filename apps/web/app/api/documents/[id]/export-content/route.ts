import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser, parseBody } from '@/lib/api-helpers';
import { NotFoundError } from '@specorchestrator/shared';

// POST /api/documents/[id]/export-content - Export editor content to metadata for AI processing
export const POST = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;
    const body = await parseBody(req);
    const { content } = body as { content: string };

    if (!content) {
      throw new Error('Content is required');
    }

    const supabase = createServiceClient();

    // Verify document access
    const { data: document } = await supabase
      .from('documents')
      .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
      .eq('id', documentId)
      .eq('workspaces.workspace_members.user_id', userId)
      .single();

    if (!document) {
      throw new NotFoundError('Document');
    }

    // Save content to metadata for AI access
    const { error } = await supabase
      .from('documents')
      .update({
        metadata: {
          ...document.metadata,
          aiReadableContent: content,
          lastExportedAt: new Date().toISOString(),
        },
      })
      .eq('id', documentId);

    if (error) {
      throw new Error('Failed to export content');
    }

    return NextResponse.json({
      success: true,
      message: 'Content exported successfully',
      contentLength: content.length,
    });
  }
);
