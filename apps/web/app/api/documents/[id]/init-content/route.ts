import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser } from '@/lib/api-helpers';
import { NotFoundError } from '@specorchestrator/shared';
import * as Y from 'yjs';

// POST /api/documents/[id]/init-content - Initialize Y.js content from metadata
export const POST = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;

    const supabase = createServiceClient();

    // Get document with access check
    const { data: document } = await supabase
      .from('documents')
      .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
      .eq('id', documentId)
      .eq('workspaces.workspace_members.user_id', userId)
      .single();

    if (!document) {
      throw new NotFoundError('Document');
    }

    // Get initial content from metadata
    const initialContent = document.metadata?.initialContent || document.metadata?.aiReadableContent;

    if (!initialContent || typeof initialContent !== 'string') {
      throw new Error('No initial content found in document metadata');
    }

    // Create Y.js document and populate with content
    const ydoc = new Y.Doc();
    const xmlFragment = ydoc.getXmlFragment('default');

    // Convert markdown/text to TipTap JSON structure
    // For now, we'll create a simple paragraph structure
    const paragraphs = initialContent.split('\n\n').filter(p => p.trim());

    paragraphs.forEach((para) => {
      const paragraph = new Y.XmlElement('paragraph');
      const text = new Y.XmlText();
      text.insert(0, para.trim());
      paragraph.insert(0, [text]);
      xmlFragment.push([paragraph]);
    });

    // Encode Y.js state
    const state = Y.encodeStateAsUpdate(ydoc);
    const stateBuffer = Buffer.from(state);

    // Update document_ydoc_state
    const { error: updateError } = await supabase
      .from('document_ydoc_state')
      .update({
        ydoc_state: stateBuffer,
        updated_at: new Date().toISOString(),
      })
      .eq('document_id', documentId);

    if (updateError) {
      throw new Error('Failed to initialize Y.js content');
    }

    // Clear initialContent from metadata since it's now in Y.js
    const updatedMetadata = { ...document.metadata };
    delete updatedMetadata.initialContent;
    delete updatedMetadata.aiReadableContent;

    await supabase
      .from('documents')
      .update({
        metadata: updatedMetadata,
        last_edited_by: userId,
        last_edited_at: new Date().toISOString(),
      })
      .eq('id', documentId);

    return NextResponse.json({
      success: true,
      message: 'Document content initialized successfully',
      contentLength: initialContent.length,
    });
  }
);
