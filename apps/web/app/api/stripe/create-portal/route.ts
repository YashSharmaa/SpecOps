import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createPortalSession } from '@/lib/stripe';
import { createApiHandler, getCurrentUser } from '@/lib/api-helpers';

// POST /api/stripe/create-portal - Create customer portal session
export const POST = createApiHandler(async (req: NextRequest) => {
  await getCurrentUser(); // Ensure authenticated
  const body = await req.json();
  const { organizationId } = body;

  if (!organizationId) {
    throw new Error('organizationId is required');
  }

  const supabase = createServiceClient();

  // Get organization
  const { data: org } = await supabase
    .from('organizations')
    .select('stripe_customer_id')
    .eq('id', organizationId)
    .single();

  if (!org || !org.stripe_customer_id) {
    throw new Error('No billing account found for this organization');
  }

  // Create portal session
  const session = await createPortalSession({
    customerId: org.stripe_customer_id,
    returnUrl: `${process.env.NEXT_PUBLIC_APP_URL}/settings`,
  });

  return NextResponse.json({ url: session.url });
});
