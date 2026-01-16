'use client';

import { useState, useEffect } from 'react';
import { Mail, X, Clock, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDateTime } from '@/lib/utils';

interface Invitation {
  id: string;
  email: string;
  status: string;
  created_at: string;
  expires_at: string;
  token: string;
  roles?: {
    name: string;
    description: string;
  };
  invited_by_user?: {
    full_name: string;
  };
}

interface InvitationsListProps {
  workspaceId: string;
}

export function InvitationsList({ workspaceId }: InvitationsListProps) {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetchInvitations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  const fetchInvitations = async () => {
    try {
      const response = await fetch(`/api/invitations?workspaceId=${workspaceId}`);
      if (response.ok) {
        const data = await response.json();
        setInvitations(data.invitations || []);
      }
    } catch (error) {
      console.error('Error fetching invitations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async (invitationId: string) => {
    if (!confirm('Revoke this invitation? The invite link will no longer work.')) {
      return;
    }

    setRevoking(invitationId);
    try {
      const response = await fetch(`/api/invitations/${invitationId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to revoke invitation');
      }

      setInvitations((prev) => prev.filter((inv) => inv.id !== invitationId));
      alert('Invitation revoked successfully');
    } catch (error) {
      console.error('Error revoking invitation:', error);
      alert(`Failed to revoke invitation: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setRevoking(null);
    }
  };

  const copyInviteLink = async (invitation: Invitation) => {
    const inviteUrl = `${window.location.origin}/invite/${invitation.token}`;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(invitation.id);
    setTimeout(() => setCopied(null), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    );
  }

  if (invitations.length === 0) {
    return (
      <EmptyState
        icon="📬"
        title="No pending invitations"
        description="All team members have accepted their invitations"
      />
    );
  }

  return (
    <div className="space-y-3">
      {invitations.map((invitation) => {
        const isExpired = new Date(invitation.expires_at) < new Date();
        const isPending = invitation.status === 'pending' && !isExpired;

        return (
          <Card key={invitation.id}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 flex-1">
                  <Mail className="h-5 w-5 text-gray-400 mt-1" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-sm">{invitation.email}</p>
                      <Badge
                        variant={
                          invitation.status === 'accepted'
                            ? 'success'
                            : invitation.status === 'pending'
                            ? 'warning'
                            : 'secondary'
                        }
                        className="text-xs capitalize"
                      >
                        {isExpired ? 'Expired' : invitation.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-600">
                      Role: {invitation.roles?.description || invitation.roles?.name}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                      <span>Invited by {invitation.invited_by_user?.full_name || 'Unknown'}</span>
                      <span>•</span>
                      <span>{formatDateTime(invitation.created_at)}</span>
                      {isPending && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Expires {formatDateTime(invitation.expires_at)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isPending && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyInviteLink(invitation)}
                    >
                      {copied === invitation.id ? (
                        <>
                          <Check className="h-3 w-3 mr-1" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3 mr-1" />
                          Copy Link
                        </>
                      )}
                    </Button>
                  )}
                  {invitation.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRevoke(invitation.id)}
                      loading={revoking === invitation.id}
                      disabled={revoking !== null}
                    >
                      <X className="h-3 w-3 mr-1" />
                      Revoke
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
