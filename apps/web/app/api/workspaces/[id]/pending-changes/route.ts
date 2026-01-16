import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser, getWorkspaceWithAccess } from '@/lib/api-helpers';

// GET /api/workspaces/[id]/pending-changes - Get pending changes for workspace
export const GET = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: workspaceId } = await context.params;

    // Check access
    await getWorkspaceWithAccess(userId, workspaceId);

    const supabase = createServiceClient();

    const { data: changes, error } = await supabase
      .from('pending_changes')
      .select(`
        *,
        source_document:documents!pending_changes_source_document_id_fkey(id, title, type),
        target_document:documents!pending_changes_target_document_id_fkey(id, title, type)
      `)
      .eq('workspace_id', workspaceId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error('Failed to fetch pending changes');
    }

    return NextResponse.json({ changes: changes || [] });
  }
);
