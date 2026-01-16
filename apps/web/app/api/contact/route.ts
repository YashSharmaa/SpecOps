import { NextRequest, NextResponse } from 'next/server';
import { createApiHandler, parseBody } from '@/lib/api-helpers';
import { isValidEmail } from '@specorchestrator/shared';

interface ContactFormRequest {
  name: string;
  email: string;
  company?: string;
  message: string;
}

// POST /api/contact - Submit contact form
export const POST = createApiHandler(async (req: NextRequest) => {
  const body = await parseBody(req);
  const { name, email, company, message } = body as ContactFormRequest;

  // Validate required fields
  if (!name || !email || !message) {
    throw new Error('Name, email, and message are required');
  }

  if (!isValidEmail(email)) {
    throw new Error('Invalid email address');
  }

  if (message.length < 10) {
    throw new Error('Message must be at least 10 characters');
  }

  try {
    // Send contact form email via Resend
    const { resend, FROM_EMAIL } = await import('@specorchestrator/email');

    await resend.emails.send({
      from: FROM_EMAIL,
      to: 'sales@specorchestrator.com',
      reply_to: email,
      subject: `Contact Form: ${name} ${company ? `from ${company}` : ''}`,
      html: `
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        ${company ? `<p><strong>Company:</strong> ${company}</p>` : ''}
        <p><strong>Message:</strong></p>
        <p>${message.replace(/\n/g, '<br>')}</p>
        <hr>
        <p style="color: #666; font-size: 12px;">Sent from SpecOrchestrator Contact Form</p>
      `,
    });

    return NextResponse.json({
      success: true,
      message: 'Thank you for contacting us! We will respond within 24 hours.',
    });
  } catch (error) {
    console.error('Contact form error:', error);
    throw new Error('Failed to send message. Please try again or email support@specorchestrator.com directly.');
  }
});
