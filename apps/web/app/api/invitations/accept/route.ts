import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createApiHandler,
  getCurrentUser,
  createAuditLog,
  createNotification,
} from '@/lib/api-helpers';
import { NotFoundError, BadRequestError } from '@specorchestrator/shared';

// POST /api/invitations/accept - Accept invitation
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await req.json();
  const { token } = body;

  if (!token) {
    throw new BadRequestError('Invitation token is required');
  }

  const supabase = createServiceClient();

  // Get invitation
  const { data: invitation } = await supabase
    .from('invitations')
    .select('*, workspaces(*, organizations(*))')
    .eq('token', token)
    .eq('status', 'pending')
    .single();

  if (!invitation) {
    throw new NotFoundError('Invitation');
  }

  // Check if invitation has expired
  if (new Date(invitation.expires_at) < new Date()) {
    await supabase
      .from('invitations')
      .update({ status: 'expired' })
      .eq('id', invitation.id);

    throw new BadRequestError('Invitation has expired');
  }

  // Get user email
  const { data: user } = await supabase
    .from('users')
    .select('email')
    .eq('id', userId)
    .single();

  // Verify email matches invitation
  if (user?.email !== invitation.email) {
    throw new BadRequestError(
      'This invitation was sent to a different email address'
    );
  }

  // Check if already a member
  const { data: existing } = await supabase
    .from('workspace_members')
    .select('id')
    .eq('workspace_id', invitation.workspace_id)
    .eq('user_id', userId)
    .single();

  if (existing) {
    // Update invitation status
    await supabase
      .from('invitations')
      .update({
        status: 'accepted',
        accepted_by: userId,
        accepted_at: new Date().toISOString(),
      })
      .eq('id', invitation.id);

    return NextResponse.json({
      message: 'You are already a member of this workspace',
      workspaceId: invitation.workspace_id,
    });
  }

  // Add user to workspace
  const { error: memberError } = await supabase.from('workspace_members').insert({
    workspace_id: invitation.workspace_id,
    user_id: userId,
    role_id: invitation.role_id,
    added_by: invitation.invited_by,
  });

  if (memberError) {
    throw new Error('Failed to add user to workspace');
  }

  // Update invitation status
  await supabase
    .from('invitations')
    .update({
      status: 'accepted',
      accepted_by: userId,
      accepted_at: new Date().toISOString(),
    })
    .eq('id', invitation.id);

  // Notify the inviter
  if (invitation.invited_by) {
    await createNotification({
      userId: invitation.invited_by,
      type: 'system',
      title: 'Invitation accepted',
      message: `${user?.email} has joined ${invitation.workspaces.name}`,
      link: `/workspaces/${invitation.workspace_id}/members`,
    });
  }

  // Create audit log
  await createAuditLog({
    organizationId: invitation.workspaces.organization_id,
    workspaceId: invitation.workspace_id,
    userId,
    action: 'invitation.accepted',
    resourceType: 'invitation',
    resourceId: invitation.id,
    req,
  });

  return NextResponse.json({
    message: 'Successfully joined workspace',
    workspaceId: invitation.workspace_id,
    workspace: invitation.workspaces,
  });
});
