import { currentUser } from '@clerk/nextjs';
import { redirect, notFound } from 'next/navigation';
import { createServiceClient } from '@specorchestrator/database';
import { WorkspaceDetail } from '@/components/workspace/workspace-detail';
import type { Workspace, Document } from '@/types/supabase-responses';

interface WorkspaceWithOrg extends Workspace {
  organizations: {
    name: string;
  };
}

interface DocumentWithUser extends Document {
  created_by_user?: {
    full_name: string;
    avatar_url: string;
  };
}

export default async function WorkspaceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: workspaceId } = await params;
  const user = await currentUser();

  if (!user) {
    redirect('/sign-in');
  }

  const supabase = createServiceClient();

  // Check workspace access
  const { data: member } = await supabase
    .from('workspace_members')
    .select('*, roles(*)')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single();

  if (!member) {
    notFound();
  }

  // Get workspace details
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('*, organizations(*)')
    .eq('id', workspaceId)
    .single();

  if (!workspace) {
    notFound();
  }

  // Get documents
  const { data: documents } = await supabase
    .from('documents')
    .select('*, created_by_user:users!documents_created_by_fkey(*)')
    .eq('workspace_id', workspaceId)
    .order('updated_at', { ascending: false });

  // Get members
  const { data: members } = await supabase
    .from('workspace_members')
    .select('*, users(*), roles(*)')
    .eq('workspace_id', workspaceId)
    .order('added_at', { ascending: false });

  // Get recent activity (from audit logs)
  const { data: recentActivity } = await supabase
    .from('audit_logs')
    .select('*, users(*)')
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(10);

  return (
    <WorkspaceDetail
      workspace={workspace as unknown as WorkspaceWithOrg}
      documents={(documents as unknown as DocumentWithUser[]) || []}
      members={
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (members as unknown as any) || []
      }
      recentActivity={
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (recentActivity as unknown as any) || []
      }
      currentUserRole={
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (member as any).roles
      }
    />
  );
}
