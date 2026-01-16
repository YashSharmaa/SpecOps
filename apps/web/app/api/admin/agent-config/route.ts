import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
} from '@/lib/api-helpers';
import type { AgentConfigRequest } from '@/types/api-requests';

// GET /api/admin/agent-config - Get agent configurations
export const GET = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const url = new URL(req.url);
  const organizationId = url.searchParams.get('organizationId');

  if (!organizationId) {
    throw new Error('organizationId query parameter is required');
  }

  const supabase = createServiceClient();

  // Verify user is org owner/admin
  const { data: member } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', organizationId)
    .eq('user_id', userId)
    .in('role', ['owner', 'admin'])
    .single();

  if (!member) {
    throw new Error('Access denied');
  }

  // Get configs
  const { data: configs } = await supabase
    .from('agent_configs')
    .select('*')
    .eq('organization_id', organizationId);

  return NextResponse.json({ configs: configs || [] });
});

// POST /api/admin/agent-config - Create/update agent configuration
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const {
    organizationId,
    agentType,
    modelProvider,
    modelName,
    temperature,
    maxTokens,
  } = body as AgentConfigRequest;

  if (!organizationId || !agentType) {
    throw new Error('organizationId and agentType are required');
  }

  const supabase = createServiceClient();

  // Verify user is org owner/admin
  const { data: member } = await supabase
    .from('organization_members')
    .select('role')
    .eq('organization_id', organizationId)
    .eq('user_id', userId)
    .in('role', ['owner', 'admin'])
    .single();

  if (!member) {
    throw new Error('Access denied');
  }

  // Upsert config
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: config, error } = await (supabase.from('agent_configs') as any).upsert({
    organization_id: organizationId,
    agent_type: agentType,
    model_provider: modelProvider,
    model_name: modelName,
    temperature,
    max_tokens: maxTokens,
    is_active: true,
  })
    .select()
    .single();

  if (error) {
    throw new Error('Failed to save configuration');
  }

  return NextResponse.json(config);
});
