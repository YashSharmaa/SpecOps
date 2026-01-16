import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { RequirementsAssistantAgent, loadAgentConfig, Message } from '@specorchestrator/ai-agents';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
} from '@/lib/api-helpers';
import * as Y from 'yjs';

interface GenerateSRSRequest {
  sessionId: string;
}

interface AISessionWithWorkspace {
  id: string;
  workspace_id: string;
  user_id: string;
  workspaces: {
    organization_id: string;
    workspace_members: { user_id: string }[];
  };
}

// POST /api/ai/elicitation/generate-srs - Generate SRS from conversation
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const { sessionId } = body as GenerateSRSRequest;

  if (!sessionId) {
    throw new Error('sessionId is required');
  }

  const supabase = createServiceClient();

  // Get session
  const { data: session } = await supabase
    .from('ai_sessions')
    .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
    .eq('id', sessionId)
    .eq('workspaces.workspace_members.user_id', userId)
    .single();

  const typedSession = session as unknown as AISessionWithWorkspace;

  if (!typedSession) {
    throw new Error('Session not found or access denied');
  }

  // Get conversation history
  const { data: messages } = await supabase
    .from('ai_messages')
    .select('role, content')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });

  if (!messages || messages.length === 0) {
    throw new Error('No conversation history found');
  }

  const typedMessages = messages.map((m) => ({
    role: m.role as 'user' | 'assistant' | 'system',
    content: m.content,
  })) as Message[];

  // Load agent configuration
  const agentConfig = await loadAgentConfig(
    'requirements_assistant',
    typedSession.workspaces.organization_id,
    supabase
  );

  // Generate SRS
  const agent = new RequirementsAssistantAgent(agentConfig);
  const result = await agent.execute({
    action: 'generate_srs',
    conversationHistory: typedMessages,
  });

  if (!result.success) {
    throw new Error(result.error || 'Failed to generate SRS');
  }

  // Create master spec document
  const { data: document, error: docError } = await supabase
    .from('documents')
    .insert({
      workspace_id: typedSession.workspace_id,
      type: 'master_spec',
      title: 'Software Requirements Specification',
      created_by: userId,
      last_edited_by: userId,
    })
    .select()
    .single();

  if (docError) {
    throw new Error('Failed to create document');
  }

  // Initialize Y.js document with SRS content
  const ydoc = new Y.Doc();
  const fragment = ydoc.get('default', Y.XmlFragment); // Correct method!

  // Convert markdown to simple paragraph structure
  // Split by double newlines to get paragraphs
  const paragraphs = result.content.split('\n\n').filter(p => p.trim());

  paragraphs.forEach((paraText) => {
    const paragraph = new Y.XmlElement('paragraph');
    const textNode = new Y.XmlText();
    // Insert the full paragraph text (including markdown formatting)
    textNode.insert(0, paraText);
    paragraph.insert(0, [textNode]);
    fragment.push([paragraph]);
  });

  // Encode Y.js state
  const state = Y.encodeStateAsUpdate(ydoc);
  const stateBuffer = Buffer.from(state);

  console.log(`[SRS Generation] Created Y.js state: ${state.length} bytes for document ${document.id}`);

  // Store metadata for reference/export
  await supabase
    .from('documents')
    .update({
      metadata: {
        initialContent: result.content, // Keep original for export
        aiReadableContent: result.content, // For multi-agent consumption
        contentInitialized: true,
      },
    })
    .eq('id', document.id);

  // Initialize Y.js state with actual content
  await supabase.from('document_ydoc_state').insert({
    document_id: document.id,
    ydoc_state: stateBuffer,
  });

  // Update session status
  await supabase
    .from('ai_sessions')
    .update({
      status: 'completed',
      completed_at: new Date().toISOString(),
    })
    .eq('id', sessionId);

  // Track generation
  await supabase.from('ai_generations').insert({
    workspace_id: typedSession.workspace_id,
    agent_type: 'requirements_assistant',
    input_context: { sessionId, messageCount: typedMessages.length },
    output_content: result.content,
    model_used: agentConfig.modelName,
    status: 'completed',
  });

  return NextResponse.json({
    document,
    srsContent: result.content,
  });
});
