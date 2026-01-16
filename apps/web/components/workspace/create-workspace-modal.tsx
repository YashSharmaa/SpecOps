'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

interface CreateWorkspaceModalProps {
  open: boolean;
  onOpenChange: (isOpen: boolean) => void;
  organizations: Array<{
    id: string;
    name: string;
  }>;
}

export function CreateWorkspaceModal({
  open,
  onOpenChange,
  organizations,
}: CreateWorkspaceModalProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    organizationId: '',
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
        body: JSON.stringify(formData),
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
      onOpenChange(false);
      router.push(`/workspaces/${workspace.id}`);
      router.refresh();
    } catch (error) {
      console.error('Error creating workspace:', error);
      setErrors({ general: error instanceof Error ? error.message : 'An error occurred' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
    // Clear error for this field
    if (errors[e.target.name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[e.target.name];
        return newErrors;
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)}>
        <DialogHeader>
          <DialogTitle>Create New Workspace</DialogTitle>
          <DialogDescription>
            Create a workspace to organize your specification documents and collaborate with your
            team.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            {errors.general && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{errors.general}</p>
              </div>
            )}

            <Select
              label="Organization"
              name="organizationId"
              value={formData.organizationId}
              onChange={handleChange}
              options={organizations.map((org) => ({
                value: org.id,
                label: org.name,
              }))}
              required
              error={errors.organizationId}
            />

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
              label="Description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Brief description of what this workspace is for (optional)"
              rows={3}
              error={errors.description}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Create Workspace
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
