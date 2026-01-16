import { currentUser } from '@clerk/nextjs';
import { redirect } from 'next/navigation';
import { createServiceClient } from '@specorchestrator/database';
import { WorkspacesList } from '@/components/workspace/workspaces-list';

interface Organization {
  id: string;
  name: string;
  slug: string;
}

interface OrganizationMemberRow {
  organizations: Organization;
}

interface WorkspaceFromDB {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  status: string;
  metadata: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  organizations: Organization;
}

interface CountRow {
  workspace_id: string;
}

export default async function WorkspacesPage() {
  const user = await currentUser();

  if (!user) {
    redirect('/sign-in');
  }

  const supabase = createServiceClient();

  // Get user's organizations
  const { data: orgMembers } = await supabase
    .from('organization_members')
    .select('organizations(*)')
    .eq('user_id', user.id);

  const typedOrgMembers = orgMembers as unknown as OrganizationMemberRow[];
  const organizations = typedOrgMembers?.map((om) => om.organizations) || [];

  // If user has no organizations, redirect to onboarding
  if (!organizations || organizations.length === 0) {
    redirect('/onboarding');
  }

  // Get user's workspaces with stats
  const { data: workspaces } = await supabase
    .from('workspaces')
    .select(`
      *,
      organizations(*),
      workspace_members!inner(user_id)
    `)
    .eq('workspace_members.user_id', user.id)
    .eq('status', 'active')
    .order('created_at', { ascending: false });

  const typedWorkspaces = workspaces as unknown as WorkspaceFromDB[];

  // Get member and document counts for each workspace
  const workspaceIds = typedWorkspaces?.map((w) => w.id) || [];

  const { data: memberCounts } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .in('workspace_id', workspaceIds);

  const { data: documentCounts } = await supabase
    .from('documents')
    .select('workspace_id')
    .in('workspace_id', workspaceIds);

  const typedMemberCounts = memberCounts as unknown as CountRow[];
  const typedDocumentCounts = documentCounts as unknown as CountRow[];

  const memberCountMap = (typedMemberCounts || []).reduce((acc, m) => {
    acc[m.workspace_id] = (acc[m.workspace_id] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const documentCountMap = (typedDocumentCounts || []).reduce((acc, d) => {
    acc[d.workspace_id] = (acc[d.workspace_id] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const workspacesWithStats = typedWorkspaces?.map((w) => ({
    ...w,
    memberCount: memberCountMap[w.id] || 0,
    documentCount: documentCountMap[w.id] || 0,
  })) || [];

  return (
    <WorkspacesList
      workspaces={workspacesWithStats}
      organizations={organizations}
    />
  );
}
