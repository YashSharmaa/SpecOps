import { currentUser } from '@clerk/nextjs';
import { redirect } from 'next/navigation';
import { createServiceClient } from '@specorchestrator/database';
import { OnboardingWizard } from '@/components/onboarding/onboarding-wizard';

export default async function OnboardingPage() {
  const user = await currentUser();

  if (!user) {
    redirect('/sign-in');
  }

  const supabase = createServiceClient();

  // Check if user has any organizations - if yes, skip onboarding
  const { data: orgMembers } = await supabase
    .from('organization_members')
    .select('id')
    .eq('user_id', user.id)
    .limit(1);

  if (orgMembers && orgMembers.length > 0) {
    redirect('/workspaces');
  }

  // Serialize user object for client component (Next.js 15 requirement)
  const serializedUser = {
    firstName: user.firstName,
    lastName: user.lastName,
    emailAddresses: user.emailAddresses.map(e => ({ emailAddress: e.emailAddress })),
  };

  return <OnboardingWizard user={serializedUser} />;
}
