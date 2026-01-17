/**
 * Patient Portal Layout
 *
 * Protected layout for all patient pages.
 * Includes sidebar navigation and header.
 */

import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth-options';
import { PatientSidebar } from '@/components/layout/patient-sidebar';
import { SiteHeader } from '@/components/layout/site-header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';

interface PatientLayoutProps {
  children: React.ReactNode;
}

export default async function PatientLayout({ children }: PatientLayoutProps) {
  // Check authentication
  const session = await auth();

  // If not authenticated, redirect to login
  if (!session?.user) {
    redirect('/login');
  }

  // If not a patient, redirect to appropriate dashboard
  if (session.user.role !== 'PATIENT') {
    redirect('/dashboard');
  }

  return (
    <SidebarProvider>
      <PatientSidebar user={session.user} />
      <SidebarInset>
        <SiteHeader />
        <main className="flex-1 overflow-auto">
          <div className="@container/main flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
            {children}
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
