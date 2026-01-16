import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { generatePDF } from '@/lib/export/pdf-generator';
import {
  createApiHandler,
  getCurrentUser,
  parseBody,
} from '@/lib/api-helpers';
import type { ExportPDFRequest } from '@/types/api-requests';

// POST /api/export/pdf - Export document as PDF
export const POST = createApiHandler(async (req: NextRequest) => {
  const userId = await getCurrentUser();
  const body = await parseBody(req);
  const { documentId } = body as ExportPDFRequest;

  if (!documentId) {
    throw new Error('documentId is required');
  }

  const supabase = createServiceClient();

  // Get document with access check
  const { data: document } = await supabase
    .from('documents')
    .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
    .eq('id', documentId)
    .eq('workspaces.workspace_members.user_id', userId)
    .single();

  if (!document) {
    throw new Error('Document not found or access denied');
  }

  // Get document content
  const content = document.metadata?.initialContent || '# ' + document.title;

  // Get author info
  const { data: author } = await supabase
    .from('users')
    .select('full_name')
    .eq('id', document.created_by)
    .single();

  // Generate PDF
  const pdfBuffer = await generatePDF({
    title: document.title,
    content,
    metadata: {
      author: author?.full_name || 'Unknown',
      subject: `${document.type} - ${document.workspaces.name}`,
      keywords: `specification, ${document.type}`,
    },
  });

  // Create export record
  await supabase.from('exports').insert({
    workspace_id: document.workspace_id,
    document_ids: [documentId],
    export_type: 'pdf',
    status: 'completed',
    created_by: userId,
    completed_at: new Date().toISOString(),
  });

  // Return PDF as download
  // Convert Buffer to Uint8Array for NextResponse
  const pdfArrayBuffer = new Uint8Array(pdfBuffer).buffer;

  return new NextResponse(pdfArrayBuffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${document.title}.pdf"`,
    },
  });
});
