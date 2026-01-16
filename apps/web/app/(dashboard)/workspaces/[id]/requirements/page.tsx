import { currentUser } from '@clerk/nextjs';
import { redirect, notFound } from 'next/navigation';
import { createServiceClient } from '@specorchestrator/database';
import { RequirementsChat } from '@/components/ai/requirements-chat';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

export default async function RequirementsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: workspaceId } = await params;
  const user = await currentUser();

  if (!user) {
    redirect('/sign-in');
  }

  const supabase = createServiceClient();

  // Check workspace access
  const { data: member } = await supabase
    .from('workspace_members')
    .select('*, workspaces(*)')
    .eq('workspace_id', workspaceId)
    .eq('user_id', user.id)
    .single();

  if (!member) {
    notFound();
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">
          AI Requirements Assistant
        </h1>
        <p className="text-muted-foreground mt-2">
          Chat with our AI to gather and refine your project requirements
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Requirements Interview</CardTitle>
              <CardDescription>
                Answer questions to build your Software Requirements Specification
              </CardDescription>
            </CardHeader>
            <CardContent>
              <RequirementsChat
                workspaceId={workspaceId}
              />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">How It Works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <span className="text-lg">💬</span>
                <div>
                  <p className="font-medium">Answer Questions</p>
                  <p className="text-gray-600">
                    Our AI will ask targeted questions about your project
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-lg">🤖</span>
                <div>
                  <p className="font-medium">AI Analysis</p>
                  <p className="text-gray-600">
                    The AI analyzes your responses and identifies gaps
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-lg">📝</span>
                <div>
                  <p className="font-medium">Generate SRS</p>
                  <p className="text-gray-600">
                    A complete requirements document is created
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-lg">⚡</span>
                <div>
                  <p className="font-medium">Multi-Agent Magic</p>
                  <p className="text-gray-600">
                    Generate architecture, engineering, and other specs automatically
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tips</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm text-gray-600">
              <p>• Be specific in your answers</p>
              <p>• Mention technical constraints upfront</p>
              <p>• Think about edge cases and error scenarios</p>
              <p>• Reference existing systems if applicable</p>
              <p>• You can always refine later</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
