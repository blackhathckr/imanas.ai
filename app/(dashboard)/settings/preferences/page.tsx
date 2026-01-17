/**
 * Preferences Settings Page
 *
 * Configure notifications and appearance settings.
 */

import { redirect } from 'next/navigation';
import { Bell, Palette } from 'lucide-react';

import { auth } from '@/lib/auth/auth-options';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default async function PreferencesSettingsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Preferences</h1>
        <p className="text-muted-foreground">
          Configure notifications and appearance settings
        </p>
      </div>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notifications
          </CardTitle>
          <CardDescription>
            Configure how you receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            {[
              {
                id: 'appointment-reminders',
                title: 'Appointment Reminders',
                description: 'Get notified before scheduled appointments',
              },
              {
                id: 'new-patients',
                title: 'New Patient Registrations',
                description: 'Notifications when patients register',
              },
              {
                id: 'consultation-summary',
                title: 'Consultation Summaries',
                description: 'AI-generated summaries after consultations',
              },
              {
                id: 'weekly-digest',
                title: 'Weekly Practice Digest',
                description: 'Summary of your weekly practice statistics',
              },
            ].map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between"
              >
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </div>
                <Switch />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Appearance
          </CardTitle>
          <CardDescription>
            Customize how the app looks
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Theme</Label>
            <Select defaultValue="system">
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Compact Mode</Label>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Reduce spacing for more content on screen
              </p>
              <Switch />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
