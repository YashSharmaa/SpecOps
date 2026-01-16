import { Resend } from 'resend';

if (!process.env.RESEND_API_KEY) {
  console.warn('RESEND_API_KEY is not defined - emails will not be sent');
}

export const resend = new Resend(process.env.RESEND_API_KEY || '');

export const FROM_EMAIL = 'SpecOrchestrator <noreply@specorchestrator.com>';
export const REPLY_TO_EMAIL = 'support@specorchestrator.com';
