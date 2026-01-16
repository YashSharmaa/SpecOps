'use client';

import { useState } from 'react';
import { Check, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface PricingTableProps {
  organizationId?: string;
  currentTier?: 'free' | 'professional' | 'enterprise';
}

const PLANS = [
  {
    tier: 'free',
    name: 'Free',
    price: 0,
    period: 'forever',
    description: 'Perfect for trying out SpecOrchestrator',
    features: [
      '3 workspaces',
      '5 members per workspace',
      '10 documents per workspace',
      '50 AI generations/month',
      '1 GB storage',
      'Community support',
    ],
    cta: 'Get Started',
    highlighted: false,
  },
  {
    tier: 'professional',
    name: 'Professional',
    price: 49,
    period: 'per month',
    description: 'For growing teams and serious projects',
    features: [
      '20 workspaces',
      '50 members per workspace',
      '100 documents per workspace',
      '500 AI generations/month',
      '50 GB storage',
      'Priority email support',
      'GitHub integration',
      'Export to PDF/Word',
      'Advanced analytics',
    ],
    cta: 'Upgrade to Pro',
    highlighted: true,
  },
  {
    tier: 'enterprise',
    name: 'Enterprise',
    price: 199,
    period: 'per month',
    description: 'For large organizations with advanced needs',
    features: [
      'Unlimited workspaces',
      'Unlimited members',
      'Unlimited documents',
      'Unlimited AI generations',
      'Unlimited storage',
      'Dedicated support',
      'Custom AI models',
      'SSO integration',
      'SLA guarantee',
      'On-premise option',
      'Custom training',
    ],
    cta: 'Upgrade to Enterprise',
    highlighted: false,
  },
];

export function PricingTable({ organizationId, currentTier = 'free' }: PricingTableProps) {
  const [loading, setLoading] = useState<string | null>(null);

  const getPriceIdForTier = (tier: string): string | undefined => {
    if (tier === 'free') return process.env.NEXT_PUBLIC_STRIPE_PRICE_FREE;
    if (tier === 'professional') return process.env.NEXT_PUBLIC_STRIPE_PRICE_PROFESSIONAL;
    if (tier === 'enterprise') return process.env.NEXT_PUBLIC_STRIPE_PRICE_ENTERPRISE;
    return undefined;
  };

  const handleSubscribe = async (tier: string) => {
    if (tier === 'free') {
      // Free tier - no action needed
      return;
    }

    if (!organizationId) {
      alert('Please create an organization first');
      return;
    }

    const priceId = getPriceIdForTier(tier);
    if (!priceId) {
      alert('Price ID not configured. Please contact support.');
      return;
    }

    setLoading(tier);

    try {
      const response = await fetch('/api/stripe/create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId,
          priceId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      const { url } = await response.json();
      window.location.href = url;
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Failed to start checkout. Please try again.');
      setLoading(null);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {PLANS.map((plan) => {
        const isCurrent = currentTier === plan.tier;
        const isDowngrade =
          (currentTier === 'professional' && plan.tier === 'free') ||
          (currentTier === 'enterprise' && (plan.tier === 'free' || plan.tier === 'professional'));

        return (
          <Card
            key={plan.tier}
            className={`relative ${
              plan.highlighted ? 'border-primary shadow-lg scale-105' : ''
            }`}
          >
            {plan.highlighted && (
              <div className="absolute -top-4 left-0 right-0 flex justify-center">
                <Badge variant="default" className="px-4 py-1">
                  Most Popular
                </Badge>
              </div>
            )}

            <CardHeader className="text-center">
              <CardTitle className="text-2xl">{plan.name}</CardTitle>
              <CardDescription>{plan.description}</CardDescription>
              <div className="mt-4">
                <span className="text-4xl font-bold">${plan.price}</span>
                {plan.period && (
                  <span className="text-gray-600 ml-2">/{plan.period}</span>
                )}
              </div>
            </CardHeader>

            <CardContent>
              <ul className="space-y-3 mb-6">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <Check className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>

              {isCurrent ? (
                <Button variant="outline" className="w-full" disabled>
                  Current Plan
                </Button>
              ) : isDowngrade ? (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={async () => {
                    if (
                      confirm(
                        'Are you sure you want to downgrade? Your subscription will be canceled at the end of the billing period, and you may lose access to some features.'
                      )
                    ) {
                      try {
                        const response = await fetch('/api/stripe/cancel-subscription', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ organizationId }),
                        });

                        if (!response.ok) {
                          throw new Error('Failed to cancel subscription');
                        }

                        const data = await response.json();
                        alert(
                          `Subscription will be canceled on ${new Date(data.cancelAt).toLocaleDateString()}. You'll be downgraded to Free tier at that time.`
                        );
                        window.location.reload();
                      } catch (error) {
                        console.error('Cancellation error:', error);
                        alert('Failed to cancel subscription');
                      }
                    }
                  }}
                >
                  Downgrade
                </Button>
              ) : (
                <Button
                  onClick={() => handleSubscribe(plan.tier)}
                  loading={loading === plan.tier}
                  className="w-full"
                  variant={plan.highlighted ? 'default' : 'outline'}
                >
                  {plan.highlighted && <Zap className="h-4 w-4 mr-2" />}
                  {plan.cta}
                </Button>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
