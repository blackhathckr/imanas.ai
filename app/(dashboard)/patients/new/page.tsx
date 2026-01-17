/**
 * New Patient Page
 *
 * Form to create a new patient record.
 */

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

import { auth } from '@/lib/auth/auth-options';
import { Button } from '@/components/ui/button';
import { PatientForm } from '../_components/patient-form';

export default async function NewPatientPage() {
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
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/patients">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Add New Patient</h1>
          <p className="text-muted-foreground">Enter patient information to create a new record</p>
        </div>
      </div>

      {/* Form */}
      <PatientForm />
    </div>
  );
}
