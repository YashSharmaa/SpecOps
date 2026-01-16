'use client';

import { useState, useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import type { JiraConnection } from '@/types/supabase-responses';

interface JiraIntegrationPanelProps {
  workspaceId: string;
}

export function JiraIntegrationPanel({ workspaceId }: JiraIntegrationPanelProps) {
  const [connected, setConnected] = useState(false);
  const [connection, setConnection] = useState<JiraConnection | null>(null);
  const [loading, setLoading] = useState(false);

  // Connection form
  const [jiraUrl, setJiraUrl] = useState('');
  const [projectKey, setProjectKey] = useState('');
  const [email, setEmail] = useState('');
  const [apiToken, setApiToken] = useState('');

  useEffect(() => {
    checkConnection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  const checkConnection = async () => {
    try {
      const response = await fetch(
        `/api/integrations/jira/connect?workspaceId=${workspaceId}`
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
      const response = await fetch('/api/integrations/jira/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId,
          jiraUrl,
          projectKey,
          email,
          apiToken,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to connect');
      }

      const data = await response.json();
      setConnection(data);
      setConnected(true);
      setApiToken(''); // Clear token from memory

      alert('Jira project connected successfully!');
    } catch (error) {
      console.error('Connection error:', error);
      alert('Failed to connect to Jira. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  if (connected && connection) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M11.5 2L2 11.5l9.5 9.5L21 11.5z" />
            </svg>
            Jira Integration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-blue-600" />
              <div className="flex-1">
                <p className="font-medium text-sm">Connected to Jira</p>
                <p className="text-xs text-gray-600">{connection.jira_url}</p>
              </div>
              <Badge variant="info">Active</Badge>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Project:</span>{' '}
                <span className="font-medium">{connection.project_key}</span>
              </div>
              <div>
                <span className="text-gray-600">Email:</span>{' '}
                <span className="font-medium">{connection.email}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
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

            <p className="text-xs text-gray-500 mt-4">
              To export tasks to Jira, go to your Engineering Plan document and use the
              Export menu.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M11.5 2L2 11.5l9.5 9.5L21 11.5z" />
          </svg>
          Connect Jira Project
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-sm text-gray-600 mb-4">
            Export your engineering tasks to Jira automatically.
          </p>

          <Input
            label="Jira URL"
            placeholder="https://yourcompany.atlassian.net"
            value={jiraUrl}
            onChange={(e) => setJiraUrl(e.target.value)}
          />

          <Input
            label="Project Key"
            placeholder="PROJ"
            value={projectKey}
            onChange={(e) => setProjectKey(e.target.value)}
          />

          <Input
            label="Email"
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />

          <Input
            label="API Token"
            type="password"
            placeholder="Your Jira API token"
            value={apiToken}
            onChange={(e) => setApiToken(e.target.value)}
          />

          <p className="text-xs text-gray-500">
            Generate a token at{' '}
            <a
              href="https://id.atlassian.com/manage-profile/security/api-tokens"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 hover:underline"
            >
              Atlassian Account Settings
            </a>
          </p>

          <Button onClick={handleConnect} loading={loading} className="w-full">
            Connect Project
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
