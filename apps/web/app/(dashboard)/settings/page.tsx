import { currentUser } from '@clerk/nextjs';
import { redirect } from 'next/navigation';
import { UserPreferencesPanel } from '@/components/settings/user-preferences-panel';

export default async function SettingsPage() {
  const user = await currentUser();

  if (!user) {
    redirect('/sign-in');
  }

  // User preferences are stored in browser localStorage (client-side)
  // Future enhancement: Store in database for cross-device sync
  const preferences = {};

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-2">
          Manage your account and preferences
        </p>
      </div>

      <div className="grid gap-6 max-w-4xl">
        {/* Profile Information */}
        <div className="rounded-lg border bg-white p-6">
          <h3 className="text-lg font-semibold mb-4">Profile</h3>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Name</label>
              <p className="text-sm text-muted-foreground">{user.firstName} {user.lastName}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Email</label>
              <p className="text-sm text-muted-foreground">
                {user.emailAddresses[0]?.emailAddress}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium">User ID</label>
              <p className="text-sm text-muted-foreground font-mono text-xs">{user.id}</p>
            </div>
          </div>
        </div>

        {/* User Preferences */}
        <UserPreferencesPanel
          userId={user.id}
          preferences={preferences}
          onUpdate={() => window.location.reload()}
        />
      </div>
    </div>
  );
}
