import { redirect } from 'next/navigation';
import { currentUser } from '@clerk/nextjs';
import Link from 'next/link';
import { createServiceClient } from '@specorchestrator/database';

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await currentUser();

  if (!user) {
    // Redirect to sign-in with return URL
    redirect(`/sign-in?redirect_url=/invite/${token}`);
  }

  const supabase = createServiceClient();

  // Get invitation
  const { data: invitation } = await supabase
    .from('invitations')
    .select('*, workspaces(*, organizations(*)), roles(*)')
    .eq('token', token)
    .single();

  if (!invitation) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
          <div className="text-5xl mb-4">❌</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Invalid Invitation</h1>
          <p className="text-gray-600 mb-6">
            This invitation link is invalid or has been revoked.
          </p>
          <Link
            href="/workspaces"
            className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            Go to Workspaces
          </Link>
        </div>
      </div>
    );
  }

  // Check if invitation has expired
  if (invitation.status !== 'pending' || new Date(invitation.expires_at) < new Date()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
          <div className="text-5xl mb-4">⏰</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Invitation Expired</h1>
          <p className="text-gray-600 mb-6">
            This invitation has expired or has already been used.
          </p>
          <Link
            href="/workspaces"
            className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            Go to Workspaces
          </Link>
        </div>
      </div>
    );
  }

  // Check if email matches
  const userEmail = user.emailAddresses[0]?.emailAddress;
  if (userEmail !== invitation.email) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8 text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Email Mismatch</h1>
          <p className="text-gray-600 mb-6">
            This invitation was sent to <strong>{invitation.email}</strong>, but you're
            signed in as <strong>{userEmail}</strong>.
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Please sign in with the correct email address or contact the person who sent
            the invitation.
          </p>
          <Link
            href="/workspaces"
            className="inline-block px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
          >
            Go to Workspaces
          </Link>
        </div>
      </div>
    );
  }

  // Show invitation details and accept button
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8">
        <div className="text-center mb-6">
          <div className="text-5xl mb-4">📨</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            You've been invited!
          </h1>
          <p className="text-gray-600">
            You've been invited to join a workspace
          </p>
        </div>

        <div className="bg-gray-50 rounded-lg p-4 mb-6 space-y-3">
          <div>
            <div className="text-sm font-medium text-gray-500">Organization</div>
            <div className="text-base font-semibold text-gray-900">
              {invitation.workspaces.organizations.name}
            </div>
          </div>
          <div>
            <div className="text-sm font-medium text-gray-500">Workspace</div>
            <div className="text-base font-semibold text-gray-900">
              {invitation.workspaces.name}
            </div>
          </div>
          {invitation.workspaces.description && (
            <div>
              <div className="text-sm font-medium text-gray-500">Description</div>
              <div className="text-sm text-gray-700">
                {invitation.workspaces.description}
              </div>
            </div>
          )}
          <div>
            <div className="text-sm font-medium text-gray-500">Your Role</div>
            <div className="text-base font-semibold text-gray-900">
              {invitation.roles.description || invitation.roles.name}
            </div>
          </div>
        </div>

        <form action="/api/invitations/accept" method="POST">
          <input type="hidden" name="token" value={token} />
          <button
            type="submit"
            className="w-full px-4 py-3 bg-indigo-600 text-white font-semibold rounded-md hover:bg-indigo-700 transition-colors"
          >
            Accept Invitation
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-4">
          By accepting, you agree to join this workspace and collaborate with the team.
        </p>
      </div>
    </div>
  );
}
