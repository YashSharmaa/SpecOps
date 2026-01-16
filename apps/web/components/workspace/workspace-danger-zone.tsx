'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface WorkspaceDangerZoneProps {
  workspaceId: string;
  workspaceName: string;
}

export function WorkspaceDangerZone({ workspaceId, workspaceName }: WorkspaceDangerZoneProps) {
  const router = useRouter();
  const [archiving, setArchiving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleArchive = async () => {
    if (!confirm(`Are you sure you want to archive "${workspaceName}"? It will be hidden but data will be preserved.`)) {
      return;
    }

    setArchiving(true);

    try {
      const response = await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'archived' }),
      });

      if (!response.ok) {
        throw new Error('Failed to archive workspace');
      }

      alert('Workspace archived successfully');
      router.push('/workspaces');
      router.refresh();
    } catch (error) {
      console.error('Error archiving workspace:', error);
      alert('Failed to archive workspace');
    } finally {
      setArchiving(false);
    }
  };

  const handleDelete = async () => {
    const confirmation = prompt(
      `This will permanently delete "${workspaceName}" and ALL its data. This cannot be undone.\n\nType "${workspaceName}" to confirm deletion:`
    );

    if (confirmation !== workspaceName) {
      if (confirmation !== null) {
        alert('Workspace name did not match. Deletion canceled.');
      }
      return;
    }

    setDeleting(true);

    try {
      const response = await fetch(`/api/workspaces/${workspaceId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete workspace');
      }

      alert('Workspace deleted successfully');
      router.push('/workspaces');
      router.refresh();
    } catch (error) {
      console.error('Error deleting workspace:', error);
      alert('Failed to delete workspace');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card className="border-red-200">
      <CardHeader>
        <CardTitle className="text-red-600">Danger Zone</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <h4 className="font-medium text-sm mb-2">Archive Workspace</h4>
            <p className="text-sm text-gray-600 mb-3">
              Archiving will hide this workspace from the list but preserve all data.
            </p>
            <Button
              variant="outline"
              onClick={handleArchive}
              loading={archiving}
              disabled={deleting}
            >
              Archive Workspace
            </Button>
          </div>
          <div className="pt-4 border-t">
            <h4 className="font-medium text-sm mb-2 text-red-600">
              Delete Workspace
            </h4>
            <p className="text-sm text-gray-600 mb-3">
              This action cannot be undone. All documents and data will be permanently
              deleted.
            </p>
            <Button
              variant="outline"
              className="bg-red-600 text-white hover:bg-red-700 border-red-600"
              onClick={handleDelete}
              loading={deleting}
              disabled={archiving}
            >
              Delete Workspace
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
