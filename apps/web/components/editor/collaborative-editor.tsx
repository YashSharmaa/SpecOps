'use client';

import { useEffect, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import Placeholder from '@tiptap/extension-placeholder';
import Typography from '@tiptap/extension-typography';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { useCollaboration, usePresence, useConnectionStatus } from '@specorchestrator/collaboration';
import { ConnectionIndicator } from '@specorchestrator/collaboration';
import { ActiveUsers } from '@specorchestrator/collaboration';
import { EditorToolbar } from './toolbar/editor-toolbar';
import { LoadingPage } from '@/components/ui/loading';
import { MermaidExtension } from './extensions/mermaid';
import { MentionExtension, createMentionSuggestion } from './extensions/mention';

interface CollaborativeEditorProps {
  documentId: string;
  workspaceId: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
  };
}

export function CollaborativeEditor({
  documentId,
  workspaceId,
  user,
}: CollaborativeEditorProps) {
  const [mounted, setMounted] = useState(false);

  // Set up Y.js collaboration
  const { ydoc, provider, isSynced, error } = useCollaboration({
    documentId,
    onConnect: () => console.log('Editor connected'),
    onSynced: () => console.log('Editor synced'),
    onError: (err) => console.error('Collaboration error:', err),
  });

  // Track presence (CollaborationCursor handles cursor automatically, we just need user list)
  const { users: onlineUsers } = usePresence(provider);

  // Track connection status
  const { status, latency } = useConnectionStatus(provider);

  // Create TipTap editor (only when ydoc is ready)
  const editor = useEditor({
    immediatelyRender: false, // Fix SSR hydration issue
    extensions: [
      StarterKit.configure({
        history: false, // Y.js handles undo/redo
      }),
      Placeholder.configure({
        placeholder: 'Start writing your specification...',
      }),
      Typography,
      Link.configure({
        openOnClick: false,
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableCell,
      TableHeader,
      ...(ydoc
        ? [
            Collaboration.configure({
              document: ydoc,
            }),
          ]
        : []),
      ...(provider
        ? [
            CollaborationCursor.configure({
              provider: provider,
              user: {
                name: user.name,
                color: getUserColor(user.id),
              },
            }),
          ]
        : []),
      MermaidExtension,
      MentionExtension.configure({
        suggestion: createMentionSuggestion(async (query: string) => {
          try {
            const response = await fetch(
              `/api/workspaces/${workspaceId}/members/search?q=${encodeURIComponent(query)}`
            );

            if (!response.ok) {
              console.error('Failed to search members');
              return [];
            }

            const data = await response.json();
            return data.members || [];
          } catch (error) {
            console.error('Error searching members:', error);
            return [];
          }
        }),
      }),
    ],
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-xl mx-auto focus:outline-none',
      },
    },
    // CollaborationCursor extension handles cursor tracking automatically
    // No manual onUpdate cursor tracking needed
  }, [ydoc, provider]);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <LoadingPage />;
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-5xl mb-4">⚠️</div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Connection Error</h3>
          <p className="text-sm text-gray-600">{error.message}</p>
        </div>
      </div>
    );
  }

  if (!ydoc || !provider || !editor) {
    return <LoadingPage />;
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-white sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <ConnectionIndicator status={status} isSynced={isSynced} latency={latency} />
        </div>
        <ActiveUsers users={onlineUsers} maxDisplay={5} />
      </div>

      {/* Toolbar */}
      <EditorToolbar editor={editor} />

      {/* Editor Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto py-8 px-4">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}

// Generate consistent color for user
function getUserColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }

  const colors = [
    '#FF6B6B',
    '#4ECDC4',
    '#45B7D1',
    '#FFA07A',
    '#98D8C8',
    '#F7DC6F',
    '#BB8FCE',
    '#85C1E2',
  ];

  return colors[Math.abs(hash) % colors.length];
}
