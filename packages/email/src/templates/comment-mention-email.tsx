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

interface CommentMentionEmailProps {
  mentionedByName: string;
  commentContent: string;
  documentTitle: string;
  workspaceName: string;
  documentUrl: string;
}

export default function CommentMentionEmail({
  mentionedByName = 'Jane Smith',
  commentContent = 'Can you review this section about authentication?',
  documentTitle = 'System Architecture Document',
  workspaceName = 'Mobile App Project',
  documentUrl = 'https://app.specorchestrator.com/workspaces/123/documents/456',
}: CommentMentionEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>
        {mentionedByName} mentioned you in a comment
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>SpecOrchestrator</Heading>

          <Text style={text}>
            <strong>{mentionedByName}</strong> mentioned you in a comment on{' '}
            <strong>{documentTitle}</strong> in <strong>{workspaceName}</strong>.
          </Text>

          <Section style={commentBox}>
            <Text style={commentHeader}>Comment:</Text>
            <Text style={commentText}>"{commentContent}"</Text>
          </Section>

          <Section style={buttonContainer}>
            <Button style={button} href={documentUrl}>
              View Comment
            </Button>
          </Section>

          <Text style={text}>
            Click the button above to view the comment and reply in context.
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

const commentBox = {
  backgroundColor: '#fef3c7',
  border: '1px solid #fde047',
  borderRadius: '8px',
  margin: '24px 40px',
  padding: '20px',
};

const commentHeader = {
  color: '#666',
  fontSize: '12px',
  fontWeight: 'bold',
  textTransform: 'uppercase' as const,
  margin: '0 0 8px 0',
};

const commentText = {
  color: '#333',
  fontSize: '15px',
  fontStyle: 'italic',
  lineHeight: '24px',
  margin: '0',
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
