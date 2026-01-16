import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser, createAuditLog } from '@/lib/api-helpers';
import { ForbiddenError } from '@specorchestrator/shared';

interface UserDataExport {
  exportDate: string;
  userId: string;
  profile?: unknown;
  organizations?: unknown;
  workspaces?: unknown;
  documentsCreated?: unknown;
  comments?: unknown;
  aiSessions?: unknown;
  invitationsSent?: unknown;
  invitationsReceived?: unknown;
  recentActivity?: unknown;
  notifications?: unknown;
}

// POST /api/users/[id]/export-data - Export all user data (GDPR compliance)
export const POST = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const currentUserId = await getCurrentUser();
    const { id: targetUserId } = await context.params;

    // Users can only export their own data
    if (currentUserId !== targetUserId) {
      throw new ForbiddenError('You can only export your own data');
    }

    const supabase = createServiceClient();

    // Gather all user data
    const userData: UserDataExport = {
      exportDate: new Date().toISOString(),
      userId: targetUserId,
    };

    // User profile
    const { data: user } = await supabase
      .from('users')
      .select('*')
      .eq('id', targetUserId)
      .single();

    userData.profile = user;

    // Organizations
    const { data: organizations } = await supabase
      .from('organization_members')
      .select('*, organizations(*)')
      .eq('user_id', targetUserId);

    userData.organizations = organizations;

    // Workspaces
    const { data: workspaces } = await supabase
      .from('workspace_members')
      .select('*, workspaces(*)')
      .eq('user_id', targetUserId);

    userData.workspaces = workspaces;

    // Documents created
    const { data: documents } = await supabase
      .from('documents')
      .select('id, title, type, created_at, workspace_id')
      .eq('created_by', targetUserId);

    userData.documentsCreated = documents;

    // Comments
    const { data: comments } = await supabase
      .from('comments')
      .select('id, content, document_id, created_at')
      .eq('author_id', targetUserId);

    userData.comments = comments;

    // AI Sessions
    const { data: aiSessions } = await supabase
      .from('ai_sessions')
      .select('id, session_type, created_at, status')
      .eq('user_id', targetUserId);

    userData.aiSessions = aiSessions;

    // Invitations sent
    const { data: invitationsSent } = await supabase
      .from('invitations')
      .select('id, email, workspace_id, status, created_at')
      .eq('invited_by', targetUserId);

    userData.invitationsSent = invitationsSent;

    // Invitations received
    const { data: invitationsReceived } = await supabase
      .from('invitations')
      .select('id, workspace_id, status, created_at')
      .eq('email', user?.email || '');

    userData.invitationsReceived = invitationsReceived;

    // Audit logs
    const { data: auditLogs } = await supabase
      .from('audit_logs')
      .select('action, resource_type, created_at, metadata')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(1000);

    userData.recentActivity = auditLogs;

    // Notifications
    const { data: notifications } = await supabase
      .from('notifications')
      .select('type, title, message, created_at, read')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(500);

    userData.notifications = notifications;

    // Create audit log for the export
    await createAuditLog({
      userId: targetUserId,
      action: 'user.data_exported',
      resourceType: 'user',
      resourceId: targetUserId,
      req,
    });

    // Return as downloadable JSON
    const jsonData = JSON.stringify(userData, null, 2);

    return new NextResponse(jsonData, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="user-data-${targetUserId}-${Date.now()}.json"`,
      },
    });
  }
);
