'use client';

import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/empty-state';
import { WorkspaceCard } from './workspace-card';
import { CreateWorkspaceModal } from './create-workspace-modal';

interface Organization {
  id: string;
  name: string;
  slug: string;
}

interface WorkspaceWithStats {
  id: string;
  organization_id: string;
  name: string;
  description: string | null;
  status: string;
  metadata: Record<string, unknown>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  organizations?: Organization;
  memberCount?: number;
  documentCount?: number;
}

interface WorkspacesListProps {
  workspaces: WorkspaceWithStats[];
  organizations: Organization[];
}

export function WorkspacesList({ workspaces, organizations }: WorkspacesListProps) {
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredWorkspaces = workspaces.filter((workspace) =>
    workspace.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    workspace.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Workspaces</h1>
          <p className="text-muted-foreground mt-2">
            Create and manage your specification workspaces
          </p>
        </div>
        <Button onClick={() => setCreateModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Workspace
        </Button>
      </div>

      {workspaces.length > 0 && (
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="search"
              placeholder="Search workspaces..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      )}

      {filteredWorkspaces.length === 0 && searchQuery && (
        <EmptyState
          icon="🔍"
          title="No workspaces found"
          description={`No workspaces match "${searchQuery}". Try a different search term.`}
        />
      )}

      {filteredWorkspaces.length === 0 && !searchQuery && (
        <EmptyState
          icon="📋"
          title="No workspaces yet"
          description="Create your first workspace to start collaborating on specifications"
          action={{
            label: 'Create Workspace',
            onClick: () => setCreateModalOpen(true),
          }}
        />
      )}

      {filteredWorkspaces.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredWorkspaces.map((workspace) => (
            <WorkspaceCard key={workspace.id} workspace={workspace} />
          ))}
        </div>
      )}

      <CreateWorkspaceModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        organizations={organizations}
      />
    </div>
  );
}
