import { currentUser } from '@clerk/nextjs';
import { redirect } from 'next/navigation';
import { createServiceClient } from '@specorchestrator/database';
import { AdminDashboard } from '@/components/admin/admin-dashboard';

interface OrganizationMember {
  role: string;
  organizations: {
    id: string;
    name: string;
    slug: string;
    subscription_tier: string;
    metadata: Record<string, unknown>;
  };
}

export default async function AdminPage() {
  const user = await currentUser();

  if (!user) {
    redirect('/sign-in');
  }

  const supabase = createServiceClient();

  // Get user's organizations where they're owner/admin
  const { data: orgMembers } = await supabase
    .from('organization_members')
    .select('role, organizations(*)')
    .eq('user_id', user.id)
    .in('role', ['owner', 'admin']);

  const typedOrgMembers = orgMembers as unknown as OrganizationMember[];

  if (!typedOrgMembers || typedOrgMembers.length === 0) {
    return (
      <div className="text-center py-12">
        <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
        <p className="text-gray-600">
          You must be an organization owner or admin to access this page.
        </p>
      </div>
    );
  }

  const organizations = typedOrgMembers.map((om) => om.organizations);

  // Get agent configurations for first org
  const firstOrgId = organizations[0].id;

  const { data: agentConfigs } = await supabase
    .from('agent_configs')
    .select('*')
    .eq('organization_id', firstOrgId);

  // Get usage statistics
  const { data: generations } = await supabase
    .from('ai_generations')
    .select('agent_type, tokens_used, cost_usd, created_at')
    .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
    .order('created_at', { ascending: false });

  return (
    <AdminDashboard
      organizations={organizations}
      agentConfigs={agentConfigs || []}
      usageData={generations || []}
    />
  );
}
