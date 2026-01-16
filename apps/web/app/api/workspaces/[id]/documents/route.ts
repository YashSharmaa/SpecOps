import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
  parseBody,
  getWorkspaceWithAccess,
  getPaginationParams,
  createAuditLog,
} from '@/lib/api-helpers';
import {
  createDocumentSchema,
  validateSchema,
} from '@specorchestrator/shared';

// GET /api/workspaces/[id]/documents - List workspace documents
export const GET = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: workspaceId } = await context.params;
    const { limit, offset } = getPaginationParams(req);

    // Check access
    await getWorkspaceWithAccess(userId, workspaceId);

    const supabase = createServiceClient();

    // Get query filters
    const url = new URL(req.url);
    const type = url.searchParams.get('type');
    const status = url.searchParams.get('status');

    let query = supabase
      .from('documents')
      .select('*, created_by_user:users!documents_created_by_fkey(*)', { count: 'exact' })
      .eq('workspace_id', workspaceId);

    if (type) {
      query = query.eq('type', type);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data: documents, error, count } = await query
      .order('updated_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw new Error('Failed to fetch documents');
    }

    return NextResponse.json({
      documents: documents || [],
      pagination: {
        total: count || 0,
        limit,
        offset,
        hasMore: (count || 0) > offset + limit,
      },
    });
  }
);

// POST /api/workspaces/[id]/documents - Create new document
export const POST = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: workspaceId } = await context.params;
    const body = await parseBody(req);

    // Check access
    const workspace = await getWorkspaceWithAccess(userId, workspaceId);

    // Validate request body
    const data = validateSchema(createDocumentSchema, body);

    const supabase = createServiceClient();

    // Create document
    const { data: document, error } = await supabase
      .from('documents')
      .insert({
        workspace_id: workspaceId,
        type: data.type,
        title: data.title,
        created_by: userId,
        last_edited_by: userId,
      })
      .select()
      .single();

    if (error) {
      throw new Error('Failed to create document');
    }

    // Initialize empty Y.js document state
    const { error: ydocError } = await supabase
      .from('document_ydoc_state')
      .insert({
        document_id: document.id,
        ydoc_state: Buffer.from([]), // Empty Y.js state
      });

    if (ydocError) {
      // Rollback document creation
      await supabase.from('documents').delete().eq('id', document.id);
      throw new Error('Failed to initialize document state');
    }

    // Create audit log
    await createAuditLog({
      organizationId: workspace.organization_id,
      workspaceId,
      userId,
      action: 'document.created',
      resourceType: 'document',
      resourceId: document.id,
      metadata: {
        title: document.title,
        type: document.type,
      },
      req,
    });

    return NextResponse.json(document, { status: 201 });
  }
);
