import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
  getPaginationParams,
  createAuditLog,
} from '@/lib/api-helpers';
import {
  createWorkspaceSchema,
  validateSchema,
  ForbiddenError,
} from '@specorchestrator/shared';

// GET /api/workspaces - List all workspaces user has access to
export const GET = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const { limit, offset } = getPaginationParams(req);

  const supabase = createServiceClient();

  // Get all workspaces where user is a member
  const { data: workspaces, error, count } = await supabase
    .from('workspaces')
    .select('*, organizations(*), workspace_members!inner(user_id)', { count: 'exact' })
    .eq('workspace_members.user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error('Failed to fetch workspaces');
  }

  // Get member count for each workspace
  const workspaceIds = workspaces?.map((w) => w.id) || [];
  const { data: memberCounts } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .in('workspace_id', workspaceIds);

  const memberCountMap = (memberCounts || []).reduce((acc, m) => {
    acc[m.workspace_id] = (acc[m.workspace_id] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const workspacesWithCounts = workspaces?.map((w) => ({
    ...w,
    memberCount: memberCountMap[w.id] || 0,
  }));

  return NextResponse.json({
    workspaces: workspacesWithCounts || [],
    pagination: {
      total: count || 0,
      limit,
      offset,
      hasMore: (count || 0) > offset + limit,
    },
  });
});

// POST /api/workspaces - Create new workspace
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);

  // Validate request body
  const data = validateSchema(createWorkspaceSchema, body);

  const supabase = createServiceClient();

  // Check if user is member of the organization
  const { data: orgMember } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', data.organizationId)
    .eq('user_id', userId)
    .single();

  if (!orgMember) {
    throw new ForbiddenError('You are not a member of this organization');
  }

  // Create workspace
  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .insert({
      organization_id: data.organizationId,
      name: data.name,
      description: data.description,
      created_by: userId,
    })
    .select()
    .single();

  if (workspaceError) {
    throw new Error('Failed to create workspace');
  }

  // Get default "project_manager" role
  const { data: pmRole } = await supabase
    .from('roles')
    .select('id')
    .eq('name', 'project_manager')
    .eq('is_system', true)
    .single();

  if (!pmRole) {
    throw new Error('Default role not found');
  }

  // Add creator as project manager
  const { error: memberError } = await supabase.from('workspace_members').insert({
    workspace_id: workspace.id,
    user_id: userId,
    role_id: pmRole.id,
    added_by: userId,
  });

  if (memberError) {
    // Rollback workspace creation
    await supabase.from('workspaces').delete().eq('id', workspace.id);
    throw new Error('Failed to add user to workspace');
  }

  // Create audit log
  await createAuditLog({
    organizationId: data.organizationId,
    workspaceId: workspace.id,
    userId,
    action: 'workspace.created',
    resourceType: 'workspace',
    resourceId: workspace.id,
    metadata: { name: workspace.name },
    req,
  });

  return NextResponse.json(workspace, { status: 201 });
});
