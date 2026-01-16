import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { RequirementsAssistantAgent, loadAgentConfig } from '@specorchestrator/ai-agents';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
  getWorkspaceWithAccess,
} from '@/lib/api-helpers';
import { startAISessionSchema, validateSchema } from '@specorchestrator/shared';

// POST /api/ai/elicitation/start - Start requirements elicitation session
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);

  // Validate request
  const data = validateSchema(startAISessionSchema, body);

  // Check workspace access
  const workspace = await getWorkspaceWithAccess(userId, data.workspaceId);

  const supabase = createServiceClient();

  // Create AI session
  const { data: session, error: sessionError } = await supabase
    .from('ai_sessions')
    .insert({
      workspace_id: data.workspaceId,
      user_id: userId,
      session_type: data.sessionType || 'requirements',
      context: data.initialContext || {},
    })
    .select()
    .single();

  if (sessionError) {
    throw new Error('Failed to create AI session');
  }

  // Load agent configuration
  const agentConfig = await loadAgentConfig(
    'requirements_assistant',
    workspace.organization_id,
    supabase
  );

  // Initialize Requirements Assistant Agent
  const agent = new RequirementsAssistantAgent(agentConfig);

  // Start elicitation
  const result = await agent.execute({
    action: 'start',
    context: data.initialContext || {},
  });

  if (!result.success) {
    throw new Error(result.error || 'Failed to start elicitation');
  }

  // Save assistant's first message
  const { error: messageError } = await supabase.from('ai_messages').insert([
    {
      session_id: session.id,
      role: 'assistant',
      content: result.content,
    },
  ]);

  if (messageError) {
    console.error('Failed to save AI message:', messageError);
  }

  // Track generation
  await supabase.from('ai_generations').insert({
    workspace_id: data.workspaceId,
    agent_type: 'requirements_assistant',
    input_context: data.initialContext || {},
    output_content: result.content,
    model_used: agentConfig.modelName,
    status: 'completed',
  });

  return NextResponse.json({
    session,
    message: result.content,
  }, { status: 201 });
});
