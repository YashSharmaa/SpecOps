import { Button } from '@/components/ui/button';

interface ClerkUser {
  firstName: string | null;
  lastName: string | null;
  emailAddresses: Array<{ emailAddress: string }>;
}

interface WelcomeStepProps {
  user: ClerkUser;
  onNext: () => void;
}

export function WelcomeStep({ user, onNext }: WelcomeStepProps) {
  return (
    <div className="text-center py-8">
      <div className="text-6xl mb-6">👋</div>
      <h1 className="text-3xl font-bold text-gray-900 mb-4">
        Welcome to SpecOrchestrator, {user.firstName}!
      </h1>
      <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-8">
        Let's get you set up! We'll help you create your organization, set up your first
        workspace, and invite your team members.
      </p>

      <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-6 mb-8 max-w-xl mx-auto">
        <h3 className="font-semibold text-gray-900 mb-3">What you'll do:</h3>
        <ul className="text-left space-y-2 text-sm text-gray-700">
          <li className="flex items-start gap-2">
            <span className="text-indigo-600 font-bold">1.</span>
            <span>Create your organization</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-600 font-bold">2.</span>
            <span>Set up your first workspace</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-600 font-bold">3.</span>
            <span>Invite your team members (optional)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-indigo-600 font-bold">4.</span>
            <span>Start collaborating on specifications!</span>
          </li>
        </ul>
      </div>

      <p className="text-sm text-gray-500 mb-6">
        This should only take 2-3 minutes
      </p>

      <Button size="lg" onClick={onNext}>
        Let's Get Started →
      </Button>
    </div>
  );
}
