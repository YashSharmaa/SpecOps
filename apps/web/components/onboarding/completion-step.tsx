import { Button } from '@/components/ui/button';
import type { OnboardingData } from './onboarding-wizard';

interface CompletionStepProps {
  data: OnboardingData;
  onComplete: () => void;
}

export function CompletionStep({ onComplete }: Omit<CompletionStepProps, 'data'>) {
  return (
    <div className="text-center py-8">
      <div className="text-6xl mb-6">🎉</div>
      <h1 className="text-3xl font-bold text-gray-900 mb-4">
        You're All Set!
      </h1>
      <p className="text-lg text-gray-600 max-w-2xl mx-auto mb-8">
        Your workspace is ready. You can now start creating specification documents and
        collaborating with your team.
      </p>

      <div className="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-200 rounded-lg p-6 mb-8 max-w-xl mx-auto">
        <h3 className="font-semibold text-gray-900 mb-4">What's Next?</h3>
        <ul className="text-left space-y-3 text-sm text-gray-700">
          <li className="flex items-start gap-3">
            <span className="text-2xl">📄</span>
            <div>
              <p className="font-medium">Create Your First Document</p>
              <p className="text-gray-600">
                Start with a master specification or architecture document
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-2xl">🤖</span>
            <div>
              <p className="font-medium">Use AI Assistance</p>
              <p className="text-gray-600">
                Let our AI agents help you generate specifications
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="text-2xl">👥</span>
            <div>
              <p className="font-medium">Collaborate in Real-Time</p>
              <p className="text-gray-600">
                Work together with your team using real-time editing
              </p>
            </div>
          </li>
        </ul>
      </div>

      <Button size="lg" onClick={onComplete}>
        Go to Workspace →
      </Button>
    </div>
  );
}
