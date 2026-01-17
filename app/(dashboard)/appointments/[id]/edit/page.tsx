/**
 * Edit Appointment Page
 *
 * Form to edit an existing appointment.
 */

import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { AppointmentForm } from '../../_components/appointment-form';

async function getAppointment(appointmentId: string, psychiatristId: string) {
  return prisma.appointment.findFirst({
    where: {
      id: appointmentId,
      psychiatristId,
    },
  });
}

async function getPatients(psychiatristId: string) {
  return prisma.patient.findMany({
    where: {
      psychiatristId,
      isActive: true,
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
    },
    orderBy: { firstName: 'asc' },
  });
}

export default async function EditAppointmentPage({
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

  const [appointment, patients] = await Promise.all([
    getAppointment(id, session.user.id),
    getPatients(session.user.id),
  ]);

  if (!appointment) {
    notFound();
  }

  // Don't allow editing cancelled or completed appointments
  if (appointment.status === 'CANCELLED' || appointment.status === 'COMPLETED') {
    redirect(`/appointments/${appointment.id}`);
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/appointments/${appointment.id}`}>
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit Appointment</h1>
          <p className="text-muted-foreground">Update appointment details</p>
        </div>
      </div>

      {/* Form */}
      <AppointmentForm
        appointment={{
          ...appointment,
          fee: appointment.fee ? Number(appointment.fee) : null,
        }}
        patients={patients}
      />
    </div>
  );
}
