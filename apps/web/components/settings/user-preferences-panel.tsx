'use client';

import { useState } from 'react';
import { Save, Download, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface UserPreferences {
  theme?: string;
  editorFontSize?: string;
  emailNotifications?: boolean;
  browserNotifications?: boolean;
  mentionNotifications?: boolean;
  dailyDigest?: boolean;
}

interface UserPreferencesPanelProps {
  userId: string;
  preferences: UserPreferences;
  onUpdate: () => void;
}

export function UserPreferencesPanel({
  userId,
  preferences,
  onUpdate,
}: UserPreferencesPanelProps) {
  const [theme, setTheme] = useState(preferences?.theme || 'light');
  const [editorFontSize, setEditorFontSize] = useState(preferences?.editorFontSize || 'medium');
  const [notificationSettings, setNotificationSettings] = useState({
    emailNotifications: preferences?.emailNotifications ?? true,
    browserNotifications: preferences?.browserNotifications ?? true,
    mentionNotifications: preferences?.mentionNotifications ?? true,
    dailyDigest: preferences?.dailyDigest ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleSave = async () => {
    setSaving(true);

    try {
      const userPreferences = {
        theme,
        editorFontSize,
        ...notificationSettings,
      };

      // Save to database via API
      const response = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metadata: { preferences: userPreferences },
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to save preferences to database');
      }

      // Also save to localStorage for instant client-side access
      localStorage.setItem('userPreferences', JSON.stringify(userPreferences));
      alert('Preferences saved successfully!');
      onUpdate();
    } catch (error) {
      console.error('Error saving preferences:', error);
      alert(`Failed to save preferences: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    setExporting(true);

    try {
      // Export user data (GDPR compliance)
      const response = await fetch(`/api/users/${userId}/export-data`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to export data');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user-data-${userId}-${Date.now()}.json`;
      a.click();

      alert('Your data has been exported!');
    } catch (error) {
      console.error('Error exporting data:', error);
      alert(`Failed to export data: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Are you absolutely sure? This will permanently delete your account and all associated data. This action cannot be undone.')) {
      return;
    }

    if (prompt('Type DELETE to confirm account deletion:') !== 'DELETE') {
      alert('Account deletion canceled.');
      return;
    }

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete account');
      }

      alert('Your account has been deleted. You will be logged out.');
      window.location.href = '/';
    } catch (error) {
      console.error('Error deleting account:', error);
      alert(`Failed to delete account: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Display Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Display Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Theme</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              >
                <option value="light">Light</option>
                <option value="dark">Dark (Coming Soon)</option>
                <option value="system">System (Coming Soon)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Editor Font Size</label>
              <select
                value={editorFontSize}
                onChange={(e) => setEditorFontSize(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Preferences</CardTitle>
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
                <p className="text-xs text-gray-500">Receive updates via email</p>
              </div>
            </label>

            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={notificationSettings.browserNotifications}
                onChange={(e) =>
                  setNotificationSettings({
                    ...notificationSettings,
                    browserNotifications: e.target.checked,
                  })
                }
                className="w-4 h-4 rounded border-gray-300"
              />
              <div>
                <p className="text-sm font-medium">Browser Notifications</p>
                <p className="text-xs text-gray-500">Get desktop notifications</p>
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
                <p className="text-xs text-gray-500">Get notified when mentioned</p>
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
                <p className="text-xs text-gray-500">Receive daily summary email</p>
              </div>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSave} loading={saving}>
          <Save className="h-4 w-4 mr-2" />
          Save Preferences
        </Button>
      </div>

      {/* Data & Privacy */}
      <Card>
        <CardHeader>
          <CardTitle>Data & Privacy</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-sm mb-2">Export Your Data</h4>
              <p className="text-sm text-gray-600 mb-3">
                Download all your personal data in JSON format (GDPR compliance)
              </p>
              <Button variant="outline" onClick={handleExportData} loading={exporting}>
                <Download className="h-4 w-4 mr-2" />
                Export Data
              </Button>
            </div>

            <div className="pt-4 border-t">
              <h4 className="font-medium text-sm mb-2 text-red-600">Delete Account</h4>
              <p className="text-sm text-gray-600 mb-3">
                Permanently delete your account and all associated data. This action cannot be
                undone.
              </p>
              <Button variant="outline" onClick={handleDeleteAccount} className="text-red-600 border-red-600 hover:bg-red-50">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete Account
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
