import { NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createApiHandler, getCurrentUser, getPaginationParams } from '@/lib/api-helpers';

// GET /api/notifications - Get user's notifications
export const GET = createApiHandler(async (req) => {
  const userId = await getCurrentUser();
  const { limit, offset } = getPaginationParams(req);

  const supabase = createServiceClient();

  const { data: notifications, error, count } = await supabase
    .from('notifications')
    .select('*', { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    throw new Error('Failed to fetch notifications');
  }

  return NextResponse.json({
    notifications: notifications || [],
    pagination: {
      total: count || 0,
      limit,
      offset,
      hasMore: (count || 0) > offset + limit,
    },
  });
});
