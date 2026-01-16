import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
  parseBody,
  getWorkspaceWithAccess,
  createAuditLog,
} from '@/lib/api-helpers';
import {
  updateWorkspaceSchema,
  validateSchema,
} from '@specorchestrator/shared';

// GET /api/workspaces/[id] - Get workspace details
export const GET = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: workspaceId } = await context.params;

    const workspace = await getWorkspaceWithAccess(userId, workspaceId);

    const supabase = createServiceClient();

    // Get member count
    const { count: memberCount } = await supabase
      .from('workspace_members')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId);

    // Get document count
    const { count: documentCount } = await supabase
      .from('documents')
      .select('*', { count: 'exact', head: true })
      .eq('workspace_id', workspaceId);

    // Get recent activity
    const { data: recentDocuments } = await supabase
      .from('documents')
      .select('id, title, type, updated_at')
      .eq('workspace_id', workspaceId)
      .order('updated_at', { ascending: false })
      .limit(5);

    return NextResponse.json({
      ...workspace,
      stats: {
        memberCount: memberCount || 0,
        documentCount: documentCount || 0,
      },
      recentDocuments: recentDocuments || [],
    });
  }
);

// PATCH /api/workspaces/[id] - Update workspace
export const PATCH = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: workspaceId } = await context.params;
    const body = await parseBody(req);

    // Check access
    await getWorkspaceWithAccess(userId, workspaceId);

    // Validate request body
    const data = validateSchema(updateWorkspaceSchema, body);

    const supabase = createServiceClient();

    // Update workspace
    const { data: workspace, error } = await supabase
      .from('workspaces')
      .update(data)
      .eq('id', workspaceId)
      .select()
      .single();

    if (error) {
      throw new Error('Failed to update workspace');
    }

    // Create audit log
    await createAuditLog({
      workspaceId,
      userId,
      action: 'workspace.updated',
      resourceType: 'workspace',
      resourceId: workspaceId,
      changes: data,
      req,
    });

    return NextResponse.json(workspace);
  }
);

// DELETE /api/workspaces/[id] - Delete (archive) workspace
export const DELETE = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: workspaceId } = await context.params;

    // Check access
    const workspace = await getWorkspaceWithAccess(userId, workspaceId);

    const supabase = createServiceClient();

    // Soft delete by setting status to 'deleted'
    const { error } = await supabase
      .from('workspaces')
      .update({ status: 'deleted' })
      .eq('id', workspaceId);

    if (error) {
      throw new Error('Failed to delete workspace');
    }

    // Create audit log
    await createAuditLog({
      organizationId: workspace.organization_id,
      workspaceId,
      userId,
      action: 'workspace.deleted',
      resourceType: 'workspace',
      resourceId: workspaceId,
      req,
    });

    return NextResponse.json({ success: true });
  }
);
