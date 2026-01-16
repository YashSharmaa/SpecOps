'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { WelcomeStep } from './welcome-step';
import { CreateOrganizationStep } from './create-organization-step';
import { CreateWorkspaceStep } from './create-workspace-step';
import { InviteTeamStep } from './invite-team-step';
import { CompletionStep } from './completion-step';

interface ClerkUser {
  firstName: string | null;
  lastName: string | null;
  emailAddresses: Array<{ emailAddress: string }>;
}

interface OnboardingWizardProps {
  user: ClerkUser;
}

export type OnboardingData = {
  organization?: {
    id: string;
    name: string;
    slug: string;
  };
  workspace?: {
    id: string;
    name: string;
  };
};

export function OnboardingWizard({ user }: OnboardingWizardProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [data, setData] = useState<OnboardingData>({});

  const steps = [
    {
      component: WelcomeStep,
      title: 'Welcome',
    },
    {
      component: CreateOrganizationStep,
      title: 'Create Organization',
    },
    {
      component: CreateWorkspaceStep,
      title: 'Create Workspace',
    },
    {
      component: InviteTeamStep,
      title: 'Invite Team',
    },
    {
      component: CompletionStep,
      title: 'Complete',
    },
  ];

  const currentStepConfig = steps[currentStep];
  const StepComponent = currentStepConfig.component;

  const handleNext = (stepData?: Partial<OnboardingData>) => {
    if (stepData) {
      setData((prev) => ({ ...prev, ...stepData }));
    }
    setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleComplete = () => {
    router.push('/workspaces');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl">
        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {steps.map((_step, index) => (
              <div
                key={index}
                className="flex items-center flex-1"
              >
                <div
                  className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                    index < currentStep
                      ? 'bg-primary border-primary text-white'
                      : index === currentStep
                      ? 'bg-white border-primary text-primary'
                      : 'bg-white border-gray-300 text-gray-300'
                  }`}
                >
                  {index < currentStep ? '✓' : index + 1}
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`flex-1 h-1 mx-2 ${
                      index < currentStep ? 'bg-primary' : 'bg-gray-300'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between mt-2">
            {steps.map((step, index) => (
              <div key={index} className="flex-1 text-center">
                <p
                  className={`text-xs ${
                    index === currentStep
                      ? 'text-primary font-medium'
                      : 'text-gray-500'
                  }`}
                >
                  {step.title}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-lg shadow-xl p-8">
          <StepComponent
            user={user}
            data={data}
            onNext={handleNext}
            onBack={handleBack}
            onComplete={handleComplete}
          />
        </div>
      </div>
    </div>
  );
}
