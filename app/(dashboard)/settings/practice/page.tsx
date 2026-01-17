/**
 * Practice Settings Page
 *
 * Configure working hours and practice-related settings.
 */

import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth-options';
import { WorkingHoursSettings } from '../_components/working-hours-settings';

export default async function PracticeSettingsPage() {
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
        <h1 className="text-2xl font-bold tracking-tight">Practice Settings</h1>
        <p className="text-muted-foreground">
          Configure your working hours and practice settings
        </p>
      </div>

      <WorkingHoursSettings />
    </div>
  );
}
