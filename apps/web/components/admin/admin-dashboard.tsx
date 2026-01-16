'use client';

import { useState, useEffect, useCallback } from 'react';
import { Settings, Zap, BarChart3, FileCode } from 'lucide-react';
import { AgentConfigPanel } from './agent-config-panel';
import { UsageAnalytics } from './usage-analytics';
import { PromptEditor } from './prompt-editor';
import { OrganizationSettingsPanel } from './organization-settings-panel';

interface Organization {
  id: string;
  name: string;
  slug: string;
  subscription_tier: string;
  metadata?: Record<string, unknown>;
}

interface AgentConfig {
  id: string;
  agent_type: string;
  model_provider: string;
  model_name: string;
  temperature: number;
  max_tokens: number;
}

interface UsageData {
  agent_type: string;
  tokens_used: number;
  cost_usd: number;
  created_at: string;
}

interface Prompt {
  id: string;
  agent_type: string;
  name: string;
  template: string;
  variables: string[];
  is_system: boolean;
  version: number;
  created_at: string;
}

interface AdminDashboardProps {
  organizations: Organization[];
  agentConfigs: AgentConfig[];
  usageData: UsageData[];
}

type TabType = 'agents' | 'usage' | 'prompts' | 'settings';

export function AdminDashboard({
  organizations,
  agentConfigs,
  usageData,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabType>('agents');
  const [selectedOrg, setSelectedOrg] = useState(organizations[0]?.id);
  const [prompts, setPrompts] = useState<{ systemPrompts: Prompt[]; customPrompts: Prompt[] }>({
    systemPrompts: [],
    customPrompts: [],
  });

  const fetchPrompts = useCallback(async () => {
    if (!selectedOrg) return;

    try {
      const response = await fetch(`/api/admin/prompts?organizationId=${selectedOrg}`);
      if (response.ok) {
        const data = await response.json();
        setPrompts(data);
      }
    } catch (error) {
      console.error('Error fetching prompts:', error);
    }
  }, [selectedOrg]);

  useEffect(() => {
    if (activeTab === 'prompts' && selectedOrg) {
      fetchPrompts();
    }
  }, [activeTab, selectedOrg, fetchPrompts]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Admin Panel</h1>
        <p className="text-muted-foreground mt-2">
          Configure AI agents, manage prompts, and view usage analytics
        </p>
      </div>

      {/* Organization Selector */}
      {organizations.length > 1 && (
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Organization</label>
          <select
            value={selectedOrg}
            onChange={(e) => setSelectedOrg(e.target.value)}
            className="w-full max-w-md px-3 py-2 border rounded-md"
          >
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b mb-6">
        <nav className="flex gap-8">
          <button
            onClick={() => setActiveTab('agents')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'agents'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Zap className="h-4 w-4 inline mr-2" />
            AI Agents
          </button>
          <button
            onClick={() => setActiveTab('usage')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'usage'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <BarChart3 className="h-4 w-4 inline mr-2" />
            Usage Analytics
          </button>
          <button
            onClick={() => setActiveTab('prompts')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'prompts'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <FileCode className="h-4 w-4 inline mr-2" />
            Prompts
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`pb-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === 'settings'
                ? 'border-primary text-primary'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <Settings className="h-4 w-4 inline mr-2" />
            Settings
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'agents' && (
        <AgentConfigPanel
          organizationId={selectedOrg}
          agentConfigs={agentConfigs}
        />
      )}

      {activeTab === 'usage' && (
        <UsageAnalytics
          organizationId={selectedOrg}
          usageData={usageData}
        />
      )}

      {activeTab === 'prompts' && (
        <PromptEditor
          organizationId={selectedOrg}
          systemPrompts={prompts.systemPrompts}
          customPrompts={prompts.customPrompts}
          onUpdate={fetchPrompts}
        />
      )}

      {activeTab === 'settings' && (
        <OrganizationSettingsPanel
          organizationId={selectedOrg}
          organization={organizations.find((org) => org.id === selectedOrg)}
          onUpdate={() => window.location.reload()}
        />
      )}
    </div>
  );
}
