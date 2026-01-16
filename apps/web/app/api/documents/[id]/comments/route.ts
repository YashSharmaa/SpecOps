import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
  parseBody,
  getPaginationParams,
} from '@/lib/api-helpers';
import {
  createCommentSchema,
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

// GET /api/documents/[id]/comments - List comments
export const GET = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;
    const { limit, offset } = getPaginationParams(req);

    // Check access
    await checkDocumentAccess(userId, documentId);

    const supabase = createServiceClient();

    // Get only top-level comments (no parent)
    const { data: comments, error, count } = await supabase
      .from('comments')
      .select('*, author:users!comments_author_id_fkey(*), replies:comments!parent_id(count)', {
        count: 'exact',
      })
      .eq('document_id', documentId)
      .is('parent_id', null)
      .eq('resolved', false)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      throw new Error('Failed to fetch comments');
    }

    return NextResponse.json({
      comments: comments || [],
      pagination: {
        total: count || 0,
        limit,
        offset,
        hasMore: (count || 0) > offset + limit,
      },
    });
  }
);

// POST /api/documents/[id]/comments - Create comment
export const POST = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;
    const body = await parseBody(req);

    // Check access
    await checkDocumentAccess(userId, documentId);

    // Validate request body
    const data = validateSchema(createCommentSchema, body);

    const supabase = createServiceClient();

    // Create comment
    const { data: comment, error } = await supabase
      .from('comments')
      .insert({
        document_id: documentId,
        parent_id: data.parentId,
        content: data.content,
        position: data.position,
        mentions: data.mentions || [],
        author_id: userId,
      })
      .select('*, author:users!comments_author_id_fkey(*)')
      .single();

    if (error) {
      throw new Error('Failed to create comment');
    }

    // Mentions will trigger notifications via database trigger

    return NextResponse.json(comment, { status: 201 });
  }
);
