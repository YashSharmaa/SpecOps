import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser, createAuditLog } from '@/lib/api-helpers';

// POST /api/documents/[id]/versions/[versionId]/restore - Restore a document version
export const POST = createDynamicApiHandler(
  async (
    req: NextRequest,
    context: { params: Promise<{ id: string; versionId: string }> }
  ) => {
    const userId = await getCurrentUser();
    const { id: documentId, versionId } = await context.params;

    const supabase = createServiceClient();

    // Get the document and verify access
    const { data: document } = await supabase
      .from('documents')
      .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
      .eq('id', documentId)
      .eq('workspaces.workspace_members.user_id', userId)
      .single();

    if (!document) {
      throw new Error('Document not found or access denied');
    }

    // Get the version to restore
    const { data: version, error: versionError } = await supabase
      .from('document_versions')
      .select('*')
      .eq('id', versionId)
      .eq('document_id', documentId)
      .single();

    if (versionError || !version) {
      throw new Error('Version not found');
    }

    // Restore the Y.js snapshot to current state
    if (version.snapshot_ydoc) {
      const { error: stateError } = await supabase
        .from('document_ydoc_state')
        .update({
          ydoc_state: version.snapshot_ydoc,
          updated_at: new Date().toISOString(),
        })
        .eq('document_id', documentId);

      if (stateError) {
        throw new Error('Failed to restore document state');
      }
    }

    // Increment version number
    const newVersionNumber = document.current_version + 1;

    // Update document
    const { error: updateError } = await supabase
      .from('documents')
      .update({
        current_version: newVersionNumber,
        last_edited_by: userId,
        last_edited_at: new Date().toISOString(),
      })
      .eq('id', documentId);

    if (updateError) {
      throw new Error('Failed to update document');
    }

    // Create a new version entry for this restore
    const { error: newVersionError } = await supabase
      .from('document_versions')
      .insert({
        document_id: documentId,
        version_number: newVersionNumber,
        snapshot_html: version.snapshot_html,
        snapshot_markdown: version.snapshot_markdown,
        snapshot_ydoc: version.snapshot_ydoc,
        changes_summary: `Restored from version ${version.version_number}`,
        created_by: userId,
        label: `Restored v${version.version_number}`,
      });

    if (newVersionError) {
      console.error('Failed to create version entry:', newVersionError);
    }

    // Create audit log
    await createAuditLog({
      organizationId: document.workspaces.organization_id,
      workspaceId: document.workspace_id,
      userId,
      action: 'document.version_restored',
      resourceType: 'document',
      resourceId: documentId,
      metadata: {
        restoredFromVersion: version.version_number,
        newVersion: newVersionNumber,
      },
      req,
    });

    return NextResponse.json({
      success: true,
      currentVersion: newVersionNumber,
      restoredFrom: version.version_number,
    });
  }
);
