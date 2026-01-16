'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { OnboardingData } from './onboarding-wizard';

interface WorkspaceData {
  workspace: {
    id: string;
    name: string;
  };
}

interface CreateWorkspaceStepProps {
  data: OnboardingData;
  onNext: (workspaceData: WorkspaceData) => void;
  onBack: () => void;
}

export function CreateWorkspaceStep({ data, onNext, onBack }: CreateWorkspaceStepProps) {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      const response = await fetch('/api/workspaces', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          organizationId: data.organization?.id,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        if (error.details) {
          setErrors(error.details);
        } else {
          throw new Error(error.error || 'Failed to create workspace');
        }
        return;
      }

      const workspace = await response.json();
      onNext({ workspace });
    } catch (error) {
      console.error('Error creating workspace:', error);
      setErrors({ general: error instanceof Error ? error.message : 'An error occurred' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    if (errors[e.target.name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[e.target.name];
        return newErrors;
      });
    }
  };

  return (
    <div className="py-4">
      <div className="text-center mb-8">
        <div className="text-5xl mb-4">📋</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Create Your First Workspace
        </h2>
        <p className="text-gray-600">
          Workspaces organize your specification documents and team collaboration
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-md mx-auto space-y-4">
        {errors.general && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">{errors.general}</p>
          </div>
        )}

        <Input
          label="Workspace Name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          placeholder="e.g., Mobile App Project"
          required
          error={errors.name}
        />

        <Textarea
          label="Description (Optional)"
          name="description"
          value={formData.description}
          onChange={handleChange}
          placeholder="Brief description of what this workspace is for"
          rows={3}
          error={errors.description}
        />

        <div className="flex gap-3 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            disabled={loading}
            className="flex-1"
          >
            ← Back
          </Button>
          <Button type="submit" loading={loading} className="flex-1">
            Continue →
          </Button>
        </div>
      </form>
    </div>
  );
}
