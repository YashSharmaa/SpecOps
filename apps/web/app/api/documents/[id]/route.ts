import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
  parseBody,
  createAuditLog,
} from '@/lib/api-helpers';
import {
  updateDocumentSchema,
  validateSchema,
  NotFoundError,
} from '@specorchestrator/shared';

// Helper to check document access
async function checkDocumentAccess(userId: string, documentId: string) {
  const supabase = createServiceClient();

  const { data: document } = await supabase
    .from('documents')
    .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
    .eq('id', documentId)
    .eq('workspaces.workspace_members.user_id', userId)
    .single();

  if (!document) {
    throw new NotFoundError('Document');
  }

  return document;
}

// GET /api/documents/[id] - Get document details
export const GET = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;

    const document = await checkDocumentAccess(userId, documentId);

    const supabase = createServiceClient();

    // Get comment count
    const { count: commentCount } = await supabase
      .from('comments')
      .select('*', { count: 'exact', head: true })
      .eq('document_id', documentId);

    // Get version count
    const { count: versionCount } = await supabase
      .from('document_versions')
      .select('*', { count: 'exact', head: true })
      .eq('document_id', documentId);

    // Get latest version
    const { data: latestVersion } = await supabase
      .from('document_versions')
      .select('*')
      .eq('document_id', documentId)
      .order('version_number', { ascending: false })
      .limit(1)
      .single();

    return NextResponse.json({
      ...document,
      stats: {
        commentCount: commentCount || 0,
        versionCount: versionCount || 0,
      },
      latestVersion,
    });
  }
);

// PATCH /api/documents/[id] - Update document
export const PATCH = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;
    const body = await parseBody(req);

    // Check access
    const doc = await checkDocumentAccess(userId, documentId);

    // Validate request body
    const data = validateSchema(updateDocumentSchema, body);

    const supabase = createServiceClient();

    // Update document
    const { data: document, error } = await supabase
      .from('documents')
      .update({
        ...data,
        last_edited_by: userId,
        last_edited_at: new Date().toISOString(),
      })
      .eq('id', documentId)
      .select()
      .single();

    if (error) {
      throw new Error('Failed to update document');
    }

    // Create audit log
    await createAuditLog({
      workspaceId: doc.workspaces.id,
      userId,
      action: 'document.updated',
      resourceType: 'document',
      resourceId: documentId,
      changes: data,
      req,
    });

    return NextResponse.json(document);
  }
);

// DELETE /api/documents/[id] - Delete document
export const DELETE = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;

    // Check access
    const doc = await checkDocumentAccess(userId, documentId);

    const supabase = createServiceClient();

    // Delete document (will cascade delete ydoc_state, versions, comments, etc.)
    const { error } = await supabase
      .from('documents')
      .delete()
      .eq('id', documentId);

    if (error) {
      throw new Error('Failed to delete document');
    }

    // Create audit log
    await createAuditLog({
      workspaceId: doc.workspaces.id,
      userId,
      action: 'document.deleted',
      resourceType: 'document',
      resourceId: documentId,
      metadata: {
        title: doc.title,
        type: doc.type,
      },
      req,
    });

    return NextResponse.json({ success: true });
  }
);
