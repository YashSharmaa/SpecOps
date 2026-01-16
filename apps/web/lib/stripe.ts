import Stripe from 'stripe';

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not defined');
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
  typescript: true,
});

// Subscription tiers configuration
export const SUBSCRIPTION_PLANS = {
  FREE: {
    name: 'Free',
    priceId: process.env.STRIPE_PRICE_FREE, // Set this in Stripe dashboard
    price: 0,
    features: [
      '3 workspaces',
      '5 members per workspace',
      '10 documents per workspace',
      '50 AI generations/month',
      '1 GB storage',
      'Community support',
    ],
    limits: {
      workspaces: 3,
      members: 5,
      documents: 10,
      aiGenerations: 50,
      storageGB: 1,
    },
  },
  PROFESSIONAL: {
    name: 'Professional',
    priceId: process.env.STRIPE_PRICE_PROFESSIONAL,
    price: 49,
    features: [
      '20 workspaces',
      '50 members per workspace',
      '100 documents per workspace',
      '500 AI generations/month',
      '50 GB storage',
      'Priority email support',
      'GitHub integration',
      'Export to PDF/Word',
    ],
    limits: {
      workspaces: 20,
      members: 50,
      documents: 100,
      aiGenerations: 500,
      storageGB: 50,
    },
  },
  ENTERPRISE: {
    name: 'Enterprise',
    priceId: process.env.STRIPE_PRICE_ENTERPRISE,
    price: 199,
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
    ],
    limits: {
      workspaces: Infinity,
      members: Infinity,
      documents: Infinity,
      aiGenerations: Infinity,
      storageGB: Infinity,
    },
  },
};

/**
 * Create Stripe checkout session
 */
export async function createCheckoutSession(params: {
  organizationId: string;
  priceId: string;
  successUrl: string;
  cancelUrl: string;
  customerEmail?: string;
  metadata?: Record<string, string>;
}): Promise<Stripe.Checkout.Session> {
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: params.priceId,
        quantity: 1,
      },
    ],
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    customer_email: params.customerEmail,
    metadata: {
      organizationId: params.organizationId,
      ...params.metadata,
    },
    allow_promotion_codes: true,
  });

  return session;
}

/**
 * Create customer portal session
 */
export async function createPortalSession(params: {
  customerId: string;
  returnUrl: string;
}): Promise<Stripe.BillingPortal.Session> {
  const session = await stripe.billingPortal.sessions.create({
    customer: params.customerId,
    return_url: params.returnUrl,
  });

  return session;
}

/**
 * Get subscription for customer
 */
export async function getCustomerSubscription(
  customerId: string
): Promise<Stripe.Subscription | null> {
  const subscriptions = await stripe.subscriptions.list({
    customer: customerId,
    status: 'active',
    limit: 1,
  });

  return subscriptions.data[0] || null;
}

/**
 * Cancel subscription
 */
export async function cancelSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
  return await stripe.subscriptions.cancel(subscriptionId);
}
