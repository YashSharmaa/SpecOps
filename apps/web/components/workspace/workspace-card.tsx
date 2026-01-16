import Link from 'next/link';
import { Users, FileText, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { formatDate } from '@/lib/utils';

interface WorkspaceCardProps {
  workspace: {
    id: string;
    name: string;
    description?: string | null;
    status: string;
    created_at: string;
    memberCount?: number;
    documentCount?: number;
    organizations?: {
      name: string;
    };
  };
  onEdit?: () => void;
  onDelete?: () => void;
  onArchive?: () => void;
}

export function WorkspaceCard({ workspace, onEdit, onDelete, onArchive }: WorkspaceCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <Link
              href={`/workspaces/${workspace.id}`}
              className="text-lg font-semibold hover:text-primary transition-colors"
            >
              {workspace.name}
            </Link>
            <p className="text-sm text-gray-500 mt-1">
              {workspace.organizations?.name}
            </p>
          </div>
          {(onEdit || onDelete || onArchive) && (
            <DropdownMenu>
              <DropdownMenuItem onClick={onEdit}>
                ✏️ Edit Workspace
              </DropdownMenuItem>
              {onArchive && (
                <DropdownMenuItem onClick={onArchive}>
                  📦 Archive
                </DropdownMenuItem>
              )}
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
        {workspace.description && (
          <p className="text-sm text-gray-600 mb-4 line-clamp-2">
            {workspace.description}
          </p>
        )}

        <div className="flex items-center gap-4 text-sm text-gray-500">
          {workspace.memberCount !== undefined && (
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{workspace.memberCount} {workspace.memberCount === 1 ? 'member' : 'members'}</span>
            </div>
          )}
          {workspace.documentCount !== undefined && (
            <div className="flex items-center gap-1">
              <FileText className="h-4 w-4" />
              <span>{workspace.documentCount} {workspace.documentCount === 1 ? 'doc' : 'docs'}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between mt-4 pt-4 border-t">
          <div className="flex items-center gap-1 text-xs text-gray-400">
            <Clock className="h-3 w-3" />
            <span>Created {formatDate(workspace.created_at)}</span>
          </div>
          {workspace.status === 'archived' && (
            <Badge variant="secondary">Archived</Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
