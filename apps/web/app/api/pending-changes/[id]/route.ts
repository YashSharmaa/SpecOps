import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser, parseBody, createAuditLog } from '@/lib/api-helpers';
import { NotFoundError } from '@specorchestrator/shared';

// PATCH /api/pending-changes/[id] - Review pending change
export const PATCH = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: changeId } = await context.params;
    const body = await parseBody(req) as { status: string; comment?: string };

    const supabase = createServiceClient();

    // Get the change
    const { data: change } = await supabase
      .from('pending_changes')
      .select('*, workspaces!inner(*, workspace_members!inner(user_id)), target_document:documents!pending_changes_target_document_id_fkey(*)')
      .eq('id', changeId)
      .eq('workspaces.workspace_members.user_id', userId)
      .single();

    if (!change) {
      throw new NotFoundError('Pending change');
    }

    // Update change status
    const { data: updated, error } = await supabase
      .from('pending_changes')
      .update({
        status: body.status,
        reviewed_by: userId,
        reviewed_at: new Date().toISOString(),
        review_comment: body.comment || null,
      })
      .eq('id', changeId)
      .select()
      .single();

    if (error) {
      throw new Error('Failed to update pending change');
    }

    // If accepted, apply the change to the target document
    if (body.status === 'accepted' && change.proposed_content) {
      // Get current document metadata
      const currentMetadata = change.target_document.metadata || {};

      // Update document with proposed content
      // In a real implementation, this would merge the change into the Y.js document
      // For now, we'll append it to the metadata for manual application
      await supabase
        .from('documents')
        .update({
          metadata: {
            ...currentMetadata,
            pendingChanges: [
              ...(currentMetadata.pendingChanges || []),
              {
                changeId: change.id,
                sectionId: change.section_id,
                content: change.proposed_content,
                appliedAt: new Date().toISOString(),
              },
            ],
          },
          last_edited_by: userId,
          last_edited_at: new Date().toISOString(),
        })
        .eq('id', change.target_document_id);
    }

    // Create audit log
    await createAuditLog({
      workspaceId: change.workspace_id,
      userId,
      action: `pending_change.${body.status}`,
      resourceType: 'pending_change',
      resourceId: changeId,
      metadata: {
        changeType: change.change_type,
        targetDocumentId: change.target_document_id,
      },
      req,
    });

    return NextResponse.json(updated);
  }
);

// DELETE /api/pending-changes/[id] - Delete pending change
export const DELETE = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: changeId } = await context.params;

    const supabase = createServiceClient();

    // Get the change
    const { data: change } = await supabase
      .from('pending_changes')
      .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
      .eq('id', changeId)
      .eq('workspaces.workspace_members.user_id', userId)
      .single();

    if (!change) {
      throw new NotFoundError('Pending change');
    }

    // Delete change
    const { error } = await supabase
      .from('pending_changes')
      .delete()
      .eq('id', changeId);

    if (error) {
      throw new Error('Failed to delete pending change');
    }

    return NextResponse.json({ success: true });
  }
);
