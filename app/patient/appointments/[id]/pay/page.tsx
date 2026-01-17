/**
 * Appointment Payment Page
 *
 * Razorpay checkout for appointment payments.
 */

import { redirect, notFound } from 'next/navigation';
import { format } from 'date-fns';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { PaymentCheckout } from './payment-checkout';

interface PaymentPageProps {
  params: Promise<{ id: string }>;
}

export default async function AppointmentPaymentPage({ params }: PaymentPageProps) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  // Get appointment and payment
  const payment = await prisma.payment.findUnique({
    where: { appointmentId: id },
    include: {
      appointment: {
        include: {
          patient: true,
          psychiatrist: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              psychiatristProfile: {
                select: {
                  clinicName: true,
                  clinicAddress: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!payment) {
    notFound();
  }

  // Verify the user owns this payment
  if (payment.appointment.patient.userId !== session.user.id) {
    redirect('/patient/appointments');
  }

  // If already paid, redirect to appointments
  if (payment.status === 'PAID') {
    redirect('/patient/appointments');
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Complete Payment</h1>
        <p className="text-muted-foreground">
          Complete payment to confirm your appointment
        </p>
      </div>

      {/* Payment Checkout */}
      <PaymentCheckout
        appointmentId={id}
        amount={Number(payment.amount)}
        currency={payment.currency}
        appointment={{
          scheduledAt: payment.appointment.scheduledAt.toISOString(),
          type: payment.appointment.type,
          duration: payment.appointment.duration,
          psychiatrist: {
            firstName: payment.appointment.psychiatrist.firstName,
            lastName: payment.appointment.psychiatrist.lastName,
            clinicName: payment.appointment.psychiatrist.psychiatristProfile?.clinicName || null,
          },
        }}
        user={{
          name: `${session.user.firstName} ${session.user.lastName}`,
          email: session.user.email,
          phone: session.user.phone || '',
        }}
      />
    </div>
  );
}
