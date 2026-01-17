/**
 * Patient Booking Page
 *
 * Google Calendar-style booking interface for patients
 * to book appointments with psychiatrists.
 */

import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { BookingCalendar } from '../_components/booking-calendar';

export default async function BookAppointmentPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  // Get available psychiatrists who are accepting new patients
  const psychiatrists = await prisma.user.findMany({
    where: {
      role: 'PSYCHIATRIST',
      status: 'ACTIVE',
      psychiatristProfile: {
        isAcceptingNew: true,
      },
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      psychiatristProfile: {
        select: {
          specialization: true,
          clinicName: true,
          consultationFee: true,
          slotDuration: true,
          bufferTime: true,
          workingHours: true,
        },
      },
    },
    orderBy: {
      firstName: 'asc',
    },
  });

  // Get patient's existing psychiatrist if they have one
  const patientProfile = await prisma.patientProfile.findUnique({
    where: { userId: session.user.id },
  });

  let preferredPsychiatristId: string | undefined;

  if (patientProfile?.patientRecordId) {
    const patientRecord = await prisma.patient.findUnique({
      where: { id: patientProfile.patientRecordId },
      select: { psychiatristId: true },
    });
    preferredPsychiatristId = patientRecord?.psychiatristId;
  }

  // Transform consultation fee from Decimal to number
  const psychiatristsWithFee = psychiatrists.map((psych) => ({
    ...psych,
    psychiatristProfile: psych.psychiatristProfile
      ? {
          ...psych.psychiatristProfile,
          consultationFee: psych.psychiatristProfile.consultationFee
            ? Number(psych.psychiatristProfile.consultationFee)
            : null,
        }
      : null,
  }));

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Book Appointment</h1>
        <p className="text-muted-foreground">
          Select a date and time to book your appointment
        </p>
      </div>

      {/* No Psychiatrists Available */}
      {psychiatrists.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="rounded-full bg-muted p-4">
            <svg
              className="h-8 w-8 text-muted-foreground"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h3 className="mt-4 text-lg font-medium">No Psychiatrists Available</h3>
          <p className="mt-2 text-sm text-muted-foreground max-w-sm">
            There are currently no psychiatrists accepting new patients. Please check back later.
          </p>
        </div>
      ) : (
        <BookingCalendar
          psychiatrists={psychiatristsWithFee}
          initialPsychiatristId={preferredPsychiatristId}
        />
      )}
    </div>
  );
}
