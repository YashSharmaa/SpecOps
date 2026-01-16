import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
  getWorkspaceWithAccess,
  createAuditLog,
} from '@/lib/api-helpers';
import { NotFoundError } from '@specorchestrator/shared';

// DELETE /api/invitations/[id] - Revoke invitation
export const DELETE = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: invitationId } = await context.params;

    const supabase = createServiceClient();

    // Get invitation
    const { data: invitation } = await supabase
      .from('invitations')
      .select('*, workspaces(*)')
      .eq('id', invitationId)
      .single();

    if (!invitation) {
      throw new NotFoundError('Invitation');
    }

    // Check workspace access
    await getWorkspaceWithAccess(userId, invitation.workspace_id);

    // Update invitation status to revoked
    const { error } = await supabase
      .from('invitations')
      .update({ status: 'revoked' })
      .eq('id', invitationId);

    if (error) {
      throw new Error('Failed to revoke invitation');
    }

    // Create audit log
    await createAuditLog({
      workspaceId: invitation.workspace_id,
      userId,
      action: 'invitation.revoked',
      resourceType: 'invitation',
      resourceId: invitationId,
      metadata: { email: invitation.email },
      req,
    });

    return NextResponse.json({ success: true });
  }
);
