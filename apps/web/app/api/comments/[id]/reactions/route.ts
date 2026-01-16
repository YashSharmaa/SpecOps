import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser, parseBody } from '@/lib/api-helpers';
import { NotFoundError } from '@specorchestrator/shared';

interface ReactionRow {
  reaction: string;
  user_id: string;
  users?: {
    full_name: string | null;
    avatar_url: string | null;
  } | null;
}

// POST /api/comments/[id]/reactions - Add reaction to comment
export const POST = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: commentId } = await context.params;
    const body = await parseBody(req) as { reaction: string };

    const supabase = createServiceClient();

    // Verify comment exists
    const { data: comment } = await supabase
      .from('comments')
      .select('id')
      .eq('id', commentId)
      .single();

    if (!comment) {
      throw new NotFoundError('Comment');
    }

    // Add or toggle reaction
    const { data: existing } = await supabase
      .from('comment_reactions')
      .select('id')
      .eq('comment_id', commentId)
      .eq('user_id', userId)
      .eq('reaction', body.reaction)
      .single();

    if (existing) {
      // Remove reaction if it already exists (toggle off)
      await supabase
        .from('comment_reactions')
        .delete()
        .eq('id', existing.id);

      return NextResponse.json({ removed: true });
    }

    // Add new reaction
    const { data: reaction, error } = await supabase
      .from('comment_reactions')
      .insert({
        comment_id: commentId,
        user_id: userId,
        reaction: body.reaction,
      })
      .select()
      .single();

    if (error) {
      throw new Error('Failed to add reaction');
    }

    return NextResponse.json(reaction, { status: 201 });
  }
);

// GET /api/comments/[id]/reactions - Get reactions for a comment
export const GET = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    await getCurrentUser();
    const { id: commentId } = await context.params;

    const supabase = createServiceClient();

    const { data: reactions, error } = await supabase
      .from('comment_reactions')
      .select('reaction, user_id, users!comment_reactions_user_id_fkey(full_name, avatar_url)')
      .eq('comment_id', commentId);

    if (error) {
      throw new Error('Failed to fetch reactions');
    }

    // Group by reaction type
    const typedReactions = reactions as unknown as ReactionRow[];
    const grouped = (typedReactions || []).reduce((acc, r) => {
      if (!acc[r.reaction]) {
        acc[r.reaction] = [];
      }
      const users = r.users || { full_name: null, avatar_url: null };
      acc[r.reaction].push({
        userId: r.user_id,
        userName: users.full_name || 'Unknown',
        avatarUrl: users.avatar_url || undefined,
      });
      return acc;
    }, {} as Record<string, Array<{ userId: string; userName: string; avatarUrl?: string }>>);

    return NextResponse.json({ reactions: grouped });
  }
);
