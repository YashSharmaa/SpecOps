'use client';

import { useState, useEffect } from 'react';
import { Github, Link as LinkIcon, Upload, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import type { GitHubConnection } from '@/types/supabase-responses';

interface GitHubIntegrationPanelProps {
  workspaceId: string;
}

export function GitHubIntegrationPanel({ workspaceId }: GitHubIntegrationPanelProps) {
  const [connected, setConnected] = useState(false);
  const [connection, setConnection] = useState<GitHubConnection | null>(null);
  const [loading, setLoading] = useState(false);
  const [pushing, setPushing] = useState(false);

  // Connection form
  const [repoUrl, setRepoUrl] = useState('');
  const [branch, setBranch] = useState('main');
  const [accessToken, setAccessToken] = useState('');

  useEffect(() => {
    checkConnection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  const checkConnection = async () => {
    try {
      const response = await fetch(
        `/api/integrations/github/connect?workspaceId=${workspaceId}`
      );
      const data = await response.json();

      if (data.connection) {
        setConnection(data.connection);
        setConnected(true);
      }
    } catch (error) {
      console.error('Error checking connection:', error);
    }
  };

  const handleConnect = async () => {
    setLoading(true);

    try {
      const response = await fetch('/api/integrations/github/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId,
          repoUrl,
          branch,
          accessToken,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to connect');
      }

      const data = await response.json();
      setConnection(data);
      setConnected(true);
      setAccessToken(''); // Clear token from memory

      alert('GitHub repository connected successfully!');
    } catch (error) {
      console.error('Connection error:', error);
      alert('Failed to connect to GitHub');
    } finally {
      setLoading(false);
    }
  };

  const handlePush = async () => {
    setPushing(true);

    try {
      const response = await fetch('/api/integrations/github/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workspaceId }),
      });

      if (!response.ok) {
        throw new Error('Failed to push');
      }

      const data = await response.json();

      alert(
        `Successfully pushed ${data.filesCreated} files to GitHub!\n\nCommit: ${data.commitSha?.slice(0, 7)}`
      );
    } catch (error) {
      console.error('Push error:', error);
      alert('Failed to push to GitHub');
    } finally {
      setPushing(false);
    }
  };

  if (connected && connection) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Github className="h-5 w-5" />
            GitHub Integration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <div className="flex-1">
                <p className="font-medium text-sm">Connected to Repository</p>
                <p className="text-xs text-gray-600">{connection.repo_url}</p>
              </div>
              <Badge variant="success">Active</Badge>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Owner:</span>{' '}
                <span className="font-medium">{connection.repo_owner}</span>
              </div>
              <div>
                <span className="text-gray-600">Repository:</span>{' '}
                <span className="font-medium">{connection.repo_name}</span>
              </div>
              <div>
                <span className="text-gray-600">Branch:</span>{' '}
                <span className="font-medium">{connection.branch}</span>
              </div>
              {connection.last_sync_at && (
                <div>
                  <span className="text-gray-600">Last Sync:</span>{' '}
                  <span className="font-medium">
                    {new Date(connection.last_sync_at).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-2">
              <Button onClick={handlePush} loading={pushing} className="flex-1">
                <Upload className="h-4 w-4 mr-2" />
                Push All Documents
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setConnected(false);
                  setConnection(null);
                }}
              >
                Disconnect
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Github className="h-5 w-5" />
          Connect GitHub Repository
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-sm text-gray-600 mb-4">
            Push your specification documents to a GitHub repository automatically.
          </p>

          <Input
            label="Repository URL"
            placeholder="https://github.com/owner/repo"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
          />

          <Input
            label="Branch"
            placeholder="main"
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
          />

          <Input
            label="Personal Access Token"
            type="password"
            placeholder="ghp_xxxxxxxxxxxx"
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
          />

          <p className="text-xs text-gray-500">
            Generate a token at{' '}
            <a
              href="https://github.com/settings/tokens"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 hover:underline"
            >
              github.com/settings/tokens
            </a>{' '}
            with <code className="bg-gray-100 px-1 rounded">repo</code> scope.
          </p>

          <Button onClick={handleConnect} loading={loading} className="w-full">
            <LinkIcon className="h-4 w-4 mr-2" />
            Connect Repository
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
