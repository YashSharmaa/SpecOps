'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Settings, Users, FileText, Plus, Activity, GitMerge } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { DocumentsList } from '@/components/document/documents-list';
import { MembersList } from '@/components/member/members-list';
import { CreateDocumentModal } from '@/components/document/create-document-modal';
import { InviteMemberModal } from '@/components/member/invite-member-modal';
import { MultiAgentGenerator } from '@/components/ai/multi-agent-generator';
import { PendingChangesPanel } from '@/components/changes/pending-changes-panel';

import type { Workspace, Document, Role, WorkspaceMember, User, AuditLog } from '@/types/supabase-responses';

interface MemberWithDetails extends WorkspaceMember {
  users?: User;
  roles?: Role;
}

interface AuditLogWithUser extends AuditLog {
  users?: User;
}

interface WorkspaceDetailProps {
  workspace: Workspace & { organizations?: { name: string } };
  documents: Document[];
  members: MemberWithDetails[];
  recentActivity: AuditLogWithUser[];
  currentUserRole: Role;
}

type TabType = 'documents' | 'members' | 'changes' | 'activity';

export function WorkspaceDetail({
  workspace,
  documents,
  members,
  recentActivity,
  currentUserRole,
}: WorkspaceDetailProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabType>('documents');
  const [createDocModalOpen, setCreateDocModalOpen] = useState(false);
  const [inviteMemberModalOpen, setInviteMemberModalOpen] = useState(false);

  // Check if there's a master_spec document for multi-agent generation
  const masterSpecDoc = documents.find(d => d.type === 'master_spec');

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold tracking-tight">
                {workspace.name}
              </h1>
              <Badge variant="outline">{workspace.organizations?.name}</Badge>
            </div>
            {workspace.description && (
              <p className="text-muted-foreground mt-2 max-w-2xl">
                {workspace.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={() => router.push(`/workspaces/${workspace.id}/requirements`)}
            >
              🤖 AI Requirements Assistant
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/workspaces/${workspace.id}/settings`)}
            >
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mt-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Documents</p>
                  <p className="text-2xl font-bold mt-1">{documents?.length || 0}</p>
                </div>
                <FileText className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Members</p>
                  <p className="text-2xl font-bold mt-1">{members?.length || 0}</p>
                </div>
                <Users className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Your Role</p>
                  <p className="text-lg font-semibold mt-1 capitalize">
                    {currentUserRole?.name?.replace('_', ' ')}
                  </p>
                </div>
                <Activity className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b mb-6">
        <nav className="flex gap-8">
          <button
            onClick={() => setActiveTab('documents')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'documents'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileText className="h-4 w-4 inline mr-2" />
            Documents
          </button>
          <button
            onClick={() => setActiveTab('members')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'members'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Users className="h-4 w-4 inline mr-2" />
            Members
          </button>
          <button
            onClick={() => setActiveTab('changes')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'changes'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <GitMerge className="h-4 w-4 inline mr-2" />
            Pending Changes
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'activity'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Activity className="h-4 w-4 inline mr-2" />
            Recent Activity
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'documents' && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold">Specification Documents</h2>
            <Button onClick={() => setCreateDocModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Document
            </Button>
          </div>

          {/* Multi-Agent Generator - Show when master spec exists */}
          {masterSpecDoc && (
            <div className="mb-8">
              <MultiAgentGenerator
                masterSpecDocumentId={masterSpecDoc.id}
                workspaceId={workspace.id}
                onComplete={() => router.refresh()}
              />
            </div>
          )}

          <DocumentsList documents={documents} workspaceId={workspace.id} />
        </div>
      )}

      {activeTab === 'members' && (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold">Team Members</h2>
            <Button variant="outline" onClick={() => setInviteMemberModalOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Invite Member
            </Button>
          </div>
          <MembersList members={members} workspaceId={workspace.id} />
        </div>
      )}

      {activeTab === 'changes' && (
        <div>
          <h2 className="text-lg font-semibold mb-6">Pending Changes</h2>
          <PendingChangesPanel workspaceId={workspace.id} />
        </div>
      )}

      {activeTab === 'activity' && (
        <div>
          <h2 className="text-lg font-semibold mb-6">Recent Activity</h2>
          {!recentActivity || recentActivity.length === 0 ? (
            <EmptyState
              icon="📊"
              title="No activity yet"
              description="Activity will appear here as team members make changes"
            />
          ) : (
            <div className="space-y-4">
              {recentActivity.map((activity) => (
                <Card key={activity.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <div className="flex-1">
                        <p className="text-sm">
                          <span className="font-medium">
                            {activity.users?.full_name || 'Someone'}
                          </span>{' '}
                          {activity.action.replace('_', ' ')}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(activity.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      <CreateDocumentModal
        open={createDocModalOpen}
        onOpenChange={setCreateDocModalOpen}
        workspaceId={workspace.id}
      />

      <InviteMemberModal
        open={inviteMemberModalOpen}
        onOpenChange={setInviteMemberModalOpen}
        workspaceId={workspace.id}
      />
    </div>
  );
}
