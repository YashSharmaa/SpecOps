import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createDynamicApiHandler,
  getCurrentUser,
  parseBody,
  createAuditLog,
} from '@/lib/api-helpers';
import {
  updateOrganizationSchema,
  validateSchema,
  ForbiddenError,
} from '@specorchestrator/shared';

// Helper to check organization access
async function getOrganizationWithAccess(userId: string, organizationId: string) {
  const supabase = createServiceClient();

  const { data: member } = await supabase
    .from('organization_members')
    .select('role, organizations(*)')
    .eq('organization_id', organizationId)
    .eq('user_id', userId)
    .single();

  if (!member) {
    throw new ForbiddenError('You are not a member of this organization');
  }

  return {
    organization: member.organizations,
    userRole: member.role,
  };
}

// GET /api/organizations/[id] - Get organization details
export const GET = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: organizationId } = await context.params;

    const { organization, userRole } = await getOrganizationWithAccess(
      userId,
      organizationId
    );

    const supabase = createServiceClient();

    // Get member count
    const { count: memberCount } = await supabase
      .from('organization_members')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', organizationId);

    // Get workspace count
    const { count: workspaceCount } = await supabase
      .from('workspaces')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .eq('status', 'active');

    return NextResponse.json({
      ...organization,
      userRole,
      stats: {
        memberCount: memberCount || 0,
        workspaceCount: workspaceCount || 0,
      },
    });
  }
);

// PATCH /api/organizations/[id] - Update organization
export const PATCH = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: organizationId } = await context.params;
    const body = await parseBody(req);

    // Check access
    const { userRole } = await getOrganizationWithAccess(userId, organizationId);

    // Only owner/admin can update
    if (userRole !== 'owner' && userRole !== 'admin') {
      throw new ForbiddenError('Only owners and admins can update organization');
    }

    // Validate request body
    const data = validateSchema(updateOrganizationSchema, body);

    const supabase = createServiceClient();

    // Update organization
    const { data: organization, error } = await supabase
      .from('organizations')
      .update(data)
      .eq('id', organizationId)
      .select()
      .single();

    if (error) {
      throw new Error('Failed to update organization');
    }

    // Create audit log
    await createAuditLog({
      organizationId,
      userId,
      action: 'organization.updated',
      resourceType: 'organization',
      resourceId: organizationId,
      changes: data,
      req,
    });

    return NextResponse.json(organization);
  }
);

// DELETE /api/organizations/[id] - Delete organization
export const DELETE = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: organizationId } = await context.params;

    // Check access
    const { userRole } = await getOrganizationWithAccess(userId, organizationId);

    // Only owner can delete
    if (userRole !== 'owner') {
      throw new ForbiddenError('Only the owner can delete the organization');
    }

    const supabase = createServiceClient();

    // Delete organization (will cascade delete everything)
    const { error } = await supabase
      .from('organizations')
      .delete()
      .eq('id', organizationId);

    if (error) {
      throw new Error('Failed to delete organization');
    }

    // Create audit log (will be deleted with organization, but useful for logging)
    await createAuditLog({
      organizationId,
      userId,
      action: 'organization.deleted',
      resourceType: 'organization',
      resourceId: organizationId,
      req,
    });

    return NextResponse.json({ success: true });
  }
);
