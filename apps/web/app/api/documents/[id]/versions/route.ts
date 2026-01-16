import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
  parseBody,
  getPaginationParams,
} from '@/lib/api-helpers';
import { NotFoundError } from '@specorchestrator/shared';
import type { CreateVersionRequest } from '@/types/api-requests';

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

// GET /api/documents/[id]/versions - List document versions
export const GET = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;
    const { limit, offset } = getPaginationParams(req);

    // Check access
    await checkDocumentAccess(userId, documentId);

    const supabase = createServiceClient();

    const { data: versions, error, count } = await supabase
      .from('document_versions')
      .select('id, version_number, label, created_at, created_by, changes_summary, users!document_versions_created_by_fkey(id, full_name, avatar_url)', {
        count: 'exact',
      })
      .eq('document_id', documentId)
      .order('version_number', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw new Error('Failed to fetch versions');
    }

    return NextResponse.json({
      versions: versions || [],
      pagination: {
        total: count || 0,
        limit,
        offset,
        hasMore: (count || 0) > offset + limit,
      },
    });
  }
);

// POST /api/documents/[id]/versions - Create new version (snapshot)
export const POST = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;
    const body = await parseBody(req) as CreateVersionRequest;

    // Check access
    await checkDocumentAccess(userId, documentId);

    const supabase = createServiceClient();

    // Get current Y.js state
    const { data: ydocState } = await supabase
      .from('document_ydoc_state')
      .select('ydoc_state')
      .eq('document_id', documentId)
      .single();

    // Get next version number
    const { data: latestVersion } = await supabase
      .from('document_versions')
      .select('version_number')
      .eq('document_id', documentId)
      .order('version_number', { ascending: false })
      .limit(1)
      .single();

    const nextVersion = (latestVersion?.version_number || 0) + 1;

    // Create version snapshot
    const { data: version, error } = await supabase
      .from('document_versions')
      .insert({
        document_id: documentId,
        version_number: nextVersion,
        snapshot_ydoc: ydocState?.ydoc_state,
        snapshot_html: body.html || null,
        snapshot_markdown: body.markdown || null,
        changes_summary: body.changesSummary || null,
        label: body.label || null,
        created_by: userId,
      })
      .select()
      .single();

    if (error) {
      throw new Error('Failed to create version');
    }

    // Update document's current version
    await supabase
      .from('documents')
      .update({ current_version: nextVersion })
      .eq('id', documentId);

    return NextResponse.json(version, { status: 201 });
  }
);
