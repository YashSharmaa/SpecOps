import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
} from '@/lib/api-helpers';

interface GeneratedDocumentSummary {
  id: string;
  type: string;
  title: string;
  created_at: string;
}

// GET /api/ai/multi-agent/status/[jobId] - Check generation status
export const GET = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ jobId: string }> }) => {
    const userId = await getCurrentUser();
    const { jobId } = await context.params;

    const supabase = createServiceClient();

    // Get generation record
    const { data: generation } = await supabase
      .from('ai_generations')
      .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
      .eq('input_context->jobId', jobId)
      .eq('workspaces.workspace_members.user_id', userId)
      .single();

    if (!generation) {
      throw new Error('Generation job not found or access denied');
    }

    // If completed, get generated documents
    let documents: GeneratedDocumentSummary[] = [];
    if (generation.status === 'completed') {
      const { data: docs } = await supabase
        .from('documents')
        .select('id, type, title, created_at')
        .eq('workspace_id', generation.workspace_id)
        .eq('metadata->generatedBy', 'ai')
        .order('created_at', { ascending: false })
        .limit(10);

      documents = (docs as unknown as GeneratedDocumentSummary[]) || [];
    }

    return NextResponse.json({
      jobId,
      status: generation.status,
      workspaceId: generation.workspace_id,
      documents,
      error: generation.error_message,
      metadata: generation.output_metadata,
      createdAt: generation.created_at,
    });
  }
);
