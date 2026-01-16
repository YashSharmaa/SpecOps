'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Share2, Clock, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CollaborativeEditor } from './collaborative-editor';
import { VersionHistoryPanel } from './version-history-panel';
import { ExportMenu } from '@/components/document/export-menu';
import { CommentPanel } from '@/components/comments/comment-panel';
import { DOCUMENT_TYPE_LABELS } from '@specorchestrator/shared';
import type { Document, Role } from '@/types/supabase-responses';

interface DocumentEditorProps {
  document: Document;
  workspaceId: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
  };
  userRole: Role;
}

export function DocumentEditor({ document, workspaceId, user }: Omit<DocumentEditorProps, 'userRole'>) {
  const router = useRouter();
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);

  const handleShare = async () => {
    setSharing(true);
    try {
      const response = await fetch(`/api/documents/${document.id}/share`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          expiresInDays: 30,
          allowComments: false,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create share link');
      }

      const { shareUrl } = await response.json();
      await navigator.clipboard.writeText(shareUrl);
      alert('Share link copied to clipboard! Link expires in 30 days.');
    } catch (error) {
      console.error('Error creating share link:', error);
      alert(`Failed to create share link: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSharing(false);
    }
  };

  const handleSaveVersion = async () => {
    setSaving(true);
    try {
      const response = await fetch(`/api/documents/${document.id}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: `Version ${document.current_version + 1}`,
          changesSummary: 'Manual save',
        }),
      });

      if (response.ok) {
        alert('Version saved successfully!');
        router.refresh();
      } else {
        throw new Error('Failed to save version');
      }
    } catch (error) {
      console.error('Error saving version:', error);
      alert('Failed to save version');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* Top Bar */}
      <div className="bg-white border-b px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href={`/workspaces/${workspaceId}`}
            className="p-2 hover:bg-gray-100 rounded-md transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-lg font-semibold">{document.title}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className="text-xs">
                {DOCUMENT_TYPE_LABELS[document.type as keyof typeof DOCUMENT_TYPE_LABELS]}
              </Badge>
              <Badge variant="secondary" className="text-xs capitalize">
                {document.status.replace('_', ' ')}
              </Badge>
              <span className="text-xs text-gray-400">
                v{document.current_version}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowComments(!showComments)}
          >
            <MessageSquare className="h-4 w-4 mr-2" />
            Comments
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowVersionHistory(!showVersionHistory)}
          >
            <Clock className="h-4 w-4 mr-2" />
            History
          </Button>
          <Button variant="outline" size="sm" onClick={handleShare} loading={sharing}>
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
          <ExportMenu
            documentId={document.id}
            documentTitle={document.title}
            documentType={document.type}
          />
          <Button size="sm" onClick={handleSaveVersion} loading={saving}>
            <Save className="h-4 w-4 mr-2" />
            Save Version
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Editor */}
        <div className={`flex-1 overflow-hidden ${showVersionHistory || showComments ? 'border-r' : ''}`}>
          <CollaborativeEditor
            documentId={document.id}
            workspaceId={workspaceId}
            user={user}
          />
        </div>

        {/* Sidebars */}
        {showVersionHistory && (
          <div className="w-80 bg-white overflow-y-auto">
            <VersionHistoryPanel
              documentId={document.id}
              onRestore={async (versionId) => {
                if (!confirm('Are you sure you want to restore this version? This will create a new version with the restored content.')) {
                  return;
                }

                try {
                  const response = await fetch(
                    `/api/documents/${document.id}/versions/${versionId}/restore`,
                    { method: 'POST' }
                  );

                  if (!response.ok) {
                    throw new Error('Failed to restore version');
                  }

                  const data = await response.json();
                  alert(`Version restored successfully! Now at v${data.currentVersion}`);
                  router.refresh();

                  // Reload the page to refresh the editor with restored content
                  window.location.reload();
                } catch (error) {
                  console.error('Error restoring version:', error);
                  alert('Failed to restore version');
                }
              }}
            />
          </div>
        )}

        {showComments && (
          <div className="w-80 bg-white overflow-y-auto">
            <CommentPanel
              documentId={document.id}
              currentUserId={user.id}
              onClose={() => setShowComments(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
