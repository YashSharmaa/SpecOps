'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Zap, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading';

interface GeneratedDocument {
  id: string;
  type: string;
  title: string;
  created_at: string;
}

interface MultiAgentGeneratorProps {
  masterSpecDocumentId: string;
  workspaceId: string;
  onComplete?: () => void;
}

const AGENT_TYPES = [
  { key: 'architecture', label: 'Architecture', icon: '🏗️' },
  { key: 'engineering', label: 'Engineering', icon: '⚙️' },
  { key: 'design', label: 'UI/UX Design', icon: '🎨' },
  { key: 'qa', label: 'QA & Testing', icon: '✅' },
  { key: 'devops', label: 'DevOps', icon: '🚀' },
  { key: 'data_science', label: 'Data Science', icon: '📊' },
  { key: 'agents_md', label: 'AGENTS.md', icon: '🤖' },
];

export function MultiAgentGenerator({
  masterSpecDocumentId,
  workspaceId,
  onComplete,
}: MultiAgentGeneratorProps) {
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'generating' | 'completed' | 'error'>('idle');
  const [documents, setDocuments] = useState<GeneratedDocument[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setStatus('generating');
    setError(null);

    try {
      // Trigger generation
      const response = await fetch('/api/ai/multi-agent/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          masterSpecDocumentId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to start generation');
      }

      const data = await response.json();

      // Poll for status
      pollStatus(data.jobId);
    } catch (err) {
      console.error('Generation error:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate specifications');
      setStatus('error');
    }
  };

  const pollStatus = async (jobId: string) => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`/api/ai/multi-agent/status/${jobId}`);

        if (!response.ok) {
          throw new Error('Failed to check status');
        }

        const data = await response.json();

        if (data.status === 'completed') {
          clearInterval(interval);
          setDocuments(data.documents || []);
          setStatus('completed');
          router.refresh();
        } else if (data.status === 'failed') {
          clearInterval(interval);
          setError(data.error || 'Generation failed');
          setStatus('error');
        }
      } catch (err) {
        console.error('Status check error:', err);
      }
    }, 3000); // Poll every 3 seconds

    // Timeout after 10 minutes
    setTimeout(() => {
      clearInterval(interval);
      if (status === 'generating') {
        setError('Generation timed out');
        setStatus('error');
      }
    }, 600000);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-yellow-500" />
          AI Multi-Agent Specification Generation
        </CardTitle>
      </CardHeader>
      <CardContent>
        {status === 'idle' && (
          <div>
            <p className="text-sm text-gray-600 mb-6">
              Our AI agents will analyze your master specification and automatically generate:
            </p>
            <div className="grid grid-cols-2 gap-3 mb-6">
              {AGENT_TYPES.map((agent) => (
                <div
                  key={agent.key}
                  className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg"
                >
                  <span className="text-2xl">{agent.icon}</span>
                  <span className="text-sm font-medium">{agent.label}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mb-4">
              This process typically takes 2-5 minutes. You can leave this page and we'll notify
              you when it's complete.
            </p>
            <Button onClick={handleGenerate} className="w-full" size="lg">
              <Zap className="h-4 w-4 mr-2" />
              Generate All Specifications
            </Button>
          </div>
        )}

        {status === 'generating' && (
          <div className="text-center py-8">
            <LoadingSpinner size="lg" />
            <h3 className="text-lg font-semibold mt-4 mb-2">Generating Specifications</h3>
            <p className="text-sm text-gray-600 mb-6">
              Our AI agents are working on your specifications. This may take a few minutes...
            </p>
            <div className="space-y-2">
              {AGENT_TYPES.map((agent) => (
                <div
                  key={agent.key}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{agent.icon}</span>
                    <span className="text-sm">{agent.label}</span>
                  </div>
                  <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
                </div>
              ))}
            </div>
          </div>
        )}

        {status === 'completed' && (
          <div className="text-center py-8">
            <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Specifications Generated!</h3>
            <p className="text-sm text-gray-600 mb-6">
              {documents.length} specification documents have been created.
            </p>
            <div className="space-y-2 mb-6">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium">{doc.title}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      router.push(`/workspaces/${workspaceId}/documents/${doc.id}`)
                    }
                  >
                    View
                  </Button>
                </div>
              ))}
            </div>
            <Button onClick={onComplete} className="w-full">
              Go to Workspace
            </Button>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center py-8">
            <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Generation Failed</h3>
            <p className="text-sm text-gray-600 mb-6">{error}</p>
            <Button onClick={handleGenerate} variant="outline">
              Try Again
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
