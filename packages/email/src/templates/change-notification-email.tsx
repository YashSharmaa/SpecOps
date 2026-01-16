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

interface ChangeNotificationEmailProps {
  changedByName: string;
  documentTitle: string;
  changesSummary: string;
  workspaceName: string;
  documentUrl: string;
  affectedSections: string[];
}

export default function ChangeNotificationEmail({
  changedByName = 'Alice Johnson',
  documentTitle = 'Master Requirements Specification',
  changesSummary = 'Updated authentication requirements',
  workspaceName = 'E-commerce Platform',
  documentUrl = 'https://app.specorchestrator.com/workspaces/123/documents/456',
  affectedSections = ['Architecture Document - Authentication', 'Engineering Plan - TASK-012'],
}: ChangeNotificationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>
        Changes in {documentTitle} may affect your documents
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>SpecOrchestrator</Heading>

          <Text style={text}>
            <strong>{changedByName}</strong> made changes to{' '}
            <strong>{documentTitle}</strong> in <strong>{workspaceName}</strong>.
          </Text>

          <Section style={changeBox}>
            <Text style={changeHeader}>What Changed:</Text>
            <Text style={changeText}>{changesSummary}</Text>
          </Section>

          {affectedSections.length > 0 && (
            <Section style={affectedBox}>
              <Text style={affectedHeader}>Documents That May Need Updates:</Text>
              <ul style={list}>
                {affectedSections.map((section, index) => (
                  <li key={index} style={listItem}>
                    {section}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section style={buttonContainer}>
            <Button style={button} href={documentUrl}>
              Review Changes
            </Button>
          </Section>

          <Text style={text}>
            Our AI has analyzed the impact. Review the suggested updates in your workspace.
          </Text>

          <Text style={footer}>
            SpecOrchestrator Enterprise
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

const changeBox = {
  backgroundColor: '#eff6ff',
  border: '1px solid #bfdbfe',
  borderRadius: '8px',
  margin: '24px 40px',
  padding: '20px',
};

const changeHeader = {
  color: '#666',
  fontSize: '12px',
  fontWeight: 'bold',
  textTransform: 'uppercase' as const,
  margin: '0 0 8px 0',
};

const changeText = {
  color: '#333',
  fontSize: '15px',
  lineHeight: '24px',
  margin: '0',
};

const affectedBox = {
  backgroundColor: '#fef3c7',
  border: '1px solid #fde047',
  borderRadius: '8px',
  margin: '24px 40px',
  padding: '20px',
};

const affectedHeader = {
  color: '#666',
  fontSize: '12px',
  fontWeight: 'bold',
  textTransform: 'uppercase' as const,
  margin: '0 0 12px 0',
};

const list = {
  margin: '0',
  padding: '0 0 0 20px',
};

const listItem = {
  color: '#333',
  fontSize: '14px',
  lineHeight: '24px',
  margin: '4px 0',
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
