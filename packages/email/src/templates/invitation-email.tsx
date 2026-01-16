import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import * as React from 'react';

interface InvitationEmailProps {
  invitedByName: string;
  workspaceName: string;
  organizationName: string;
  roleName: string;
  inviteUrl: string;
  expiresInDays: number;
}

export default function InvitationEmail({
  invitedByName = 'John Doe',
  workspaceName = 'Mobile App Project',
  organizationName = 'Acme Inc',
  roleName = 'Developer',
  inviteUrl = 'https://app.specorchestrator.com/invite/abc123',
  expiresInDays = 7,
}: InvitationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>
        You've been invited to join {workspaceName} on SpecOrchestrator
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>SpecOrchestrator</Heading>

          <Text style={text}>Hi there,</Text>

          <Text style={text}>
            <strong>{invitedByName}</strong> has invited you to join the workspace{' '}
            <strong>{workspaceName}</strong> at <strong>{organizationName}</strong> on
            SpecOrchestrator Enterprise.
          </Text>

          <Section style={infoBox}>
            <Text style={infoText}>
              <strong>Workspace:</strong> {workspaceName}
            </Text>
            <Text style={infoText}>
              <strong>Organization:</strong> {organizationName}
            </Text>
            <Text style={infoText}>
              <strong>Your Role:</strong> {roleName}
            </Text>
          </Section>

          <Section style={buttonContainer}>
            <Button style={button} href={inviteUrl}>
              Accept Invitation
            </Button>
          </Section>

          <Text style={text}>
            This invitation will expire in {expiresInDays} days. If you have any questions,
            please contact {invitedByName} or reply to this email.
          </Text>

          <Text style={footer}>
            SpecOrchestrator Enterprise - AI-Driven Collaborative Specification Development
            <br />
            <Link href="https://specorchestrator.com" style={link}>
              specorchestrator.com
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
  maxWidth: '600px',
};

const h1 = {
  color: '#333',
  fontSize: '24px',
  fontWeight: 'bold',
  margin: '40px 0',
  padding: '0 40px',
  textAlign: 'center' as const,
};

const text = {
  color: '#333',
  fontSize: '16px',
  lineHeight: '26px',
  margin: '16px 40px',
};

const infoBox = {
  backgroundColor: '#f0f7ff',
  border: '1px solid #e0eeff',
  borderRadius: '8px',
  margin: '24px 40px',
  padding: '20px',
};

const infoText = {
  color: '#333',
  fontSize: '14px',
  lineHeight: '24px',
  margin: '8px 0',
};

const buttonContainer = {
  padding: '27px 40px',
};

const button = {
  backgroundColor: '#4f46e5',
  borderRadius: '8px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: 'bold',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'block',
  padding: '12px 20px',
};

const footer = {
  color: '#8898aa',
  fontSize: '12px',
  lineHeight: '16px',
  margin: '24px 40px',
  textAlign: 'center' as const,
};

const link = {
  color: '#4f46e5',
  textDecoration: 'underline',
};
