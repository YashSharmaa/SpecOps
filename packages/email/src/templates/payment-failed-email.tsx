import * as React from 'react';
import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Text,
  Button,
  Hr,
} from '@react-email/components';

interface PaymentFailedEmailProps {
  organizationName: string;
  amount: number;
  currency: string;
  retryUrl: string;
  invoiceUrl: string;
  failureReason?: string;
}

export function PaymentFailedEmail({
  organizationName = 'Your Organization',
  amount = 49.00,
  currency = 'USD',
  retryUrl = 'https://specorchestrator.com/billing',
  invoiceUrl = 'https://specorchestrator.com/invoices',
  failureReason = 'Your card was declined',
}: PaymentFailedEmailProps) {
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount / 100); // Stripe amounts are in cents

  return (
    <Html>
      <Head />
      <Preview>Payment failed for {organizationName} - Action required</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={box}>
            {/* Header */}
            <div style={header}>
              <Text style={heading}>Payment Failed</Text>
            </div>

            {/* Content */}
            <Text style={paragraph}>
              We were unable to process your payment for <strong>{organizationName}</strong>.
            </Text>

            <div style={infoBox}>
              <Text style={infoText}>
                <strong>Amount:</strong> {formattedAmount}
              </Text>
              <Text style={infoText}>
                <strong>Reason:</strong> {failureReason}
              </Text>
            </div>

            <Text style={paragraph}>
              To continue using SpecOrchestrator Enterprise without interruption, please update
              your payment method and retry the payment.
            </Text>

            {/* CTA Button */}
            <Section style={buttonContainer}>
              <Button style={button} href={retryUrl}>
                Update Payment Method
              </Button>
            </Section>

            <Text style={smallText}>
              You can also{' '}
              <a href={invoiceUrl} style={link}>
                view your invoice
              </a>{' '}
              or contact our support team if you need assistance.
            </Text>

            <Hr style={hr} />

            <Text style={footer}>
              This is an automated email from SpecOrchestrator Enterprise.
              <br />
              If you have questions, contact support@specorchestrator.com
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// Styles
const main = {
  backgroundColor: '#f6f9fc',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  margin: '0 auto',
  padding: '20px 0 48px',
  width: '580px',
};

const box = {
  padding: '0 48px',
};

const header = {
  backgroundColor: '#ef4444',
  padding: '24px',
  borderRadius: '8px 8px 0 0',
};

const heading = {
  fontSize: '24px',
  fontWeight: 'bold',
  color: '#ffffff',
  margin: '0',
  textAlign: 'center' as const,
};

const paragraph = {
  color: '#333',
  fontSize: '16px',
  lineHeight: '24px',
  marginBottom: '16px',
};

const infoBox = {
  backgroundColor: '#fff3cd',
  border: '1px solid #ffc107',
  borderRadius: '6px',
  padding: '16px',
  marginBottom: '24px',
};

const infoText = {
  margin: '4px 0',
  fontSize: '14px',
  color: '#856404',
};

const buttonContainer = {
  textAlign: 'center' as const,
  marginTop: '24px',
  marginBottom: '24px',
};

const button = {
  backgroundColor: '#ef4444',
  borderRadius: '6px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: 'bold',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'inline-block',
  padding: '12px 24px',
};

const hr = {
  borderColor: '#e6ebf1',
  margin: '20px 0',
};

const smallText = {
  color: '#666',
  fontSize: '14px',
  lineHeight: '20px',
};

const link = {
  color: '#4f46e5',
  textDecoration: 'underline',
};

const footer = {
  color: '#8898aa',
  fontSize: '12px',
  lineHeight: '16px',
  marginTop: '20px',
};

export default PaymentFailedEmail;
