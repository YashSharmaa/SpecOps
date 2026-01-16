'use client';

import { useState, useEffect } from 'react';
import { Clock, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { LoadingSpinner } from '@/components/ui/loading';
import { formatDateTime } from '@/lib/utils';

interface VersionHistoryPanelProps {
  documentId: string;
  onRestore?: (versionId: string) => void;
  onCreateSnapshot?: () => void;
}

interface Version {
  id: string;
  version_number: number;
  label?: string;
  created_at: string;
  created_by: string;
  changes_summary?: string;
  users?: {
    id: string;
    full_name: string;
    avatar_url: string;
  };
}

export function VersionHistoryPanel({ documentId, onRestore, onCreateSnapshot }: VersionHistoryPanelProps) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const handleCreateSnapshot = async () => {
    if (onCreateSnapshot) {
      onCreateSnapshot();
    } else {
      // Fallback: create snapshot directly
      setCreating(true);
      try {
        const response = await fetch(`/api/documents/${documentId}/versions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            label: `Manual snapshot`,
            changesSummary: 'Manual version save',
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to create snapshot');
        }

        // Refresh versions list
        const data = await response.json();
        setVersions((prev) => [data, ...prev]);
        alert('Snapshot created successfully!');
      } catch (error) {
        console.error('Error creating snapshot:', error);
        alert('Failed to create snapshot');
      } finally {
        setCreating(false);
      }
    }
  };

  useEffect(() => {
    async function fetchVersions() {
      try {
        setLoading(true);
        const response = await fetch(`/api/documents/${documentId}/versions`);

        if (!response.ok) {
          throw new Error('Failed to fetch versions');
        }

        const data = await response.json();
        setVersions(data.versions || []);
      } catch (err) {
        console.error('Error fetching versions:', err);
        setError(err instanceof Error ? err.message : 'Failed to load versions');
      } finally {
        setLoading(false);
      }
    }

    fetchVersions();
  }, [documentId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-center text-sm text-red-600">
        {error}
      </div>
    );
  }

  if (versions.length === 0) {
    return (
      <div className="p-8 text-center">
        <Clock className="h-12 w-12 text-gray-300 mx-auto mb-3" />
        <p className="text-sm text-gray-600">No version history yet</p>
        <p className="text-xs text-gray-400 mt-1">
          Versions will appear here as you save snapshots
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-sm">Version History</h3>
        <Button size="sm" variant="outline" onClick={handleCreateSnapshot} loading={creating}>
          Create Snapshot
        </Button>
      </div>

      <div className="space-y-2">
        {versions.map((version, index) => (
          <Card key={version.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1">
                  <Avatar
                    src={version.users?.avatar_url}
                    alt={version.users?.full_name}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">
                        Version {version.version_number}
                      </span>
                      {index === 0 && (
                        <Badge variant="success" className="text-xs">
                          Current
                        </Badge>
                      )}
                      {version.label && (
                        <Badge variant="outline" className="text-xs">
                          <Tag className="h-3 w-3 mr-1" />
                          {version.label}
                        </Badge>
                      )}
                    </div>
                    {version.changes_summary && (
                      <p className="text-xs text-gray-600 mb-2">
                        {version.changes_summary}
                      </p>
                    )}
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <span>{version.users?.full_name || 'Unknown'}</span>
                      <span>•</span>
                      <span>{formatDateTime(version.created_at)}</span>
                    </div>
                  </div>
                </div>
                {index > 0 && onRestore && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onRestore(version.id)}
                  >
                    Restore
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
