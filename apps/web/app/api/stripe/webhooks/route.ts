import { NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import Stripe from 'stripe';
import { stripe } from '@/lib/stripe';
import { createServiceClient } from '@specorchestrator/database';

interface OrganizationMember {
  role: string;
  users: {
    email: string;
  };
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const headersList = await headers();
  const signature = headersList.get('stripe-signature');

  if (!signature) {
    return new NextResponse('No signature', { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return new NextResponse('Invalid signature', { status: 400 });
  }

  const supabase = createServiceClient();

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const organizationId = session.metadata?.organizationId;

        if (organizationId && session.customer) {
          // Update organization with customer ID
          await supabase
            .from('organizations')
            .update({
              stripe_customer_id: session.customer as string,
              subscription_tier: getSubscriptionTier(session.amount_total || 0),
            })
            .eq('id', organizationId);

          console.log(`Organization ${organizationId} subscribed`);
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;

        // Update organization subscription tier
        await supabase
          .from('organizations')
          .update({
            subscription_tier: getSubscriptionTierFromPriceId(subscription.items.data[0]?.price.id),
          })
          .eq('stripe_customer_id', subscription.customer as string);

        console.log(`Subscription updated for customer ${subscription.customer}`);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;

        // Downgrade to free tier
        await supabase
          .from('organizations')
          .update({ subscription_tier: 'free' })
          .eq('stripe_customer_id', subscription.customer as string);

        console.log(`Subscription canceled for customer ${subscription.customer}`);
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        console.log(`Payment succeeded for customer ${invoice.customer}`);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        console.log(`Payment failed for customer ${invoice.customer}`);

        // Get organization details
        const { data: organization } = await supabase
          .from('organizations')
          .select('*, organization_members!inner(*, users!inner(*))')
          .eq('stripe_customer_id', invoice.customer as string)
          .limit(1)
          .single();

        if (organization) {
          // Send email to organization owners
          const orgMembers = organization.organization_members as unknown as OrganizationMember[];
          const owners = orgMembers.filter(
            (m) => m.role === 'owner'
          );

          for (const owner of owners) {
            try {
              const { sendPaymentFailedEmail } = await import('@specorchestrator/email');
              await sendPaymentFailedEmail({
                to: owner.users.email,
                organizationName: organization.name,
                amount: invoice.amount_due,
                currency: invoice.currency?.toUpperCase(),
                failureReason: invoice.last_finalization_error?.message || 'Payment declined',
              });
            } catch (emailError) {
              console.error('Failed to send payment failure email:', emailError);
            }
          }
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return new NextResponse('Success', { status: 200 });
  } catch (error) {
    console.error('Error processing webhook:', error);
    return new NextResponse('Webhook handler failed', { status: 500 });
  }
}

function getSubscriptionTier(amountTotal: number): 'free' | 'professional' | 'enterprise' {
  if (amountTotal === 0) return 'free';
  if (amountTotal < 15000) return 'professional'; // $150 or less
  return 'enterprise';
}

function getSubscriptionTierFromPriceId(
  priceId?: string
): 'free' | 'professional' | 'enterprise' {
  if (!priceId) return 'free';
  if (priceId === process.env.STRIPE_PRICE_PROFESSIONAL) return 'professional';
  if (priceId === process.env.STRIPE_PRICE_ENTERPRISE) return 'enterprise';
  return 'free';
}
