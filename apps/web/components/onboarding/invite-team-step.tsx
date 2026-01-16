'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { OnboardingData } from './onboarding-wizard';

interface InviteTeamStepProps {
  data: OnboardingData;
  onNext: () => void;
  onBack: () => void;
}

interface Invite {
  email: string;
  role: string;
}

export function InviteTeamStep({ data, onNext, onBack }: InviteTeamStepProps) {
  const [loading, setLoading] = useState(false);
  const [invites, setInvites] = useState<Invite[]>([{ email: '', role: 'developer' }]);

  const addInvite = () => {
    setInvites((prev) => [...prev, { email: '', role: 'developer' }]);
  };

  const removeInvite = (index: number) => {
    setInvites((prev) => prev.filter((_, i) => i !== index));
  };

  const updateInvite = (index: number, field: keyof Invite, value: string) => {
    setInvites((prev) =>
      prev.map((invite, i) => (i === index ? { ...invite, [field]: value } : invite))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Send invitations for all valid emails
      const validInvites = invites.filter((inv) => inv.email.trim());

      if (validInvites.length > 0) {
        // Send invitations via API
        await Promise.all(
          validInvites.map(async (invite) => {
            const response = await fetch('/api/invitations', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                workspaceId: data.workspace?.id,
                email: invite.email,
                roleId: invite.role,
              }),
            });

            if (!response.ok) {
              console.error(`Failed to invite ${invite.email}`);
            }

            return response;
          })
        );
      }

      onNext();
    } catch (error) {
      console.error('Error sending invitations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    onNext();
  };

  return (
    <div className="py-4">
      <div className="text-center mb-8">
        <div className="text-5xl mb-4">👥</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Invite Your Team
        </h2>
        <p className="text-gray-600">
          Add team members to start collaborating (you can do this later too)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-md mx-auto space-y-4">
        {invites.map((invite, index) => (
          <div key={index} className="flex items-start gap-2">
            <div className="flex-1">
              <Input
                type="email"
                placeholder="colleague@example.com"
                value={invite.email}
                onChange={(e) => updateInvite(index, 'email', e.target.value)}
              />
            </div>
            {invites.length > 1 && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => removeInvite(index)}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        ))}

        <Button
          type="button"
          variant="outline"
          onClick={addInvite}
          className="w-full"
        >
          + Add Another
        </Button>

        <div className="flex gap-3 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            disabled={loading}
            className="flex-1"
          >
            ← Back
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={handleSkip}
            disabled={loading}
          >
            Skip
          </Button>
          <Button type="submit" loading={loading} className="flex-1">
            Send Invites →
          </Button>
        </div>
      </form>
    </div>
  );
}
