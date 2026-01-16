'use client';

import { useState } from 'react';
import { Save, X, Plus, Trash2, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';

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

interface PromptEditorProps {
  organizationId: string;
  systemPrompts: Prompt[];
  customPrompts: Prompt[];
  onUpdate: () => void;
}

export function PromptEditor({
  organizationId,
  systemPrompts,
  customPrompts,
  onUpdate,
}: PromptEditorProps) {
  const [selectedPrompt, setSelectedPrompt] = useState<Prompt | null>(null);
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state
  const [agentType, setAgentType] = useState('');
  const [name, setName] = useState('');
  const [template, setTemplate] = useState('');
  const [variables, setVariables] = useState<string[]>([]);

  const AGENT_TYPES = [
    'requirements_assistant',
    'requirements_quality_checker',
    'architecture',
    'engineering',
    'uiux',
    'qa',
    'devops',
    'data_science',
    'agents_md_generator',
    'overseer',
  ];

  const handleSelectPrompt = (prompt: Prompt) => {
    setSelectedPrompt(prompt);
    setEditing(false);
    setCreating(false);
    setAgentType(prompt.agent_type);
    setName(prompt.name);
    setTemplate(prompt.template);
    setVariables(prompt.variables || []);
  };

  const handleCreate = () => {
    setCreating(true);
    setEditing(true);
    setSelectedPrompt(null);
    setAgentType('');
    setName('');
    setTemplate('');
    setVariables([]);
  };

  const handleEdit = () => {
    if (selectedPrompt?.is_system) {
      // Can't edit system prompts directly, create a custom override
      setCreating(true);
    }
    setEditing(true);
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      if (creating) {
        // Create new prompt
        const response = await fetch('/api/admin/prompts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            organizationId,
            agentType,
            name,
            template,
            variables,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to create prompt');
        }
      } else if (selectedPrompt && !selectedPrompt.is_system) {
        // Update existing custom prompt
        const response = await fetch(`/api/admin/prompts?id=${selectedPrompt.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            template,
            variables,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to update prompt');
        }
      }

      setEditing(false);
      setCreating(false);
      onUpdate();
    } catch (error) {
      console.error('Error saving prompt:', error);
      alert('Failed to save prompt');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (promptId: string) => {
    if (!confirm('Are you sure you want to delete this prompt?')) {
      return;
    }

    try {
      const response = await fetch(`/api/admin/prompts?id=${promptId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete prompt');
      }

      setSelectedPrompt(null);
      onUpdate();
    } catch (error) {
      console.error('Error deleting prompt:', error);
      alert('Failed to delete prompt');
    }
  };

  return (
    <div className="grid grid-cols-3 gap-6 h-[700px]">
      {/* Prompt List */}
      <div className="col-span-1 border rounded-lg overflow-y-auto p-4 bg-white">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm">Prompts</h3>
          <Button size="sm" onClick={handleCreate}>
            <Plus className="h-3 w-3 mr-1" />
            New
          </Button>
        </div>

        {/* System Prompts */}
        <div className="mb-6">
          <p className="text-xs text-gray-500 font-medium mb-2">SYSTEM PROMPTS</p>
          {systemPrompts.map((prompt) => (
            <button
              key={prompt.id}
              onClick={() => handleSelectPrompt(prompt)}
              className={`w-full text-left p-2 rounded hover:bg-gray-100 transition-colors mb-1 ${
                selectedPrompt?.id === prompt.id ? 'bg-gray-100' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium truncate">{prompt.name}</span>
                <Badge variant="outline" className="text-xs">
                  System
                </Badge>
              </div>
              <p className="text-xs text-gray-500 mt-1">{prompt.agent_type}</p>
            </button>
          ))}
        </div>

        {/* Custom Prompts */}
        {customPrompts.length > 0 && (
          <div>
            <p className="text-xs text-gray-500 font-medium mb-2">CUSTOM PROMPTS</p>
            {customPrompts.map((prompt) => (
              <button
                key={prompt.id}
                onClick={() => handleSelectPrompt(prompt)}
                className={`w-full text-left p-2 rounded hover:bg-gray-100 transition-colors mb-1 ${
                  selectedPrompt?.id === prompt.id ? 'bg-gray-100' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium truncate">{prompt.name}</span>
                  <Badge variant="default" className="text-xs">
                    v{prompt.version}
                  </Badge>
                </div>
                <p className="text-xs text-gray-500 mt-1">{prompt.agent_type}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Prompt Editor */}
      <div className="col-span-2 border rounded-lg p-6 bg-white overflow-y-auto">
        {!selectedPrompt && !creating ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <p className="text-sm">Select a prompt to view or edit</p>
              <p className="text-xs mt-2">Or create a new custom prompt</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold">
                  {creating ? 'New Prompt' : editing ? 'Edit Prompt' : selectedPrompt?.name}
                </h3>
                {!editing && selectedPrompt && (
                  <p className="text-sm text-gray-500 mt-1">
                    {selectedPrompt.is_system ? 'System Prompt' : `Version ${selectedPrompt.version}`}
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                {!editing ? (
                  <>
                    <Button size="sm" variant="outline" onClick={handleEdit}>
                      {selectedPrompt?.is_system ? (
                        <>
                          <Copy className="h-3 w-3 mr-1" />
                          Override
                        </>
                      ) : (
                        'Edit'
                      )}
                    </Button>
                    {selectedPrompt && !selectedPrompt.is_system && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(selectedPrompt.id)}
                      >
                        <Trash2 className="h-3 w-3 mr-1" />
                        Delete
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <Button size="sm" onClick={handleSave} loading={saving}>
                      <Save className="h-3 w-3 mr-1" />
                      Save
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(false);
                        setCreating(false);
                        if (selectedPrompt) {
                          handleSelectPrompt(selectedPrompt);
                        }
                      }}
                    >
                      <X className="h-3 w-3 mr-1" />
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Form Fields */}
            {editing ? (
              <>
                <div>
                  <label className="block text-sm font-medium mb-2">Agent Type</label>
                  <select
                    value={agentType}
                    onChange={(e) => setAgentType(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md"
                    disabled={!creating}
                  >
                    <option value="">Select agent type</option>
                    {AGENT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                      </option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Prompt Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Custom Architecture Prompt"
                />

                <div>
                  <label className="block text-sm font-medium mb-2">Prompt Template</label>
                  <Textarea
                    value={template}
                    onChange={(e) => setTemplate(e.target.value)}
                    rows={15}
                    placeholder="Enter the prompt template..."
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Use variables like {'{'}variable_name{'}'} in your template
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Agent Type</label>
                    <p className="text-sm text-gray-600">
                      {selectedPrompt?.agent_type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                    </p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Version</label>
                    <p className="text-sm text-gray-600">{selectedPrompt?.version}</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Template</label>
                  <pre className="bg-gray-50 p-4 rounded-lg border overflow-x-auto text-sm">
                    {selectedPrompt?.template}
                  </pre>
                </div>

                {selectedPrompt?.variables && selectedPrompt.variables.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium mb-2">Variables</label>
                    <div className="flex flex-wrap gap-2">
                      {selectedPrompt.variables.map((variable) => (
                        <Badge key={variable} variant="outline">
                          {variable}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
