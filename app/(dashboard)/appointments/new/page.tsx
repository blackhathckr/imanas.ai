/**
 * New Appointment Page
 *
 * Form to schedule a new appointment.
 */

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { AppointmentForm } from '../_components/appointment-form';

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

export default async function NewAppointmentPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  const patients = await getPatients(session.user.id);

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/appointments">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Schedule Appointment</h1>
          <p className="text-muted-foreground">Book a new appointment for a patient</p>
        </div>
      </div>

      {/* Form */}
      <AppointmentForm patients={patients} />
    </div>
  );
}
