/**
 * Revenue Dashboard Page
 *
 * Shows revenue statistics, charts, and payment history.
 */

import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth-options';
import { RevenueDashboard } from './_components/revenue-dashboard';

export default async function RevenuePage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Revenue Dashboard</h1>
        <p className="text-muted-foreground">
          Track your earnings and payment history
        </p>
      </div>

      <RevenueDashboard />
    </div>
  );
}
