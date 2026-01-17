/**
 * Usage Settings Page
 *
 * View token usage and analytics.
 */

import { redirect } from 'next/navigation';

import { auth } from '@/lib/auth/auth-options';
import { TokenUsageDashboard } from '../_components/token-usage-dashboard';

export default async function UsageSettingsPage() {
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
        <h1 className="text-2xl font-bold tracking-tight">Token Usage</h1>
        <p className="text-muted-foreground">
          View your AI token usage and analytics
        </p>
      </div>

      <TokenUsageDashboard />
    </div>
  );
}
