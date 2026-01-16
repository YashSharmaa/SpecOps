'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileText, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { formatDateTime } from '@/lib/utils';
import { DOCUMENT_TYPE_LABELS } from '@specorchestrator/shared';

interface DocumentCardProps {
  document: {
    id: string;
    title: string;
    type: string;
    status: string;
    updated_at: string;
    created_by_user?: {
      full_name: string;
      avatar_url: string;
    };
  };
  workspaceId: string;
  onEdit?: () => void;
  onDelete?: () => void;
}

const statusColors: Record<string, 'default' | 'warning' | 'success' | 'secondary'> = {
  draft: 'secondary',
  in_review: 'warning',
  approved: 'success',
  archived: 'default',
};

export function DocumentCard({ document, workspaceId, onEdit, onDelete }: DocumentCardProps) {
  const router = useRouter();
  const [duplicating, setDuplicating] = useState(false);

  const handleDuplicate = async () => {
    setDuplicating(true);

    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/documents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId,
          type: document.type,
          title: `${document.title} (Copy)`,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to duplicate document');
      }

      const newDoc = await response.json();
      alert('Document duplicated successfully!');
      router.push(`/workspaces/${workspaceId}/documents/${newDoc.id}`);
      router.refresh();
    } catch (error) {
      console.error('Error duplicating document:', error);
      alert(`Failed to duplicate document: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setDuplicating(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      const response = await fetch('/api/export/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: document.id }),
      });

      if (!response.ok) {
        throw new Error('Failed to export PDF');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = `${document.title}.pdf`;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting PDF:', error);
      alert(`Failed to export PDF: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3 flex-1">
            <div className="mt-1">
              <FileText className="h-5 w-5 text-gray-400" />
            </div>
            <div className="flex-1 min-w-0">
              <Link
                href={`/workspaces/${workspaceId}/documents/${document.id}`}
                className="text-lg font-semibold hover:text-primary transition-colors line-clamp-2"
              >
                {document.title}
              </Link>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="text-xs">
                  {DOCUMENT_TYPE_LABELS[document.type as keyof typeof DOCUMENT_TYPE_LABELS] || document.type}
                </Badge>
                <Badge variant={statusColors[document.status]} className="text-xs capitalize">
                  {document.status.replace('_', ' ')}
                </Badge>
              </div>
            </div>
          </div>
          {(onEdit || onDelete) && (
            <DropdownMenu>
              <DropdownMenuItem onClick={onEdit}>
                ✏️ Edit
              </DropdownMenuItem>
              <DropdownMenuItem onClick={duplicating ? undefined : handleDuplicate}>
                📋 {duplicating ? 'Duplicating...' : 'Duplicate'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportPDF}>
                📤 Export as PDF
              </DropdownMenuItem>
              {onDelete && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={onDelete} destructive>
                    🗑️ Delete
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenu>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between text-sm text-gray-500">
          {document.created_by_user && (
            <div className="flex items-center gap-2">
              <Avatar
                src={document.created_by_user.avatar_url}
                alt={document.created_by_user.full_name}
                size="sm"
              />
              <span className="text-xs">
                {document.created_by_user.full_name}
              </span>
            </div>
          )}
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Clock className="h-3 w-3" />
            <span>{formatDateTime(document.updated_at)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
