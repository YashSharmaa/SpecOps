import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser, parseBody } from '@/lib/api-helpers';
import { NotFoundError } from '@specorchestrator/shared';
import { generateToken } from '@specorchestrator/shared';

interface ShareDocumentRequest {
  expiresInDays?: number;
  allowComments?: boolean;
}

// POST /api/documents/[id]/share - Generate share link for document
export const POST = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;
    const body = await parseBody(req) as ShareDocumentRequest;

    const supabase = createServiceClient();

    // Verify document access
    const { data: document } = await supabase
      .from('documents')
      .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
      .eq('id', documentId)
      .eq('workspaces.workspace_members.user_id', userId)
      .single();

    if (!document) {
      throw new NotFoundError('Document');
    }

    // Generate unique share token
    const shareToken = generateToken(32);

    // Calculate expiry
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + (body.expiresInDays || 30));

    // Create share link in database
    const { data: shareLink, error } = await supabase
      .from('document_shares')
      .insert({
        document_id: documentId,
        share_token: shareToken,
        created_by: userId,
        expires_at: expiresAt.toISOString(),
        allow_comments: body.allowComments || false,
      })
      .select()
      .single();

    if (error) {
      throw new Error('Failed to create share link');
    }

    const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/shared/${shareToken}`;

    return NextResponse.json({
      shareUrl,
      shareToken,
      expiresAt: shareLink.expires_at,
      allowComments: shareLink.allow_comments,
    }, { status: 201 });
  }
);

// GET /api/documents/[id]/share - Get existing share links for document
export const GET = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;

    const supabase = createServiceClient();

    // Verify document access
    const { data: document } = await supabase
      .from('documents')
      .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
      .eq('id', documentId)
      .eq('workspaces.workspace_members.user_id', userId)
      .single();

    if (!document) {
      throw new NotFoundError('Document');
    }

    // Get active share links
    const { data: shares } = await supabase
      .from('document_shares')
      .select('*')
      .eq('document_id', documentId)
      .gte('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });

    return NextResponse.json({ shares: shares || [] });
  }
);

// DELETE /api/documents/[id]/share - Revoke all share links for document
export const DELETE = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: documentId } = await context.params;

    const supabase = createServiceClient();

    // Verify document access
    const { data: document } = await supabase
      .from('documents')
      .select('*, workspaces!inner(*, workspace_members!inner(user_id))')
      .eq('id', documentId)
      .eq('workspaces.workspace_members.user_id', userId)
      .single();

    if (!document) {
      throw new NotFoundError('Document');
    }

    // Delete all share links
    const { error } = await supabase
      .from('document_shares')
      .delete()
      .eq('document_id', documentId);

    if (error) {
      throw new Error('Failed to revoke share links');
    }

    return NextResponse.json({ success: true });
  }
);
