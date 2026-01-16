import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

/**
 * Secure token encryption using AES-256-GCM
 * Uses environment variable as encryption key
 */

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32;
const IV_LENGTH = 16;
const SALT_LENGTH = 64;

/**
 * Get or generate encryption key from environment
 */
function getEncryptionKey(): Buffer {
  const secret = process.env.ENCRYPTION_SECRET || process.env.CLERK_SECRET_KEY || 'fallback-secret-key-change-in-production';

  if (!process.env.ENCRYPTION_SECRET && process.env.NODE_ENV === 'production') {
    console.warn('WARNING: ENCRYPTION_SECRET not set in production. Using fallback which is insecure!');
  }

  // Use salt to derive a key from the secret
  const salt = Buffer.from('specorchestrator-salt-v1');
  return scryptSync(secret, salt, KEY_LENGTH);
}

/**
 * Encrypt a token/secret
 */
export function encryptToken(plaintext: string): string {
  try {
    const key = getEncryptionKey();
    const iv = randomBytes(IV_LENGTH);
    const salt = randomBytes(SALT_LENGTH);

    const cipher = createCipheriv(ALGORITHM, key, iv);

    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    // Format: salt:iv:authTag:encrypted
    const result = [
      salt.toString('hex'),
      iv.toString('hex'),
      authTag.toString('hex'),
      encrypted,
    ].join(':');

    return Buffer.from(result).toString('base64');
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Failed to encrypt token');
  }
}

/**
 * Decrypt a token/secret
 */
export function decryptToken(encrypted: string): string {
  try {
    const key = getEncryptionKey();

    // Decode from base64
    const decoded = Buffer.from(encrypted, 'base64').toString('utf8');
    const parts = decoded.split(':');

    if (parts.length !== 4) {
      throw new Error('Invalid encrypted token format');
    }

    const [_saltHex, ivHex, authTagHex, encryptedData] = parts;

    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    const decipher = createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Failed to decrypt token');
  }
}

/**
 * Hash a value for storage (one-way)
 */
export function hashValue(value: string): string {
  const { createHash } = require('crypto');
  return createHash('sha256').update(value).digest('hex');
}

/**
 * Generate a secure random token
 */
export function generateSecureToken(length = 32): string {
  return randomBytes(length).toString('hex');
}
