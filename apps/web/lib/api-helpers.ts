import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import { createServiceClient } from '@specorchestrator/database';
import { handleApiError, UnauthorizedError } from '@specorchestrator/shared';

// Get current user from Clerk
// Note: In Next.js 15, auth() must be awaited
export async function getCurrentUser() {
  const { userId } = await auth();

  if (!userId) {
    throw new UnauthorizedError();
  }

  return userId;
}

// Get user with organization membership
export async function getUserWithOrganization(userId: string) {
  const supabase = createServiceClient();

  const { data: user, error: userError } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (userError || !user) {
    throw new UnauthorizedError('User not found');
  }

  // Get user's organizations
  const { data: orgMembers } = await supabase
    .from('organization_members')
    .select('organization_id, role, organizations(*)')
    .eq('user_id', userId);

  return {
    ...user,
    organizations: orgMembers || [],
  };
}

// Check if user has access to workspace
export async function checkWorkspaceAccess(userId: string, workspaceId: string) {
  const supabase = createServiceClient();

  const { data: member } = await supabase
    .from('workspace_members')
    .select('*, roles(*)')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .single();

  if (!member) {
    throw new UnauthorizedError('Access denied to this workspace');
  }

  return member;
}

// Get workspace with membership check
export async function getWorkspaceWithAccess(userId: string, workspaceId: string) {
  const supabase = createServiceClient();

  // Check access first
  await checkWorkspaceAccess(userId, workspaceId);

  const { data: workspace, error } = await supabase
    .from('workspaces')
    .select('*, organizations(*)')
    .eq('id', workspaceId)
    .single();

  if (error || !workspace) {
    throw new Error('Workspace not found');
  }

  return workspace;
}

// API route wrapper with error handling (for static routes)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createApiHandler<T = any>(
  handler: (req: NextRequest, context?: T) => Promise<NextResponse>
) {
  return async (req: NextRequest, context?: T) => {
    try {
      return await handler(req, context);
    } catch (err) {
      const { status, body } = handleApiError(err);
      return NextResponse.json(body, { status });
    }
  };
}

// API route wrapper for dynamic routes (context required)
export function createDynamicApiHandler<T>(
  handler: (req: NextRequest, context: T) => Promise<NextResponse>
) {
  return async (req: NextRequest, context: T) => {
    try {
      return await handler(req, context);
    } catch (err) {
      const { status, body } = handleApiError(err);
      return NextResponse.json(body, { status });
    }
  };
}

// Parse JSON body with validation
export async function parseBody<T>(req: NextRequest): Promise<T> {
  try {
    return await req.json();
  } catch {
    throw new Error('Invalid JSON body');
  }
}

// Get query params
export function getQueryParams(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  return Object.fromEntries(searchParams.entries());
}

// Pagination helper
export function getPaginationParams(req: NextRequest) {
  const params = getQueryParams(req);
  const page = parseInt(params.page || '1', 10);
  const limit = Math.min(parseInt(params.limit || '20', 10), 100);
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

// Create audit log entry
export async function createAuditLog(params: {
  organizationId?: string;
  workspaceId?: string;
  userId: string;
  action: string;
  resourceType?: string;
  resourceId?: string;
  changes?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  req: NextRequest;
}) {
  const supabase = createServiceClient();

  const { data, error } = await supabase.from('audit_logs').insert({
    organization_id: params.organizationId,
    workspace_id: params.workspaceId,
    user_id: params.userId,
    action: params.action,
    resource_type: params.resourceType,
    resource_id: params.resourceId,
    changes: params.changes || {},
    metadata: params.metadata || {},
    ip_address: params.req.headers.get('x-forwarded-for') || params.req.headers.get('x-real-ip') || null,
    user_agent: params.req.headers.get('user-agent') || null,
  });

  if (error) {
    console.error('Failed to create audit log:', error);
  }

  return data;
}

// Create notification
export async function createNotification(params: {
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, unknown>;
}) {
  const supabase = createServiceClient();

  const { data, error } = await supabase.from('notifications').insert({
    user_id: params.userId,
    type: params.type,
    title: params.title,
    message: params.message,
    link: params.link,
    metadata: params.metadata || {},
  });

  if (error) {
    console.error('Failed to create notification:', error);
  }

  return data;
}
