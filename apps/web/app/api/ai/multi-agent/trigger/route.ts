import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { MultiAgentWorkflow } from '@specorchestrator/ai-agents';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
} from '@/lib/api-helpers';
import { nanoid } from 'nanoid';
import type { Document } from '@/types/supabase-responses';

interface TriggerMultiAgentRequest {
  masterSpecDocumentId: string;
  organizationPreferences?: Record<string, unknown>;
}

interface DocumentWithWorkspaceAndMembers extends Document {
  workspaces: {
    organization_id: string;
    workspace_members: { user_id: string }[];
  };
}

// POST /api/ai/multi-agent/trigger - Trigger multi-agent spec generation
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const { masterSpecDocumentId, organizationPreferences } = body as TriggerMultiAgentRequest;

  if (!masterSpecDocumentId) {
    throw new Error('masterSpecDocumentId is required');
  }

  const supabase = createServiceClient();

  // Get master spec document
  const { data: masterDoc } = await supabase
    .from('documents')
    .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
    .eq('id', masterSpecDocumentId)
    .eq('workspaces.workspace_members.user_id', userId)
    .eq('type', 'master_spec')
    .single();

  const typedMasterDoc = masterDoc as unknown as DocumentWithWorkspaceAndMembers;

  if (!typedMasterDoc) {
    throw new Error('Master spec document not found or access denied');
  }

  // Get document content from metadata
  // Multi-agent generation requires content in metadata.initialContent
  // This is automatically set when using AI Requirements Assistant
  const masterSpecContent = (typedMasterDoc.metadata?.initialContent as string) || '';

  if (!masterSpecContent || masterSpecContent.trim().length === 0) {
    throw new Error('Master spec must be created using the AI Requirements Assistant. Go to your workspace and click the "Requirements" tab to start an AI interview that will generate your master specification.');
  }

  // Create a generation job ID
  const jobId = nanoid();

  // Create initial generation record
  const { error: genError } = await supabase.from('ai_generations').insert({
    workspace_id: typedMasterDoc.workspace_id,
    agent_type: 'multi_agent_orchestrator',
    input_context: {
      masterSpecDocumentId,
      organizationPreferences,
      jobId,
    },
    status: 'in_progress',
  });

  if (genError) {
    console.error('Failed to create generation record:', genError);
  }

  // Run multi-agent workflow in background
  // In production, this would be a background job/queue
  setTimeout(async () => {
    try {
      const workflow = new MultiAgentWorkflow(
        typedMasterDoc.workspaces.organization_id,
        supabase
      );

      const result = await workflow.run(masterSpecContent, organizationPreferences ? {
        masterSpec: masterSpecContent,
        organizationPreferences,
      } : undefined);

      // Create documents for each generated spec
      for (const doc of result.documents) {
        const { data: createdDoc } = await supabase
          .from('documents')
          .insert({
            workspace_id: typedMasterDoc.workspace_id,
            type: doc.type,
            title: doc.title,
            created_by: userId,
            last_edited_by: userId,
            metadata: { initialContent: doc.content, generatedBy: 'ai' },
          })
          .select()
          .single();

        if (createdDoc) {
          // Initialize Y.js state
          await supabase.from('document_ydoc_state').insert({
            document_id: createdDoc.id,
            ydoc_state: Buffer.from([]),
          });
        }
      }

      // Update generation status
      await supabase
        .from('ai_generations')
        .update({
          status: 'completed',
          output_metadata: {
            documentCount: result.documents.length,
            traceabilityLinkCount: result.traceabilityLinks.length,
          },
        })
        .eq('input_context->jobId', jobId);

      console.log(`Multi-agent generation completed for job ${jobId}`);
    } catch (error) {
      console.error('Multi-agent workflow error:', error);

      // Update generation status to failed
      await supabase
        .from('ai_generations')
        .update({
          status: 'failed',
          error_message: error instanceof Error ? error.message : 'Unknown error',
        })
        .eq('input_context->jobId', jobId);
    }
  }, 100);

  return NextResponse.json({
    jobId,
    status: 'in_progress',
    message: 'Multi-agent generation started. This may take 2-5 minutes.',
  }, { status: 202 });
});
