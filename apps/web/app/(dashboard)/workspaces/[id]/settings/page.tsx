import { currentUser } from '@clerk/nextjs';
import { redirect, notFound } from 'next/navigation';
import { createServiceClient } from '@specorchestrator/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { GitHubIntegrationPanel } from '@/components/workspace/github-integration-panel';
import { JiraIntegrationPanel } from '@/components/workspace/jira-integration-panel';
import { WorkspaceDangerZone } from '@/components/workspace/workspace-danger-zone';
import { InvitationsList } from '@/components/invitations/invitations-list';

interface MemberWithWorkspaceAndRole {
  id: string;
  workspaces: {
    name: string;
    description?: string;
    status: string;
  };
  roles: {
    name: string;
  };
}

export default async function WorkspaceSettingsPage({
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
    .select('*, workspaces(*), roles(*)')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single();

  const typedMember = member as unknown as MemberWithWorkspaceAndRole;

  if (!typedMember) {
    notFound();
  }

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Workspace Settings</h1>
        <p className="text-muted-foreground mt-2">
          Manage integrations and configuration for {typedMember.workspaces.name}
        </p>
      </div>

      <div className="space-y-6">
        {/* General Settings */}
        <Card>
          <CardHeader>
            <CardTitle>General Settings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Workspace Name</label>
                <p className="text-sm text-gray-600">{typedMember.workspaces.name}</p>
              </div>
              {typedMember.workspaces.description && (
                <div>
                  <label className="block text-sm font-medium mb-1">Description</label>
                  <p className="text-sm text-gray-600">{typedMember.workspaces.description}</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Status</label>
                <p className="text-sm text-gray-600 capitalize">
                  {typedMember.workspaces.status}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pending Invitations */}
        <Card>
          <CardHeader>
            <CardTitle>Pending Invitations</CardTitle>
          </CardHeader>
          <CardContent>
            <InvitationsList workspaceId={workspaceId} />
          </CardContent>
        </Card>

        {/* GitHub Integration */}
        <GitHubIntegrationPanel workspaceId={workspaceId} />

        {/* Jira Integration */}
        <JiraIntegrationPanel workspaceId={workspaceId} />

        {/* Danger Zone */}
        <WorkspaceDangerZone workspaceId={workspaceId} workspaceName={typedMember.workspaces.name} />
      </div>
    </div>
  );
}
