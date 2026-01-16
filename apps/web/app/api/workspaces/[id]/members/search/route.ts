import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser } from '@/lib/api-helpers';

interface MemberWithUser {
  user_id: string;
  users: {
    full_name: string | null;
    email: string;
    avatar_url: string | null;
  };
}

// GET /api/workspaces/[id]/members/search - Search workspace members for mentions
export const GET = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: workspaceId } = await context.params;
    const url = new URL(req.url);
    const query = url.searchParams.get('q') || '';

    const supabase = createServiceClient();

    // Verify user has access to this workspace
    const { data: member } = await supabase
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .single();

    if (!member) {
      throw new Error('Workspace not found or access denied');
    }

    // Search members by name or email
    const { data: members, error } = await supabase
      .from('workspace_members')
      .select('*, users!inner(*)')
      .eq('workspace_id', workspaceId)
      .or(`users.full_name.ilike.%${query}%,users.email.ilike.%${query}%`)
      .limit(10);

    if (error) {
      console.error('Error searching members:', error);
      throw new Error('Failed to search members');
    }

    // Format for mention extension
    const typedMembers = members as unknown as MemberWithUser[];
    const formattedMembers = (typedMembers || []).map((m) => ({
      id: m.user_id,
      label: m.users.full_name || m.users.email,
      email: m.users.email,
      avatarUrl: m.users.avatar_url,
    }));

    return NextResponse.json({ members: formattedMembers });
  }
);
