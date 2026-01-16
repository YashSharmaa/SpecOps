import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createDynamicApiHandler, getCurrentUser, parseBody } from '@/lib/api-helpers';
import { ForbiddenError, NotFoundError } from '@specorchestrator/shared';

// PATCH /api/notifications/[id] - Mark notification as read/unread
export const PATCH = createDynamicApiHandler(
  async (req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: notificationId } = await context.params;
    const body = await parseBody(req) as { read: boolean };

    const supabase = createServiceClient();

    // Verify notification belongs to user
    const { data: notification } = await supabase
      .from('notifications')
      .select('user_id')
      .eq('id', notificationId)
      .single();

    if (!notification) {
      throw new NotFoundError('Notification');
    }

    if (notification.user_id !== userId) {
      throw new ForbiddenError('You can only update your own notifications');
    }

    // Update notification
    const { data: updated, error } = await supabase
      .from('notifications')
      .update({
        read: body.read,
        read_at: body.read ? new Date().toISOString() : null,
      })
      .eq('id', notificationId)
      .select()
      .single();

    if (error) {
      throw new Error('Failed to update notification');
    }

    return NextResponse.json(updated);
  }
);

// DELETE /api/notifications/[id] - Delete notification
export const DELETE = createDynamicApiHandler(
  async (_req: NextRequest, context: { params: Promise<{ id: string }> }) => {
    const userId = await getCurrentUser();
    const { id: notificationId } = await context.params;

    const supabase = createServiceClient();

    // Verify notification belongs to user
    const { data: notification } = await supabase
      .from('notifications')
      .select('user_id')
      .eq('id', notificationId)
      .single();

    if (!notification) {
      throw new NotFoundError('Notification');
    }

    if (notification.user_id !== userId) {
      throw new ForbiddenError('You can only delete your own notifications');
    }

    // Delete notification
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', notificationId);

    if (error) {
      throw new Error('Failed to delete notification');
    }

    return NextResponse.json({ success: true });
  }
);
