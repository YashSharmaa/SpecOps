import { NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createApiHandler, getCurrentUser } from '@/lib/api-helpers';

// POST /api/notifications/mark-all-read - Mark all notifications as read
export const POST = createApiHandler(async () => {
  const userId = await getCurrentUser();

  const supabase = createServiceClient();

  const { error } = await supabase
    .from('notifications')
    .update({
      read: true,
      read_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('read', false);

  if (error) {
    throw new Error('Failed to mark notifications as read');
  }

  return NextResponse.json({ success: true });
});
