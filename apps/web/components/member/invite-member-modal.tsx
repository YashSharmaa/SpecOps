'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Check } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

interface InviteMemberModalProps {
  open: boolean;
  onOpenChange: (isOpen: boolean) => void;
  workspaceId: string;
}

export function InviteMemberModal({
  open,
  onOpenChange,
  workspaceId,
}: InviteMemberModalProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [roles, setRoles] = useState<Array<{ id: string; name: string }>>([]);
  const [formData, setFormData] = useState({
    email: '',
    roleId: '',
  });

  // Fetch available roles
  useEffect(() => {
    if (open) {
      fetch('/api/roles')
        .then((res) => res.json())
        .then((data) => setRoles(data.roles || []))
        .catch(console.error);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    try {
      const response = await fetch('/api/invitations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          workspaceId,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        if (error.details) {
          setErrors(error.details);
        } else {
          throw new Error(error.error || 'Failed to create invitation');
        }
        return;
      }

      const invitation = await response.json();
      setInviteUrl(invitation.inviteUrl);
      router.refresh();
    } catch (error) {
      console.error('Error creating invitation:', error);
      setErrors({ general: error instanceof Error ? error.message : 'An error occurred' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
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

  const copyToClipboard = async () => {
    if (inviteUrl) {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    // Reset form after close animation
    setTimeout(() => {
      setFormData({ email: '', roleId: '' });
      setInviteUrl(null);
      setErrors({});
    }, 300);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent onClose={handleClose}>
        {!inviteUrl ? (
          <>
            <DialogHeader>
              <DialogTitle>Invite Team Member</DialogTitle>
              <DialogDescription>
                Send an invitation to join this workspace
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit}>
              <div className="space-y-4 py-4">
                {errors.general && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                    <p className="text-sm text-red-600">{errors.general}</p>
                  </div>
                )}

                <Input
                  label="Email Address"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="colleague@example.com"
                  required
                  error={errors.email}
                />

                <Select
                  label="Role"
                  name="roleId"
                  value={formData.roleId}
                  onChange={handleChange}
                  options={roles.map((role) => ({
                    value: role.id,
                    label: role.name.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
                  }))}
                  required
                  error={errors.roleId}
                />
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={loading}>
                  Send Invitation
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Invitation Created!</DialogTitle>
              <DialogDescription>
                Share this link with {formData.email}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4">
              <div className="p-3 bg-gray-50 border rounded-md flex items-center gap-2">
                <code className="flex-1 text-sm break-all">{inviteUrl}</code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={copyToClipboard}
                  className="shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 mr-1" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 mr-1" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
              <p className="text-sm text-gray-500 mt-3">
                The invitation link will expire in 7 days. An email has been sent to the
                recipient.
              </p>
            </div>

            <DialogFooter>
              <Button onClick={handleClose}>Done</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
