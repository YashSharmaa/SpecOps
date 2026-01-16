'use client';

import { useState } from 'react';
import { Save } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

interface OrganizationWithMetadata {
  id: string;
  name: string;
  slug: string;
  subscription_tier: string;
  metadata?: {
    defaultCloudProvider?: string;
    defaultTechStack?: string[];
    defaultDesignSystem?: string;
    defaultSSOProvider?: string;
    emailNotifications?: boolean;
    mentionNotifications?: boolean;
    changeNotifications?: boolean;
    dailyDigest?: boolean;
  };
}

interface OrganizationSettingsPanelProps {
  organizationId: string;
  organization: OrganizationWithMetadata | undefined;
  onUpdate: () => void;
}

export function OrganizationSettingsPanel({
  organizationId,
  organization,
  onUpdate,
}: OrganizationSettingsPanelProps) {
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(organization?.name || '');
  const slug = organization?.slug || '';
  const [defaultCloudProvider, setDefaultCloudProvider] = useState(
    organization?.metadata?.defaultCloudProvider || 'aws'
  );
  const [defaultTechStack, setDefaultTechStack] = useState(
    organization?.metadata?.defaultTechStack?.join(', ') || ''
  );
  const [defaultDesignSystem, setDefaultDesignSystem] = useState(
    organization?.metadata?.defaultDesignSystem || ''
  );
  const [defaultSSOProvider, setDefaultSSOProvider] = useState(
    organization?.metadata?.defaultSSOProvider || ''
  );
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: organization?.metadata?.emailNotifications ?? true,
    mentionNotifications: organization?.metadata?.mentionNotifications ?? true,
    changeNotifications: organization?.metadata?.changeNotifications ?? true,
    dailyDigest: organization?.metadata?.dailyDigest ?? false,
  });

  const handleSave = async () => {
    setSaving(true);

    try {
      const response = await fetch(`/api/organizations/${organizationId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          metadata: {
            ...organization?.metadata,
            defaultCloudProvider,
            defaultTechStack: defaultTechStack.split(',').map((t: string) => t.trim()).filter(Boolean),
            defaultDesignSystem,
            defaultSSOProvider,
            ...notificationSettings,
          },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update settings');
      }

      alert('Settings saved successfully!');
      onUpdate();
    } catch (error) {
      console.error('Error saving settings:', error);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* General Settings */}
      <Card>
        <CardHeader>
          <CardTitle>General Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Input
              label="Organization Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme Corp"
            />

            <div>
              <label className="block text-sm font-medium mb-1">Organization Slug</label>
              <p className="text-sm text-gray-600">{slug}</p>
              <p className="text-xs text-gray-500 mt-1">
                The slug is used in URLs and cannot be changed
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Subscription Tier</label>
              <Badge variant={organization?.subscription_tier === 'enterprise' ? 'default' : 'secondary'} className="capitalize">
                {organization?.subscription_tier || 'free'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Default Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Default Project Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-gray-600 mb-4">
              These preferences will be used as defaults for new workspaces
            </p>

            <div>
              <label className="block text-sm font-medium mb-2">Default Cloud Provider</label>
              <select
                value={defaultCloudProvider}
                onChange={(e) => setDefaultCloudProvider(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              >
                <option value="aws">Amazon Web Services (AWS)</option>
                <option value="azure">Microsoft Azure</option>
                <option value="gcp">Google Cloud Platform (GCP)</option>
                <option value="other">Other</option>
              </select>
            </div>

            <Input
              label="Default Tech Stack"
              value={defaultTechStack}
              onChange={(e) => setDefaultTechStack(e.target.value)}
              placeholder="Next.js, TypeScript, Postgres, etc. (comma-separated)"
            />

            <Input
              label="Default Design System"
              value={defaultDesignSystem}
              onChange={(e) => setDefaultDesignSystem(e.target.value)}
              placeholder="Material UI, Tailwind CSS, etc."
            />

            <Input
              label="Default SSO Provider"
              value={defaultSSOProvider}
              onChange={(e) => setDefaultSSOProvider(e.target.value)}
              placeholder="Okta, Auth0, Azure AD, etc."
            />
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={notificationSettings.emailNotifications}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    emailNotifications: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded border-gray-300"
              />
              <div>
                <p className="text-sm font-medium">Email Notifications</p>
                <p className="text-xs text-gray-500">
                  Receive general email notifications
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={notificationSettings.mentionNotifications}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    mentionNotifications: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded border-gray-300"
              />
              <div>
                <p className="text-sm font-medium">Mention Notifications</p>
                <p className="text-xs text-gray-500">
                  Get notified when someone mentions you
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={notificationSettings.changeNotifications}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    changeNotifications: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded border-gray-300"
              />
              <div>
                <p className="text-sm font-medium">Change Notifications</p>
                <p className="text-xs text-gray-500">
                  Get notified about document changes affecting your work
                </p>
              </div>
            </label>

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={notificationSettings.dailyDigest}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    dailyDigest: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded border-gray-300"
              />
              <div>
                <p className="text-sm font-medium">Daily Digest</p>
                <p className="text-xs text-gray-500">
                  Receive a daily summary of activity
                </p>
              </div>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} loading={saving}>
          <Save className="h-4 w-4 mr-2" />
          Save Settings
        </Button>
      </div>
    </div>
  );
}
