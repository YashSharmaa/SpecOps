'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { GitMerge, Check, X, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDateTime } from '@/lib/utils';

interface PendingChange {
  id: string;
  source_document_id: string;
  target_document_id: string;
  change_type: string;
  section_id: string;
  proposed_content: string;
  diff: string;
  reason: string;
  auto_generated: boolean;
  status: string;
  created_at: string;
  source_document?: {
    title: string;
    type: string;
  };
  target_document?: {
    title: string;
    type: string;
  };
}

interface PendingChangesPanelProps {
  workspaceId: string;
}

export function PendingChangesPanel({ workspaceId }: PendingChangesPanelProps) {
  const router = useRouter();
  const [changes, setChanges] = useState<PendingChange[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  useEffect(() => {
    fetchPendingChanges();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  const fetchPendingChanges = async () => {
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/pending-changes`);
      if (response.ok) {
        const data = await response.json();
        setChanges(data.changes || []);
      }
    } catch (error) {
      console.error('Error fetching pending changes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (changeId: string, status: 'accepted' | 'rejected' | 'saved_for_later') => {
    setProcessing(changeId);

    try {
      const response = await fetch(`/api/pending-changes/${changeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error('Failed to review change');
      }

      // Remove from list
      setChanges((prev) => prev.filter((c) => c.id !== changeId));

      if (status === 'accepted') {
        alert('Change accepted and applied to the document!');
        router.refresh();
      } else if (status === 'rejected') {
        alert('Change rejected.');
      } else {
        alert('Change saved for later review.');
      }
    } catch (error) {
      console.error('Error reviewing change:', error);
      alert(`Failed to review change: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setProcessing(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (changes.length === 0) {
    return (
      <EmptyState
        icon="✅"
        title="No pending changes"
        description="AI-suggested changes will appear here when the Overseer detects cross-document impacts"
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold flex items-center gap-2">
            <GitMerge className="h-4 w-4" />
            Pending Changes
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            AI-suggested updates to maintain cross-document consistency
          </p>
        </div>
        <Badge variant="default">{changes.length} pending</Badge>
      </div>

      <div className="space-y-4">
        {changes.map((change) => (
          <Card key={change.id} className="border-l-4 border-l-yellow-400">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-base flex items-center gap-2">
                    <span className="capitalize">{change.change_type}</span>
                    {change.auto_generated && (
                      <Badge variant="secondary" className="text-xs">
                        AI-Generated
                      </Badge>
                    )}
                  </CardTitle>
                  <p className="text-sm text-gray-600 mt-1">
                    In <strong>{change.target_document?.title}</strong> ({change.target_document?.type})
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Triggered by change in {change.source_document?.title}
                  </p>
                </div>
                <div className="text-xs text-gray-400 flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDateTime(change.created_at)}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 block mb-1">Reason:</label>
                  <p className="text-sm text-gray-700">{change.reason}</p>
                </div>

                {change.section_id && (
                  <div>
                    <label className="text-xs font-medium text-gray-500 block mb-1">
                      Affected Section:
                    </label>
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded">{change.section_id}</code>
                  </div>
                )}

                {change.diff && (
                  <div>
                    <label className="text-xs font-medium text-gray-500 block mb-1">Changes:</label>
                    <pre className="text-xs bg-gray-50 p-3 rounded border overflow-x-auto max-h-32 overflow-y-auto">
                      {change.diff}
                    </pre>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <Button
                    size="sm"
                    onClick={() => handleReview(change.id, 'accepted')}
                    loading={processing === change.id}
                    disabled={processing !== null}
                  >
                    <Check className="h-3 w-3 mr-1" />
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleReview(change.id, 'rejected')}
                    disabled={processing !== null}
                  >
                    <X className="h-3 w-3 mr-1" />
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleReview(change.id, 'saved_for_later')}
                    disabled={processing !== null}
                  >
                    <Clock className="h-3 w-3 mr-1" />
                    Save for Later
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
