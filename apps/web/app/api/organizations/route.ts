import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
  createAuditLog,
} from '@/lib/api-helpers';
import {
  createOrganizationSchema,
  validateSchema,
  ConflictError,
} from '@specorchestrator/shared';
import { createUniqueSlug } from '@specorchestrator/shared';

// GET /api/organizations - List user's organizations
export const GET = createApiHandler(async () => {
  const userId = await getCurrentUser();

  const supabase = createServiceClient();

  const { data: organizations, error } = await supabase
    .from('organization_members')
    .select('role, organizations(*)')
    .eq('user_id', userId)
    .order('organizations(created_at)', { ascending: false });

  if (error) {
    throw new Error('Failed to fetch organizations');
  }

  return NextResponse.json({
    organizations: organizations?.map((om) => ({
      ...om.organizations,
      userRole: om.role,
    })) || [],
  });
});

// POST /api/organizations - Create new organization
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);

  // Validate request body
  const data = validateSchema(createOrganizationSchema, body);

  const supabase = createServiceClient();

  // Check if slug is already taken
  const checkSlugExists = async (slug: string) => {
    const { data } = await supabase
      .from('organizations')
      .select('id')
      .eq('slug', slug)
      .single();
    return !!data;
  };

  // Ensure unique slug
  const finalSlug = await createUniqueSlug(data.slug, checkSlugExists);

  // Create organization
  const { data: organization, error: orgError } = await supabase
    .from('organizations')
    .insert({
      name: data.name,
      slug: finalSlug,
    })
    .select()
    .single();

  if (orgError) {
    if (orgError.code === '23505') {
      // Unique violation
      throw new ConflictError('Organization slug already exists');
    }
    throw new Error('Failed to create organization');
  }

  // Ensure user exists in database (in case Clerk webhook hasn't fired yet)
  const { data: existingUser } = await supabase
    .from('users')
    .select('id')
    .eq('id', userId)
    .single();

  if (!existingUser) {
    // Get current user from Clerk to create in database
    const { currentUser } = await import('@clerk/nextjs');
    const clerkUser = await currentUser();

    if (clerkUser) {
      await supabase.from('users').insert({
        id: clerkUser.id,
        email: clerkUser.emailAddresses[0]?.emailAddress || '',
        full_name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || null,
        avatar_url: clerkUser.imageUrl || null,
      });
    }
  }

  // Add creator as owner
  const { error: memberError } = await supabase.from('organization_members').insert({
    organization_id: organization.id,
    user_id: userId,
    role: 'owner',
    added_by: userId,
  });

  if (memberError) {
    console.error('Error adding user to organization:', memberError);
    // Rollback organization creation
    await supabase.from('organizations').delete().eq('id', organization.id);
    throw new Error(`Failed to add user to organization: ${memberError.message}`);
  }

  // Create audit log
  await createAuditLog({
    organizationId: organization.id,
    userId,
    action: 'organization.created',
    resourceType: 'organization',
    resourceId: organization.id,
    metadata: { name: organization.name, slug: organization.slug },
    req,
  });

  return NextResponse.json(organization, { status: 201 });
});
