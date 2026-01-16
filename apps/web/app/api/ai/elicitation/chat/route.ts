import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { RequirementsAssistantAgent, loadAgentConfig, Message } from '@specorchestrator/ai-agents';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
} from '@/lib/api-helpers';
import { sendAIMessageSchema, validateSchema } from '@specorchestrator/shared';
import type { AISession } from '@/types/supabase-responses';

interface AISessionWithWorkspace extends AISession {
  workspaces: {
    organization_id: string;
    workspace_members: { user_id: string }[];
  };
}

// POST /api/ai/elicitation/chat - Send message in requirements session
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);

  // Validate request
  const data = validateSchema(sendAIMessageSchema, body);

  const supabase = createServiceClient();

  // Get session
  const { data: session } = await supabase
    .from('ai_sessions')
    .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
    .eq('id', data.sessionId)
    .eq('workspaces.workspace_members.user_id', userId)
    .single();

  const typedSession = session as unknown as AISessionWithWorkspace;

  if (!typedSession) {
    throw new Error('Session not found or access denied');
  }

  // Save user message
  await supabase.from('ai_messages').insert({
    session_id: data.sessionId,
    role: 'user',
    content: data.content,
  });

  // Get conversation history
  const { data: messages } = await supabase
    .from('ai_messages')
    .select('role, content')
    .eq('session_id', data.sessionId)
    .order('created_at', { ascending: true });

  const typedMessages = (messages || []).map((m) => ({
    role: m.role as 'user' | 'assistant' | 'system',
    content: m.content,
  })) as Message[];

  // Load agent configuration
  const agentConfig = await loadAgentConfig(
    'requirements_assistant',
    typedSession.workspaces.organization_id,
    supabase
  );

  // Get AI response
  const agent = new RequirementsAssistantAgent(agentConfig);
  const result = await agent.execute({
    action: 'continue',
    userMessage: data.content,
    conversationHistory: typedMessages || [],
  });

  if (!result.success) {
    throw new Error(result.error || 'Failed to get AI response');
  }

  // Save assistant message
  await supabase.from('ai_messages').insert({
    session_id: data.sessionId,
    role: 'assistant',
    content: result.content,
  });

  // Track generation
  await supabase.from('ai_generations').insert({
    workspace_id: typedSession.workspace_id,
    agent_type: 'requirements_assistant',
    input_context: { userMessage: data.content },
    output_content: result.content,
    model_used: agentConfig.modelName,
    status: 'completed',
  });

  return NextResponse.json({
    message: result.content,
    session: typedSession,
  });
});
