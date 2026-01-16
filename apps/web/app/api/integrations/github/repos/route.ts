import { NextRequest, NextResponse } from 'next/server';
import { getUserRepositories } from '@specorchestrator/integrations-github';
import { createApiHandler, getCurrentUser } from '@/lib/api-helpers';

// GET /api/integrations/github/repos - Get user's GitHub repositories
export const GET = createApiHandler(async (req: NextRequest) => {
  await getCurrentUser();

  const url = new URL(req.url);
  const accessToken = url.searchParams.get('accessToken');

  if (!accessToken) {
    throw new Error('accessToken query parameter is required');
  }

  // Decrypt if needed (assuming it's passed as plain text for this endpoint)
  const repos = await getUserRepositories(accessToken);

  return NextResponse.json({ repositories: repos });
});
