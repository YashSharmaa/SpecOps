'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { DropdownMenu, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { InviteMemberModal } from './invite-member-modal';
import { formatDate } from '@/lib/utils';
import type { WorkspaceMember, User, Role } from '@/types/supabase-responses';

interface MemberWithDetails extends WorkspaceMember {
  users?: User;
  roles?: Role;
}

interface MembersListProps {
  members: MemberWithDetails[];
  workspaceId: string;
}

export function MembersList({ members, workspaceId }: MembersListProps) {
  const router = useRouter();
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [roleDialogOpen, setRoleDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<MemberWithDetails | null>(null);
  const [newRoleId, setNewRoleId] = useState('');
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch available roles
  useEffect(() => {
    fetch('/api/roles')
      .then((res) => res.json())
      .then((data) => setRoles(data.roles || []))
      .catch(console.error);
  }, []);

  const handleChangeRole = async () => {
    if (!selectedMember || !newRoleId) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/members/${selectedMember.user_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roleId: newRoleId }),
      });

      if (!response.ok) {
        throw new Error('Failed to change role');
      }

      alert('Member role updated successfully!');
      setRoleDialogOpen(false);
      setSelectedMember(null);
      router.refresh();
    } catch (error) {
      console.error('Error changing role:', error);
      alert(`Failed to change role: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (member: MemberWithDetails) => {
    if (!confirm(`Remove ${member.users?.full_name || member.users?.email} from this workspace?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/workspaces/${workspaceId}/members/${member.user_id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to remove member');
      }

      alert('Member removed successfully!');
      router.refresh();
    } catch (error) {
      console.error('Error removing member:', error);
      alert(`Failed to remove member: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const openChangeRoleDialog = (member: MemberWithDetails) => {
    setSelectedMember(member);
    setNewRoleId(member.role_id);
    setRoleDialogOpen(true);
  };

  if (members.length === 0) {
    return (
      <EmptyState
        icon="👥"
        title="No members yet"
        description="Invite team members to collaborate on this workspace"
        action={{
          label: 'Invite Member',
          onClick: () => setInviteModalOpen(true),
        }}
      />
    );
  }

  return (
    <div>
      <div className="space-y-3">
        {members.map((member) => (
          <Card key={member.id}>
            <CardContent className="py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar
                    src={member.users?.avatar_url}
                    alt={member.users?.full_name || member.users?.email}
                    size="md"
                  />
                  <div>
                    <p className="font-medium">
                      {member.users?.full_name || 'Unknown User'}
                    </p>
                    <p className="text-sm text-gray-500">{member.users?.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="capitalize">
                    {member.roles?.name.replace('_', ' ')}
                  </Badge>
                  <div className="text-xs text-gray-400">
                    Joined {formatDate(member.added_at)}
                  </div>
                  <DropdownMenu>
                    <DropdownMenuItem onClick={() => router.push(`/users/${member.user_id}`)}>
                      👤 View Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => openChangeRoleDialog(member)}>
                      🔄 Change Role
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleRemoveMember(member)} destructive>
                      ❌ Remove from Workspace
                    </DropdownMenuItem>
                  </DropdownMenu>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <InviteMemberModal
        open={inviteModalOpen}
        onOpenChange={setInviteModalOpen}
        workspaceId={workspaceId}
      />

      {/* Change Role Dialog */}
      <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Member Role</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600 mb-4">
              Change role for <strong>{selectedMember?.users?.full_name || selectedMember?.users?.email}</strong>
            </p>
            <Select
              label="New Role"
              value={newRoleId}
              onChange={(e) => setNewRoleId(e.target.value)}
              options={roles.map((role) => ({
                value: role.id,
                label: role.name.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
              }))}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleDialogOpen(false)} disabled={loading}>
              Cancel
            </Button>
            <Button onClick={handleChangeRole} loading={loading}>
              Update Role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
