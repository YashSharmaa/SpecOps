'use client';

import { useState } from 'react';
import { CreditCard, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface SubscriptionStatusProps {
  organization: {
    id: string;
    name: string;
    subscription_tier: 'free' | 'professional' | 'enterprise';
    stripe_customer_id?: string;
  };
}

export function SubscriptionStatus({ organization }: SubscriptionStatusProps) {
  const [loading, setLoading] = useState(false);

  const handleManageBilling = async () => {
    setLoading(true);

    try {
      const response = await fetch('/api/stripe/create-portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId: organization.id }),
      });

      if (!response.ok) {
        throw new Error('Failed to create portal session');
      }

      const { url } = await response.json();
      window.location.href = url;
    } catch (error) {
      console.error('Portal error:', error);
      alert('Failed to open billing portal. Please try again.');
      setLoading(false);
    }
  };

  const tierLabels = {
    free: { label: 'Free', variant: 'secondary' as const },
    professional: { label: 'Professional', variant: 'default' as const },
    enterprise: { label: 'Enterprise', variant: 'success' as const },
  };

  const tierInfo = tierLabels[organization.subscription_tier];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Subscription</span>
          <Badge variant={tierInfo.variant}>{tierInfo.label}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-600 mb-4">
          Your organization is currently on the <strong>{tierInfo.label}</strong> plan.
        </p>

        {organization.stripe_customer_id ? (
          <Button
            variant="outline"
            onClick={handleManageBilling}
            loading={loading}
            className="w-full"
          >
            <CreditCard className="h-4 w-4 mr-2" />
            Manage Billing
            <ExternalLink className="h-3 w-3 ml-2" />
          </Button>
        ) : (
          <div>
            <p className="text-sm text-gray-500 mb-4">
              Want more features? Upgrade your plan.
            </p>
            <Button className="w-full" onClick={() => window.location.href = '/pricing'}>
              View Plans
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
