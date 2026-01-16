import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser, createAuditLog, parseBody } from '@/lib/api-helpers';
import { ForbiddenError } from '@specorchestrator/shared';

// PATCH /api/users/[id] - Update user metadata (preferences)
export const PATCH = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const currentUserId = await getCurrentUser();
    const { id: targetUserId } = await context.params;

    // Users can only update their own data
    if (currentUserId !== targetUserId) {
      throw new ForbiddenError('You can only update your own user data');
    }

    const body = await parseBody(req) as { metadata?: Record<string, unknown> };
    const supabase = createServiceClient();

    // Update user metadata
    const { data: user, error } = await supabase
      .from('users')
      .update({
        metadata: body.metadata || {},
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetUserId)
      .select()
      .single();

    if (error) {
      throw new Error('Failed to update user data');
    }

    return NextResponse.json(user);
  }
);

// DELETE /api/users/[id] - Delete user account (GDPR compliance)
export const DELETE = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const currentUserId = await getCurrentUser();
    const { id: targetUserId } = await context.params;

    // Users can only delete their own account
    if (currentUserId !== targetUserId) {
      throw new ForbiddenError('You can only delete your own account');
    }

    const supabase = createServiceClient();

    // Check if user is the only owner of any organizations
    const { data: ownerships } = await supabase
      .from('organization_members')
      .select('organization_id, role')
      .eq('user_id', targetUserId)
      .eq('role', 'owner');

    if (ownerships && ownerships.length > 0) {
      // Check if there are other owners for each organization
      for (const ownership of ownerships) {
        const { count } = await supabase
          .from('organization_members')
          .select('*', { count: 'exact', head: true })
          .eq('organization_id', ownership.organization_id)
          .eq('role', 'owner');

        if (count === 1) {
          throw new ForbiddenError(
            'You cannot delete your account while being the only owner of an organization. Please transfer ownership or delete the organization first.'
          );
        }
      }
    }

    // Create final audit log before deletion
    await createAuditLog({
      userId: targetUserId,
      action: 'user.account_deleted',
      resourceType: 'user',
      resourceId: targetUserId,
      metadata: {
        deletedAt: new Date().toISOString(),
        email: (await supabase.from('users').select('email').eq('id', targetUserId).single())
          .data?.email,
      },
      req,
    });

    // Delete user from all organization memberships
    await supabase.from('organization_members').delete().eq('user_id', targetUserId);

    // Delete user from all workspace memberships
    await supabase.from('workspace_members').delete().eq('user_id', targetUserId);

    // Anonymize comments (don't delete to preserve conversation context)
    await supabase
      .from('comments')
      .update({
        author_id: '00000000-0000-0000-0000-000000000000', // Placeholder deleted user ID
        content: '[Comment from deleted user]',
      })
      .eq('author_id', targetUserId);

    // Delete AI sessions
    await supabase.from('ai_sessions').delete().eq('user_id', targetUserId);

    // Delete notifications
    await supabase.from('notifications').delete().eq('user_id', targetUserId);

    // Update documents created by user (transfer to system user or mark as deleted)
    await supabase
      .from('documents')
      .update({ created_by: null })
      .eq('created_by', targetUserId);

    // Finally, delete the user record
    const { error } = await supabase.from('users').delete().eq('id', targetUserId);

    if (error) {
      console.error('Error deleting user:', error);
      throw new Error('Failed to delete user account');
    }

    return NextResponse.json({
      success: true,
      message: 'Your account has been permanently deleted',
    });
  }
);
