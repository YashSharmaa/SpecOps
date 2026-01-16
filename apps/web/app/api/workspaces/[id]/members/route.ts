import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
  parseBody,
  getWorkspaceWithAccess,
  createAuditLog,
  createNotification,
} from '@/lib/api-helpers';
import {
  addWorkspaceMemberSchema,
  validateSchema,
  ConflictError,
  NotFoundError,
} from '@specorchestrator/shared';

// GET /api/workspaces/[id]/members - List workspace members
export const GET = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: workspaceId } = await context.params;

    // Check access
    await getWorkspaceWithAccess(userId, workspaceId);

    const supabase = createServiceClient();

    const { data: members, error } = await supabase
      .from('workspace_members')
      .select('*, users(*), roles(*)')
      .eq('workspace_id', workspaceId)
      .order('added_at', { ascending: false });

    if (error) {
      throw new Error('Failed to fetch members');
    }

    return NextResponse.json({ members: members || [] });
  }
);

// POST /api/workspaces/[id]/members - Add member to workspace
export const POST = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: workspaceId } = await context.params;
    const body = await parseBody(req);

    // Check access
    const workspace = await getWorkspaceWithAccess(userId, workspaceId);

    // Validate request body
    const data = validateSchema(addWorkspaceMemberSchema, body);

    const supabase = createServiceClient();

    // Check if user already exists in workspace
    const { data: existing } = await supabase
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', data.userId)
      .single();

    if (existing) {
      throw new ConflictError('User is already a member of this workspace');
    }

    // Check if user exists
    const { data: user } = await supabase
      .from('users')
      .select('id, email, full_name')
      .eq('id', data.userId)
      .single();

    if (!user) {
      throw new NotFoundError('User');
    }

    // Add member
    const { data: member, error } = await supabase
      .from('workspace_members')
      .insert({
        workspace_id: workspaceId,
        user_id: data.userId,
        role_id: data.roleId,
        added_by: userId,
      })
      .select('*, users(*), roles(*)')
      .single();

    if (error) {
      throw new Error('Failed to add member');
    }

    // Create notification for the new member
    await createNotification({
      userId: data.userId,
      type: 'invitation',
      title: 'Added to workspace',
      message: `You have been added to ${workspace.name}`,
      link: `/workspaces/${workspaceId}`,
      metadata: {
        workspaceId,
        addedBy: userId,
      },
    });

    // Create audit log
    await createAuditLog({
      organizationId: workspace.organization_id,
      workspaceId,
      userId,
      action: 'member.added',
      resourceType: 'workspace_member',
      metadata: {
        memberId: data.userId,
        memberEmail: user.email,
        roleId: data.roleId,
      },
      req,
    });

    return NextResponse.json(member, { status: 201 });
  }
);
