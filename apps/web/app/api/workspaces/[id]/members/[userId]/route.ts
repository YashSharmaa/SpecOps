import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
  parseBody,
  getWorkspaceWithAccess,
  createAuditLog,
} from '@/lib/api-helpers';
import {
  updateMemberRoleSchema,
  validateSchema,
  NotFoundError,
  ForbiddenError,
} from '@specorchestrator/shared';

// PATCH /api/workspaces/[id]/members/[userId] - Update member role
export const PATCH = createDynamicApiHandler(
  async (
    req: NextRequest,
    context: { params: Promise<{ id: string; userId: string }> }
  ) => {
    const currentUserId = await getCurrentUser();
    const { id: workspaceId, userId: targetUserId } = await context.params;
    const body = await parseBody(req);

    // Check access
    const workspace = await getWorkspaceWithAccess(currentUserId, workspaceId);

    // Validate request body
    const data = validateSchema(updateMemberRoleSchema, body);

    const supabase = createServiceClient();

    // Check if target member exists
    const { data: member, error: memberError } = await supabase
      .from('workspace_members')
      .select('*')
      .eq('workspace_id', workspaceId)
      .eq('user_id', targetUserId)
      .single();

    if (memberError || !member) {
      throw new NotFoundError('Member');
    }

    // Update member role
    const { data: updated, error } = await supabase
      .from('workspace_members')
      .update({ role_id: data.roleId })
      .eq('workspace_id', workspaceId)
      .eq('user_id', targetUserId)
      .select('*, users(*), roles(*)')
      .single();

    if (error) {
      throw new Error('Failed to update member role');
    }

    // Create audit log
    await createAuditLog({
      organizationId: workspace.organization_id,
      workspaceId,
      userId: currentUserId,
      action: 'member.role_updated',
      resourceType: 'workspace_member',
      metadata: {
        memberId: targetUserId,
        oldRoleId: member.role_id,
        newRoleId: data.roleId,
      },
      req,
    });

    return NextResponse.json(updated);
  }
);

// DELETE /api/workspaces/[id]/members/[userId] - Remove member
export const DELETE = createDynamicApiHandler(
  async (
    req: NextRequest,
    context: { params: Promise<{ id: string; userId: string }> }
  ) => {
    const currentUserId = await getCurrentUser();
    const { id: workspaceId, userId: targetUserId } = await context.params;

    // Check access
    const workspace = await getWorkspaceWithAccess(currentUserId, workspaceId);

    const supabase = createServiceClient();

    // Prevent removing yourself if you're the only project manager
    if (currentUserId === targetUserId) {
      const { data: pmRole } = await supabase
        .from('roles')
        .select('id')
        .eq('name', 'project_manager')
        .eq('is_system', true)
        .single();

      if (pmRole) {
        const { count } = await supabase
          .from('workspace_members')
          .select('*', { count: 'exact', head: true })
          .eq('workspace_id', workspaceId)
          .eq('role_id', pmRole.id);

        if (count === 1) {
          throw new ForbiddenError(
            'Cannot remove yourself as the only project manager'
          );
        }
      }
    }

    // Get member info before deletion
    const { data: member } = await supabase
      .from('workspace_members')
      .select('*, users(email)')
      .eq('workspace_id', workspaceId)
      .eq('user_id', targetUserId)
      .single();

    // Remove member
    const { error } = await supabase
      .from('workspace_members')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('user_id', targetUserId);

    if (error) {
      throw new Error('Failed to remove member');
    }

    // Create audit log
    await createAuditLog({
      organizationId: workspace.organization_id,
      workspaceId,
      userId: currentUserId,
      action: 'member.removed',
      resourceType: 'workspace_member',
      metadata: {
        memberId: targetUserId,
        memberEmail: member?.users?.email,
      },
      req,
    });

    return NextResponse.json({ success: true });
  }
);
