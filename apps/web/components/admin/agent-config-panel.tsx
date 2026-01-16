'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const AGENT_TYPES = [
  { value: 'requirements_assistant', label: 'Requirements Assistant' },
  { value: 'requirements_quality_checker', label: 'Quality Checker' },
  { value: 'architecture', label: 'Architecture Agent' },
  { value: 'engineering', label: 'Engineering Agent' },
  { value: 'uiux', label: 'UI/UX Agent' },
  { value: 'qa', label: 'QA Agent' },
  { value: 'devops', label: 'DevOps Agent' },
  { value: 'data_science', label: 'Data Science Agent' },
  { value: 'agents_md_generator', label: 'AGENTS.md Generator' },
  { value: 'overseer', label: 'Overseer Agent' },
];

const MODEL_PROVIDERS = [
  { value: 'openai', label: 'OpenAI' },
  { value: 'anthropic', label: 'Anthropic (Claude)' },
  { value: 'azure_openai', label: 'Azure OpenAI' },
  { value: 'custom', label: 'Custom Endpoint' },
];

const OPENAI_MODELS = [
  { value: 'gpt-4-turbo-preview', label: 'GPT-4 Turbo' },
  { value: 'gpt-4', label: 'GPT-4' },
  { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
];

const ANTHROPIC_MODELS = [
  { value: 'claude-3-opus-20240229', label: 'Claude 3 Opus' },
  { value: 'claude-3-sonnet-20240229', label: 'Claude 3 Sonnet' },
  { value: 'claude-3-haiku-20240307', label: 'Claude 3 Haiku' },
];

interface AgentConfig {
  id: string;
  agent_type: string;
  model_provider: string;
  model_name: string;
  temperature: number;
  max_tokens: number;
}

interface AgentConfigPanelProps {
  organizationId: string;
  agentConfigs: AgentConfig[];
}

export function AgentConfigPanel({ organizationId, agentConfigs }: AgentConfigPanelProps) {
  const [selectedAgent, setSelectedAgent] = useState('requirements_assistant');
  const [provider, setProvider] = useState('openai');
  const [model, setModel] = useState('gpt-4-turbo-preview');
  const [temperature, setTemperature] = useState('0.7');
  const [maxTokens, setMaxTokens] = useState('4000');
  const [saving, setSaving] = useState(false);

  const existingConfig = agentConfigs.find(
    (config) => config.agent_type === selectedAgent
  );

  const handleSave = async () => {
    setSaving(true);

    try {
      const response = await fetch('/api/admin/agent-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationId,
          agentType: selectedAgent,
          modelProvider: provider,
          modelName: model,
          temperature: parseFloat(temperature),
          maxTokens: parseInt(maxTokens, 10),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save configuration');
      }

      alert('Configuration saved successfully!');
    } catch (error) {
      console.error('Error saving config:', error);
      alert('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const modelOptions = provider === 'openai' ? OPENAI_MODELS : ANTHROPIC_MODELS;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Agent Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select Agent</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {AGENT_TYPES.map((agent) => {
              const hasConfig = agentConfigs.some((c) => c.agent_type === agent.value);

              return (
                <button
                  key={agent.value}
                  onClick={() => setSelectedAgent(agent.value)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    selectedAgent === agent.value
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{agent.label}</span>
                    {hasConfig && (
                      <Badge variant="success" className="text-xs">
                        Configured
                      </Badge>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Configuration Form */}
      <div className="lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>
              Configure {AGENT_TYPES.find((a) => a.value === selectedAgent)?.label}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {existingConfig && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-md mb-4">
                  <p className="text-sm text-blue-900">
                    This agent is configured with custom settings.
                  </p>
                </div>
              )}

              <Select
                label="Model Provider"
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value);
                  setModel(
                    e.target.value === 'openai'
                      ? 'gpt-4-turbo-preview'
                      : 'claude-3-opus-20240229'
                  );
                }}
                options={MODEL_PROVIDERS}
              />

              <Select
                label="Model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                options={modelOptions}
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Temperature"
                  type="number"
                  step="0.1"
                  min="0"
                  max="2"
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                />

                <Input
                  label="Max Tokens"
                  type="number"
                  step="100"
                  min="100"
                  max="8000"
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(e.target.value)}
                />
              </div>

              <div className="pt-4">
                <Button onClick={handleSave} loading={saving} className="w-full">
                  Save Configuration
                </Button>
              </div>

              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-sm mb-2">What This Does:</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>
                    • <strong>Provider:</strong> Which AI service to use
                  </li>
                  <li>
                    • <strong>Model:</strong> Specific model version
                  </li>
                  <li>
                    • <strong>Temperature:</strong> Creativity (0=focused, 2=creative)
                  </li>
                  <li>
                    • <strong>Max Tokens:</strong> Maximum response length
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
