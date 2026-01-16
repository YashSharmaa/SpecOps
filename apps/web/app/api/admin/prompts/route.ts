import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createApiHandler, getCurrentUser, parseBody, createAuditLog } from '@/lib/api-helpers';
import { z } from 'zod';
import { validateSchema } from '@specorchestrator/shared';

interface MemberRole {
  role: string;
}

interface PromptWithMembers {
  id: string;
  is_system: boolean;
  version: number;
}

const createPromptSchema = z.object({
  organizationId: z.string().uuid(),
  agentType: z.string(),
  name: z.string().min(1),
  template: z.string().min(1),
  variables: z.array(z.string()).optional(),
});

const updatePromptSchema = z.object({
  name: z.string().min(1).optional(),
  template: z.string().min(1).optional(),
  variables: z.array(z.string()).optional(),
});

// GET /api/admin/prompts - List prompts
export const GET = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const url = new URL(req.url);
  const organizationId = url.searchParams.get('organizationId');

  if (!organizationId) {
    throw new Error('organizationId query parameter is required');
  }

  const supabase = createServiceClient();

  // Verify user is admin/owner
  const { data: member } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', organizationId)
    .eq('user_id', userId)
    .single();

  const typedMember = member as unknown as MemberRole;

  if (!typedMember || !['owner', 'admin'].includes(typedMember.role)) {
    throw new Error('Unauthorized');
  }

  // Get custom prompts for this organization
  const { data: customPrompts, error: customError } = await supabase
    .from('prompts')
    .select('*')
    .eq('organization_id', organizationId)
    .order('agent_type, created_at');

  // Get system prompts
  const { data: systemPrompts, error: systemError } = await supabase
    .from('prompts')
    .select('*')
    .is('organization_id', null)
    .eq('is_system', true)
    .order('agent_type');

  if (customError || systemError) {
    throw new Error('Failed to fetch prompts');
  }

  return NextResponse.json({
    customPrompts: customPrompts || [],
    systemPrompts: systemPrompts || [],
  });
});

// POST /api/admin/prompts - Create custom prompt
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const data = validateSchema(createPromptSchema, body);

  const supabase = createServiceClient();

  // Verify user is admin/owner
  const { data: member } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', data.organizationId)
    .eq('user_id', userId)
    .single();

  const typedMember = member as unknown as MemberRole;

  if (!typedMember || !['owner', 'admin'].includes(typedMember.role)) {
    throw new Error('Unauthorized');
  }

  // Create prompt
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: prompt, error } = await (supabase.from('prompts') as any).insert({
    organization_id: data.organizationId,
    agent_type: data.agentType,
    name: data.name,
    template: data.template,
    variables: data.variables || [],
    is_system: false,
    version: 1,
    created_by: userId,
  })
    .select()
    .single();

  if (error) {
    throw new Error('Failed to create prompt');
  }

  // Create audit log
  await createAuditLog({
    organizationId: data.organizationId,
    userId,
    action: 'prompt.created',
    resourceType: 'prompt',
    resourceId: prompt.id,
    metadata: {
      agentType: data.agentType,
      name: data.name,
    },
    req,
  });

  return NextResponse.json(prompt, { status: 201 });
});

// PATCH /api/admin/prompts/[id] - Update prompt
export const PATCH = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const data = validateSchema(updatePromptSchema, body);
  const url = new URL(req.url);
  const promptId = url.searchParams.get('id');

  if (!promptId) {
    throw new Error('Prompt ID is required');
  }

  const supabase = createServiceClient();

  // Get prompt and verify ownership
  const { data: prompt } = await supabase
    .from('prompts')
    .select('*, organization_members!inner(*)')
    .eq('id', promptId)
    .eq('organization_members.user_id', userId)
    .single();

  const typedPrompt = prompt as unknown as PromptWithMembers;

  if (!typedPrompt || typedPrompt.is_system) {
    throw new Error('Cannot modify system prompts');
  }

  // Update prompt
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: updated, error } = await (supabase.from('prompts') as any).update({
    ...data,
    version: typedPrompt.version + 1,
  })
    .eq('id', promptId)
    .select()
    .single();

  if (error) {
    throw new Error('Failed to update prompt');
  }

  return NextResponse.json(updated);
});

// DELETE /api/admin/prompts/[id] - Delete custom prompt
export const DELETE = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const url = new URL(req.url);
  const promptId = url.searchParams.get('id');

  if (!promptId) {
    throw new Error('Prompt ID is required');
  }

  const supabase = createServiceClient();

  // Get prompt and verify ownership
  const { data: prompt } = await supabase
    .from('prompts')
    .select('*, organization_members!inner(*)')
    .eq('id', promptId)
    .eq('organization_members.user_id', userId)
    .single();

  const typedPrompt = prompt as unknown as PromptWithMembers;

  if (!typedPrompt || typedPrompt.is_system) {
    throw new Error('Cannot delete system prompts');
  }

  // Delete prompt
  const { error } = await supabase.from('prompts').delete().eq('id', promptId);

  if (error) {
    throw new Error('Failed to delete prompt');
  }

  return NextResponse.json({ success: true });
});
