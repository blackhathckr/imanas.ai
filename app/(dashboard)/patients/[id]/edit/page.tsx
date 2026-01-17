/**
 * Edit Patient Page
 *
 * Form to edit an existing patient record.
 */

import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { PatientForm } from '../../_components/patient-form';

async function getPatient(patientId: string, psychiatristId: string) {
  return prisma.patient.findFirst({
    where: {
      id: patientId,
      psychiatristId,
    },
  });
}

export default async function EditPatientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  const { id } = await params;
  const patient = await getPatient(id, session.user.id);

  if (!patient) {
    notFound();
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/patients/${patient.id}`}>
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit Patient</h1>
          <p className="text-muted-foreground">
            Update information for {patient.firstName} {patient.lastName}
          </p>
        </div>
      </div>

      {/* Form */}
      <PatientForm patient={patient} />
    </div>
  );
}
