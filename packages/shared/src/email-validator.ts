/**
 * Email validation utilities
 */

// RFC 5322 compliant email regex (simplified)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// More strict email validation
const STRICT_EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

/**
 * Validate email format (basic check)
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }

  return EMAIL_REGEX.test(email.trim());
}

/**
 * Validate email format (strict RFC 5322 compliance)
 */
export function isValidEmailStrict(email: string): boolean {
  if (!email || typeof email !== 'string') {
    return false;
  }

  const trimmed = email.trim();

  // Check length
  if (trimmed.length > 254) {
    return false;
  }

  // Check format
  if (!STRICT_EMAIL_REGEX.test(trimmed)) {
    return false;
  }

  // Check local part (before @) length
  const [local, domain] = trimmed.split('@');
  if (local.length > 64) {
    return false;
  }

  // Check domain part length
  if (domain.length > 253) {
    return false;
  }

  return true;
}

/**
 * Get email validation error message
 */
export function getEmailValidationError(email: string): string | null {
  if (!email || email.trim() === '') {
    return 'Email is required';
  }

  const trimmed = email.trim();

  if (trimmed.length > 254) {
    return 'Email is too long (max 254 characters)';
  }

  if (!trimmed.includes('@')) {
    return 'Email must contain @';
  }

  const [local, domain] = trimmed.split('@');

  if (!local || local.length === 0) {
    return 'Email must have text before @';
  }

  if (local.length > 64) {
    return 'Text before @ is too long (max 64 characters)';
  }

  if (!domain || domain.length === 0) {
    return 'Email must have domain after @';
  }

  if (!domain.includes('.')) {
    return 'Email domain must contain a dot (.)';
  }

  if (!STRICT_EMAIL_REGEX.test(trimmed)) {
    return 'Email format is invalid';
  }

  return null;
}

/**
 * Validate multiple emails (comma or semicolon separated)
 */
export function validateMultipleEmails(input: string): { valid: string[]; invalid: string[] } {
  const emails = input.split(/[,;]/).map((e) => e.trim()).filter(Boolean);

  const valid: string[] = [];
  const invalid: string[] = [];

  for (const email of emails) {
    if (isValidEmail(email)) {
      valid.push(email);
    } else {
      invalid.push(email);
    }
  }

  return { valid, invalid };
}

/**
 * Normalize email address (lowercase, trim)
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Check if email is from a disposable email provider
 */
export function isDisposableEmail(email: string): boolean {
  const disposableDomains = [
    'tempmail.com',
    '10minutemail.com',
    'guerrillamail.com',
    'mailinator.com',
    'throwaway.email',
    'temp-mail.org',
  ];

  const domain = email.split('@')[1]?.toLowerCase();
  return disposableDomains.includes(domain);
}
