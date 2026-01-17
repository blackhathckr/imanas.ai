/**
 * New Consultation Page
 *
 * Start a new consultation with audio recording capability.
 */

import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { ConsultationSession } from '../_components/consultation-session';

interface SearchParams {
  appointmentId?: string;
  patientId?: string;
}

async function getAppointment(appointmentId: string, psychiatristId: string) {
  return prisma.appointment.findFirst({
    where: {
      id: appointmentId,
      psychiatristId,
    },
    include: {
      patient: true,
      consultation: true,
    },
  });
}

async function getPatient(patientId: string, psychiatristId: string) {
  return prisma.patient.findFirst({
    where: {
      id: patientId,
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

export default async function NewConsultationPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  if (session.user.role !== 'PSYCHIATRIST') {
    redirect('/patient');
  }

  const params = await searchParams;

  let appointment = null;
  let patient = null;
  let patients: Awaited<ReturnType<typeof getPatients>> = [];

  // If appointmentId provided, get appointment and patient
  if (params.appointmentId) {
    appointment = await getAppointment(params.appointmentId, session.user.id);

    if (!appointment) {
      notFound();
    }

    // Check if consultation already exists
    if (appointment.consultation) {
      redirect(`/consultations/${appointment.consultation.id}`);
    }

    patient = appointment.patient;
  } else if (params.patientId) {
    // If only patientId provided
    patient = await getPatient(params.patientId, session.user.id);

    if (!patient) {
      notFound();
    }
  } else {
    // No patient or appointment - get patient list for selection
    patients = await getPatients(session.user.id);
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={appointment ? `/appointments/${appointment.id}` : '/consultations'}>
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">New Consultation</h1>
          <p className="text-muted-foreground">
            {patient
              ? `Session with ${patient.firstName} ${patient.lastName}`
              : 'Start a consultation session'}
          </p>
        </div>
      </div>

      {/* Consultation Session */}
      <ConsultationSession
        patient={patient}
        appointment={appointment}
        patients={patients}
      />
    </div>
  );
}
