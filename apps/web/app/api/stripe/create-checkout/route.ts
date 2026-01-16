import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createCheckoutSession } from '@/lib/stripe';
import { createApiHandler, getCurrentUser, parseBody } from '@/lib/api-helpers';
import type { CreateCheckoutRequest } from '@/types/api-requests';

// POST /api/stripe/create-checkout - Create Stripe checkout session
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const { organizationId, priceId } = body as CreateCheckoutRequest;

  if (!organizationId || !priceId) {
    throw new Error('organizationId and priceId are required');
  }

  const supabase = createServiceClient();

  // Verify user is organization owner/admin
  const { data: member } = await supabase
    .from('organization_members')
    .select('role, organizations(*)')
    .eq('organization_id', organizationId)
    .eq('user_id', userId)
    .single();

  if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
    throw new Error('Only organization owners and admins can manage billing');
  }

  // Get user email
  const { data: user } = await supabase
    .from('users')
    .select('email')
    .eq('id', userId)
    .single();

  // Create checkout session
  const session = await createCheckoutSession({
    organizationId,
    priceId,
    successUrl: `${process.env.NEXT_PUBLIC_APP_URL}/billing/success?session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${process.env.NEXT_PUBLIC_APP_URL}/billing/canceled`,
    customerEmail: user?.email,
    metadata: {
      organizationId,
      userId,
    },
  });

  return NextResponse.json({ sessionId: session.id, url: session.url });
});
