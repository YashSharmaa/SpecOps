export default function PrivacyPage() {
  return (
    <div className="py-24">
      <div className="container px-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-4">Privacy Policy</h1>
          <p className="text-gray-600 mb-8">Last updated: December 30, 2025</p>

          <div className="prose prose-lg">
            <h2>1. Introduction</h2>
            <p>
              SpecOrchestrator Enterprise ("we", "our", or "us") is committed to protecting your
              privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard
              your information when you use our service.
            </p>

            <h2>2. Information We Collect</h2>

            <h3>2.1 Information You Provide</h3>
            <ul>
              <li>Account information (name, email, password)</li>
              <li>Organization and workspace details</li>
              <li>Specification documents and content you create</li>
              <li>Comments, messages, and collaboration data</li>
              <li>Payment information (processed by Stripe)</li>
            </ul>

            <h3>2.2 Information Collected Automatically</h3>
            <ul>
              <li>Usage data (features used, time spent, interactions)</li>
              <li>Device information (browser type, IP address, device type)</li>
              <li>Cookies and similar tracking technologies</li>
              <li>Log data (access times, pages viewed, errors)</li>
            </ul>

            <h2>3. How We Use Your Information</h2>
            <p>We use collected information to:</p>
            <ul>
              <li>Provide and maintain our service</li>
              <li>Process your transactions and manage subscriptions</li>
              <li>Send you technical notices, updates, and support messages</li>
              <li>Respond to your comments and questions</li>
              <li>Improve our service through AI model training (opt-in only)</li>
              <li>Detect and prevent fraud and security threats</li>
              <li>Comply with legal obligations</li>
            </ul>

            <h2>4. Data Storage and Security</h2>
            <p>
              Your data is stored securely using industry-standard encryption:
            </p>
            <ul>
              <li>All data encrypted in transit (TLS 1.3)</li>
              <li>All data encrypted at rest (AES-256)</li>
              <li>Database hosted on Supabase with row-level security</li>
              <li>Regular security audits and penetration testing</li>
              <li>Access tokens encrypted using AES-256-GCM</li>
            </ul>

            <h2>5. Data Sharing</h2>
            <p>We do not sell your personal information. We may share data with:</p>
            <ul>
              <li>
                <strong>Service Providers:</strong> Third parties who perform services on our behalf
                (Stripe for payments, Resend for emails, OpenAI for AI processing)
              </li>
              <li>
                <strong>Integrations:</strong> Services you choose to connect (GitHub, Jira) - only
                data you explicitly sync
              </li>
              <li>
                <strong>Legal Requirements:</strong> When required by law, subpoena, or court order
              </li>
              <li>
                <strong>Business Transfers:</strong> In connection with a merger, acquisition, or
                sale of assets
              </li>
            </ul>

            <h2>6. Your Rights</h2>
            <p>You have the right to:</p>
            <ul>
              <li>Access your personal data</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data</li>
              <li>Export your data (GDPR compliance)</li>
              <li>Opt-out of marketing communications</li>
              <li>Object to processing of your data</li>
            </ul>

            <p>
              To exercise these rights, contact us at{' '}
              <a href="mailto:privacy@specorchestrator.com">privacy@specorchestrator.com</a>
            </p>

            <h2>7. AI and Machine Learning</h2>
            <p>
              We use AI models (OpenAI GPT-4, Anthropic Claude) to generate specifications. Your
              specification content may be sent to these third-party AI providers for processing.
              We have data processing agreements with all AI providers ensuring your data is not
              used to train their models without your explicit consent.
            </p>

            <h2>8. Cookies</h2>
            <p>We use cookies for:</p>
            <ul>
              <li>Authentication and session management</li>
              <li>User preferences and settings</li>
              <li>Analytics and performance monitoring</li>
            </ul>

            <h2>9. International Data Transfers</h2>
            <p>
              Your data may be transferred to and processed in countries other than your own. We
              ensure appropriate safeguards are in place for cross-border data transfers.
            </p>

            <h2>10. Children's Privacy</h2>
            <p>
              Our service is not intended for individuals under 18 years of age. We do not
              knowingly collect personal information from children.
            </p>

            <h2>11. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of material
              changes via email or through the service.
            </p>

            <h2>12. Contact Us</h2>
            <p>
              For questions about this Privacy Policy, contact us at:
              <br />
              Email: <a href="mailto:privacy@specorchestrator.com">privacy@specorchestrator.com</a>
              <br />
              Address: 123 Innovation Drive, San Francisco, CA 94105
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
