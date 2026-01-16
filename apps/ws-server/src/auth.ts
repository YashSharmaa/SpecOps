import { verifyToken } from '@clerk/backend';
import { config } from './config';

export interface AuthenticatedUser {
  userId: string;
  email?: string;
  fullName?: string;
}

/**
 * Verify Clerk JWT token from WebSocket connection
 */
export async function verifyClerkToken(token: string): Promise<AuthenticatedUser | null> {
  try {
    const payload = await verifyToken(token, {
      secretKey: config.clerk.secretKey,
      issuer: (iss) => iss.startsWith('https://'),
    });

    if (!payload.sub) {
      console.error('Invalid token: no subject');
      return null;
    }

    return {
      userId: payload.sub,
      email: payload.email as string | undefined,
      fullName: payload.name as string | undefined,
    };
  } catch (error) {
    console.error('Token verification failed:', error);
    return null;
  }
}

/**
 * Check if user has access to a document
 */
export async function checkDocumentAccess(
  userId: string,
  documentId: string,
  supabase: any
): Promise<boolean> {
  try {
    // Check if user is a member of the workspace that owns this document
    const { data, error } = await supabase
      .from('documents')
      .select(`
        id,
        workspaces!inner(
          id,
          workspace_members!inner(user_id)
        )
      `)
      .eq('id', documentId)
      .eq('workspaces.workspace_members.user_id', userId)
      .single();

    if (error || !data) {
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error checking document access:', error);
    return false;
  }
}
