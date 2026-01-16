import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
  getWorkspaceWithAccess,
  createAuditLog,
} from '@/lib/api-helpers';
import {
  createInvitationSchema,
  validateSchema,
  ConflictError,
} from '@specorchestrator/shared';
import { generateToken, INVITATION_EXPIRY_DAYS } from '@specorchestrator/shared';

// POST /api/invitations - Create workspace invitation
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);

  // Validate request body
  const data = validateSchema(createInvitationSchema, body);

  // Check workspace access
  const workspace = await getWorkspaceWithAccess(userId, data.workspaceId);

  const supabase = createServiceClient();

  // Check if user with this email is already a member
  const { data: existingUser } = await supabase
    .from('users')
    .select('id')
    .eq('email', data.email)
    .single();

  if (existingUser) {
    const { data: existingMember } = await supabase
      .from('workspace_members')
      .select('id')
      .eq('workspace_id', data.workspaceId)
      .eq('user_id', existingUser.id)
      .single();

    if (existingMember) {
      throw new ConflictError('User is already a member of this workspace');
    }
  }

  // Check for existing pending invitation
  const { data: existingInvitation } = await supabase
    .from('invitations')
    .select('id')
    .eq('workspace_id', data.workspaceId)
    .eq('email', data.email)
    .eq('status', 'pending')
    .single();

  if (existingInvitation) {
    throw new ConflictError('Invitation already sent to this email');
  }

  // Generate unique token
  const token = generateToken();

  // Calculate expiry date
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + INVITATION_EXPIRY_DAYS);

  // Create invitation
  const { data: invitation, error } = await supabase
    .from('invitations')
    .insert({
      workspace_id: data.workspaceId,
      email: data.email,
      role_id: data.roleId,
      token,
      invited_by: userId,
      expires_at: expiresAt.toISOString(),
    })
    .select('*, roles(*), workspaces(*)')
    .single();

  if (error) {
    throw new Error('Failed to create invitation');
  }

  // Send invitation email via Resend
  try {
    const { sendInvitationEmail } = await import('@specorchestrator/email');
    const { data: inviter } = await supabase
      .from('users')
      .select('full_name')
      .eq('id', userId)
      .single();

    await sendInvitationEmail({
      to: data.email,
      invitedByName: inviter?.full_name || 'A team member',
      workspaceName: invitation.workspaces.name,
      organizationName: workspace.organizations?.name || workspace.organization_id,
      roleName: invitation.roles.description || invitation.roles.name,
      inviteUrl: `${process.env.NEXT_PUBLIC_APP_URL}/invite/${token}`,
    });
  } catch (emailError) {
    console.error('Failed to send invitation email:', emailError);
    // Don't fail the whole request if email fails
  }

  // Create audit log
  await createAuditLog({
    organizationId: workspace.organization_id,
    workspaceId: data.workspaceId,
    userId,
    action: 'invitation.created',
    resourceType: 'invitation',
    resourceId: invitation.id,
    metadata: {
      email: data.email,
      roleId: data.roleId,
    },
    req,
  });

  return NextResponse.json({
    ...invitation,
    inviteUrl: `${process.env.NEXT_PUBLIC_APP_URL}/invite/${token}`,
  }, { status: 201 });
});

// GET /api/invitations - List workspace invitations
export const GET = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const url = new URL(req.url);
  const workspaceId = url.searchParams.get('workspaceId');

  if (!workspaceId) {
    throw new Error('workspaceId query parameter is required');
  }

  // Check workspace access
  await getWorkspaceWithAccess(userId, workspaceId);

  const supabase = createServiceClient();

  const { data: invitations, error } = await supabase
    .from('invitations')
    .select('*, roles(*), invited_by_user:users!invitations_invited_by_fkey(*)')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('Failed to fetch invitations');
  }

  return NextResponse.json({ invitations: invitations || [] });
});
