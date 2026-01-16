import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
  parseBody,
} from '@/lib/api-helpers';
import {
  updateCommentSchema,
  validateSchema,
  NotFoundError,
  ForbiddenError,
} from '@specorchestrator/shared';

// PATCH /api/documents/[id]/comments/[commentId] - Update comment
export const PATCH = createDynamicApiHandler(
  async (
    req: NextRequest,
    context: { params: Promise<{ id: string; commentId: string }> }
  ) => {
    const userId = await getCurrentUser();
    const { commentId } = await context.params;
    const body = await parseBody(req);

    const supabase = createServiceClient();

    // Get comment to check ownership
    const { data: existing } = await supabase
      .from('comments')
      .select('author_id')
      .eq('id', commentId)
      .single();

    if (!existing) {
      throw new NotFoundError('Comment');
    }

    // Only author can edit
    if (existing.author_id !== userId) {
      throw new ForbiddenError('You can only edit your own comments');
    }

    // Validate request body
    const data = validateSchema(updateCommentSchema, body);

    // Update comment
    const { data: comment, error } = await supabase
      .from('comments')
      .update({
        content: data.content,
        updated_at: new Date().toISOString(),
      })
      .eq('id', commentId)
      .select('*, author:users!comments_author_id_fkey(*)')
      .single();

    if (error) {
      throw new Error('Failed to update comment');
    }

    return NextResponse.json(comment);
  }
);

// DELETE /api/documents/[id]/comments/[commentId] - Delete comment
export const DELETE = createDynamicApiHandler(
  async (
    _req: NextRequest,
    context: { params: Promise<{ id: string; commentId: string }> }
  ) => {
    const userId = await getCurrentUser();
    const { commentId } = await context.params;

    const supabase = createServiceClient();

    // Get comment to check ownership
    const { data: existing } = await supabase
      .from('comments')
      .select('author_id')
      .eq('id', commentId)
      .single();

    if (!existing) {
      throw new NotFoundError('Comment');
    }

    // Only author can delete
    if (existing.author_id !== userId) {
      throw new ForbiddenError('You can only delete your own comments');
    }

    // Delete comment (will cascade delete replies)
    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId);

    if (error) {
      throw new Error('Failed to delete comment');
    }

    return NextResponse.json({ success: true });
  }
);

// POST /api/documents/[id]/comments/[commentId]/resolve - Mark comment as resolved
export const POST = createDynamicApiHandler(
  async (
    _req: NextRequest,
    context: { params: Promise<{ id: string; commentId: string }> }
  ) => {
    const userId = await getCurrentUser();
    const { commentId } = await context.params;

    const supabase = createServiceClient();

    // Resolve comment
    const { data: comment, error } = await supabase
      .from('comments')
      .update({
        resolved: true,
        resolved_by: userId,
        resolved_at: new Date().toISOString(),
      })
      .eq('id', commentId)
      .select('*, author:users!comments_author_id_fkey(*)')
      .single();

    if (error) {
      throw new Error('Failed to resolve comment');
    }

    return NextResponse.json(comment);
  }
);
