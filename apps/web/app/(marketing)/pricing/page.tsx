import Link from 'next/link';
import { PricingTable } from '@/components/billing/pricing-table';

export default function PricingPage() {
  return (
    <div className="py-24">
      <div className="container px-4">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-4">
            Simple, Transparent Pricing
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Choose the plan that fits your team's needs. All plans include core
            collaboration features.
          </p>
        </div>

        {/* Pricing Table */}
        <PricingTable />

        {/* FAQ */}
        <div className="mt-24 max-w-3xl mx-auto">
          <h2 className="text-2xl font-bold text-center mb-12">
            Frequently Asked Questions
          </h2>

          <div className="space-y-8">
            <div>
              <h3 className="text-lg font-semibold mb-2">
                Can I change plans later?
              </h3>
              <p className="text-gray-600">
                Yes! You can upgrade or downgrade your plan at any time from your
                organization settings. Changes take effect immediately.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">
                What happens if I exceed my plan limits?
              </h3>
              <p className="text-gray-600">
                We'll notify you when you're approaching your limits. You can upgrade
                your plan at any time to increase capacity.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">
                Is there a free trial?
              </h3>
              <p className="text-gray-600">
                The Free plan is available indefinitely with no credit card required.
                Upgrade when you need more features or capacity.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">
                What AI models are included?
              </h3>
              <p className="text-gray-600">
                All plans include access to GPT-4 Turbo and Claude 3. Enterprise plans
                can configure custom models and bring their own API keys.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">
                Do you offer volume discounts?
              </h3>
              <p className="text-gray-600">
                Yes! Contact our sales team for custom enterprise pricing for large teams
                or multiple organizations.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">
                What payment methods do you accept?
              </h3>
              <p className="text-gray-600">
                We accept all major credit cards, debit cards, and ACH transfers for
                enterprise plans. All payments are processed securely through Stripe.
              </p>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-24 text-center">
          <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-12 text-white">
            <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
            <p className="text-lg mb-8 opacity-90">
              Join teams using SpecOrchestrator to revolutionize their specification workflow
            </p>
            <Link
              href="/sign-up"
              className="inline-block bg-white text-indigo-600 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
            >
              Start for Free
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
