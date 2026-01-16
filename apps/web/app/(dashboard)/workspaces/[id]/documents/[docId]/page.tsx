import { currentUser } from '@clerk/nextjs';
import { redirect, notFound } from 'next/navigation';
import { createServiceClient } from '@specorchestrator/database';
import { DocumentEditor } from '@/components/editor/document-editor';

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string; docId: string }>;
}) {
  const { id: workspaceId, docId } = await params;
  const user = await currentUser();

  if (!user) {
    redirect('/sign-in');
  }

  const supabase = createServiceClient();

  // Check workspace access
  const { data: member } = await supabase
    .from('workspace_members')
    .select('*, roles(*)')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single();

  if (!member) {
    notFound();
  }

  // Get document
  const { data: document } = await supabase
    .from('documents')
    .select('*, workspaces(*)')
    .eq('id', docId)
    .eq('workspace_id', workspaceId)
    .single();

  if (!document) {
    notFound();
  }

  return (
    <DocumentEditor
      document={document}
      workspaceId={workspaceId}
      user={{
        id: user.id,
        name: `${user.firstName} ${user.lastName}`.trim() || user.emailAddresses[0]?.emailAddress || 'Unknown',
        email: user.emailAddresses[0]?.emailAddress || '',
        avatarUrl: user.imageUrl,
      }}
    />
  );
}
