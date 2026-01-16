'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { generateSlug } from '@specorchestrator/shared';

interface OrganizationData {
  organization: {
    id: string;
    name: string;
    slug: string;
  };
}

interface CreateOrganizationStepProps {
  onNext: (orgData: OrganizationData) => void;
  onBack: () => void;
}

export function CreateOrganizationStep({ onNext, onBack }: CreateOrganizationStepProps) {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
  });

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setFormData({
      name,
      slug: generateSlug(name),
    });
    if (errors.name) {
      setErrors((prev) => ({ ...prev, name: '' }));
    }
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
    }));
    if (errors.slug) {
      setErrors((prev) => ({ ...prev, slug: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      const response = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const error = await response.json();
        if (error.details) {
          setErrors(error.details);
        } else {
          throw new Error(error.error || 'Failed to create organization');
        }
        return;
      }

      const organization = await response.json();
      onNext({ organization });
    } catch (error) {
      console.error('Error creating organization:', error);
      setErrors({ general: error instanceof Error ? error.message : 'An error occurred' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-4">
      <div className="text-center mb-8">
        <div className="text-5xl mb-4">🏢</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Create Your Organization
        </h2>
        <p className="text-gray-600">
          Your organization will contain all your workspaces and team members
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-md mx-auto space-y-4">
        {errors.general && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">{errors.general}</p>
          </div>
        )}

        <Input
          label="Organization Name"
          value={formData.name}
          onChange={handleNameChange}
          placeholder="e.g., Acme Inc"
          required
          error={errors.name}
        />

        <Input
          label="URL Slug"
          value={formData.slug}
          onChange={handleSlugChange}
          placeholder="e.g., acme-inc"
          required
          error={errors.slug}
        />

        <p className="text-xs text-gray-500">
          Your organization URL will be: specorchestrator.com/org/{formData.slug || 'your-slug'}
        </p>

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
