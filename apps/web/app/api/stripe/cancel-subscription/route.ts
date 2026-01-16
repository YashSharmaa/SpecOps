import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { stripe } from '@/lib/stripe';
import { createApiHandler, getCurrentUser, createAuditLog } from '@/lib/api-helpers';

// POST /api/stripe/cancel-subscription - Cancel or downgrade subscription
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await req.json();
  const { organizationId } = body;

  if (!organizationId) {
    throw new Error('organizationId is required');
  }

  const supabase = createServiceClient();

  // Verify user is owner of the organization
  const { data: member } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', organizationId)
    .eq('user_id', userId)
    .single();

  if (!member || member.role !== 'owner') {
    throw new Error('Only organization owners can manage subscriptions');
  }

  // Get organization
  const { data: organization, error: orgError } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', organizationId)
    .single();

  if (orgError || !organization) {
    throw new Error('Organization not found');
  }

  if (!organization.stripe_customer_id) {
    throw new Error('No active subscription found');
  }

  try {
    // Get customer's subscriptions
    const subscriptions = await stripe.subscriptions.list({
      customer: organization.stripe_customer_id,
      status: 'active',
      limit: 1,
    });

    if (subscriptions.data.length === 0) {
      throw new Error('No active subscription found');
    }

    const subscription = subscriptions.data[0];

    // Cancel subscription at period end (graceful downgrade)
    const canceledSubscription = await stripe.subscriptions.update(subscription.id, {
      cancel_at_period_end: true,
    });

    // Update organization to reflect pending cancellation
    await supabase
      .from('organizations')
      .update({
        metadata: {
          ...organization.metadata,
          subscription_canceling: true,
          cancel_at: new Date(canceledSubscription.cancel_at! * 1000).toISOString(),
        },
      })
      .eq('id', organizationId);

    // Create audit log
    await createAuditLog({
      organizationId,
      userId,
      action: 'subscription.canceled',
      resourceType: 'subscription',
      resourceId: organizationId,
      metadata: {
        subscriptionId: subscription.id,
        cancelAt: canceledSubscription.cancel_at,
        currentTier: organization.subscription_tier,
      },
      req,
    });

    return NextResponse.json({
      success: true,
      message: 'Subscription will be canceled at the end of the billing period',
      cancelAt: new Date(canceledSubscription.cancel_at! * 1000),
    });
  } catch (error) {
    console.error('Error canceling subscription:', error);
    throw new Error(`Failed to cancel subscription: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
});
