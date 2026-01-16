import { render } from '@react-email/render';
import { resend, FROM_EMAIL, REPLY_TO_EMAIL } from './client';
import InvitationEmail from './templates/invitation-email';
import CommentMentionEmail from './templates/comment-mention-email';
import ChangeNotificationEmail from './templates/change-notification-email';
import PaymentFailedEmail from './templates/payment-failed-email';

/**
 * Send workspace invitation email
 */
export async function sendInvitationEmail(params: {
  to: string;
  invitedByName: string;
  workspaceName: string;
  organizationName: string;
  roleName: string;
  inviteUrl: string;
}) {
  const html = render(
    InvitationEmail({
      invitedByName: params.invitedByName,
      workspaceName: params.workspaceName,
      organizationName: params.organizationName,
      roleName: params.roleName,
      inviteUrl: params.inviteUrl,
      expiresInDays: 7,
    })
  );

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: params.to,
      reply_to: REPLY_TO_EMAIL,
      subject: `You've been invited to ${params.workspaceName} on SpecOrchestrator`,
      html,
    });

    if (error) {
      console.error('Error sending invitation email:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Failed to send invitation email:', error);
    throw error;
  }
}

/**
 * Send comment mention email
 */
export async function sendCommentMentionEmail(params: {
  to: string;
  mentionedByName: string;
  commentContent: string;
  documentTitle: string;
  workspaceName: string;
  documentUrl: string;
}) {
  const html = render(
    CommentMentionEmail({
      mentionedByName: params.mentionedByName,
      commentContent: params.commentContent,
      documentTitle: params.documentTitle,
      workspaceName: params.workspaceName,
      documentUrl: params.documentUrl,
    })
  );

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: params.to,
      reply_to: REPLY_TO_EMAIL,
      subject: `${params.mentionedByName} mentioned you in ${params.documentTitle}`,
      html,
    });

    if (error) {
      console.error('Error sending mention email:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Failed to send mention email:', error);
    throw error;
  }
}

/**
 * Send change notification email
 */
export async function sendChangeNotificationEmail(params: {
  to: string;
  changedByName: string;
  documentTitle: string;
  changesSummary: string;
  workspaceName: string;
  documentUrl: string;
  affectedSections: string[];
}) {
  const html = render(
    ChangeNotificationEmail({
      changedByName: params.changedByName,
      documentTitle: params.documentTitle,
      changesSummary: params.changesSummary,
      workspaceName: params.workspaceName,
      documentUrl: params.documentUrl,
      affectedSections: params.affectedSections,
    })
  );

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: params.to,
      reply_to: REPLY_TO_EMAIL,
      subject: `Updates in ${params.documentTitle} may affect your work`,
      html,
    });

    if (error) {
      console.error('Error sending change notification:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Failed to send change notification:', error);
    throw error;
  }
}

/**
 * Send payment failed email
 */
export async function sendPaymentFailedEmail(params: {
  to: string;
  organizationName: string;
  amount: number;
  currency?: string;
  failureReason?: string;
  retryUrl?: string;
  invoiceUrl?: string;
}) {
  const html = render(
    PaymentFailedEmail({
      organizationName: params.organizationName,
      amount: params.amount,
      currency: params.currency || 'USD',
      failureReason: params.failureReason,
      retryUrl: params.retryUrl || `${process.env.NEXT_PUBLIC_APP_URL}/billing`,
      invoiceUrl: params.invoiceUrl || `${process.env.NEXT_PUBLIC_APP_URL}/billing/invoices`,
    })
  );

  try {
    const { data, error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: params.to,
      reply_to: REPLY_TO_EMAIL,
      subject: `Payment Failed for ${params.organizationName} - Action Required`,
      html,
    });

    if (error) {
      console.error('Error sending payment failed email:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Failed to send payment failed email:', error);
    throw error;
  }
}

/**
 * Send batch notifications
 */
export async function sendBatchEmails(
  emails: Array<{
    to: string;
    subject: string;
    html: string;
  }>
) {
  try {
    const { data, error } = await resend.batch.send(
      emails.map((email) => ({
        from: FROM_EMAIL,
        to: email.to,
        subject: email.subject,
        html: email.html,
      }))
    );

    if (error) {
      console.error('Error sending batch emails:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Failed to send batch emails:', error);
    throw error;
  }
}
