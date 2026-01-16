import { NextResponse } from 'next/server';
import { createServiceClient } from '@specorchestrator/database';
import { createApiHandler, getCurrentUser } from '@/lib/api-helpers';

// GET /api/roles - List available roles
export const GET = createApiHandler(async () => {
  await getCurrentUser(); // Ensure authenticated

  const supabase = createServiceClient();

  const { data: roles, error } = await supabase
    .from('roles')
    .select('id, name, description, is_system')
    .eq('is_system', true)
    .order('name');

  if (error) {
    throw new Error('Failed to fetch roles');
  }

  return NextResponse.json({ roles: roles || [] });
});
