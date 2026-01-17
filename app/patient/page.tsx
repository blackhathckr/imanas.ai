/**
 * Patient Dashboard
 *
 * Main dashboard for patients showing upcoming appointments,
 * recent consultations, and quick actions.
 */

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  Calendar,
  Clock,
  FileText,
  Plus,
  Stethoscope,
  CreditCard,
} from 'lucide-react';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default async function PatientDashboard() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  // Get patient's profile
  const patientProfile = await prisma.patientProfile.findUnique({
    where: { userId: session.user.id },
  });

  // Get patient record if exists (linked to a psychiatrist)
  const patientRecord = patientProfile?.patientRecordId
    ? await prisma.patient.findUnique({
        where: { id: patientProfile.patientRecordId },
        include: {
          psychiatrist: {
            include: {
              psychiatristProfile: true,
            },
          },
        },
      })
    : null;

  // Get upcoming appointments
  const upcomingAppointments = patientRecord
    ? await prisma.appointment.findMany({
        where: {
          patientId: patientRecord.id,
          scheduledAt: { gte: new Date() },
          status: { in: ['SCHEDULED', 'CONFIRMED'] },
        },
        include: {
          psychiatrist: true,
        },
        orderBy: { scheduledAt: 'asc' },
        take: 3,
      })
    : [];

  // Get recent consultations
  const recentConsultations = patientRecord
    ? await prisma.consultation.findMany({
        where: {
          patientId: patientRecord.id,
          status: 'COMPLETED',
        },
        include: {
          psychiatrist: true,
          summary: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 3,
      })
    : [];

  // Stats
  const totalAppointments = patientRecord
    ? await prisma.appointment.count({
        where: { patientId: patientRecord.id },
      })
    : 0;

  const completedConsultations = patientRecord
    ? await prisma.consultation.count({
        where: {
          patientId: patientRecord.id,
          status: 'COMPLETED',
        },
      })
    : 0;

  const pendingPayments = patientRecord
    ? await prisma.payment.count({
        where: {
          appointment: { patientId: patientRecord.id },
          status: 'PENDING',
        },
      })
    : 0;

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome, {session.user.firstName}!
          </h1>
          <p className="text-muted-foreground">
            Manage your appointments and view your consultation history
          </p>
        </div>
        <Button asChild>
          <Link href="/patient/book">
            <Plus className="mr-2 h-4 w-4" />
            Book Appointment
          </Link>
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Total Appointments
            </CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalAppointments}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Consultations
            </CardTitle>
            <Stethoscope className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedConsultations}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Payments
            </CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingPayments}</div>
            {pendingPayments > 0 && (
              <p className="text-xs text-muted-foreground">
                Complete payment to confirm
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upcoming Appointments */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Upcoming Appointments
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/patient/appointments">View All</Link>
              </Button>
            </div>
            <CardDescription>
              Your scheduled appointments
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Calendar className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-2 text-sm text-muted-foreground">
                  No upcoming appointments
                </p>
                <Button variant="outline" size="sm" className="mt-4" asChild>
                  <Link href="/patient/book">Book Now</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingAppointments.map((apt) => (
                  <div
                    key={apt.id}
                    className="flex items-center justify-between rounded-lg border p-4"
                  >
                    <div className="space-y-1">
                      <p className="font-medium">
                        Dr. {apt.psychiatrist.firstName} {apt.psychiatrist.lastName}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(apt.scheduledAt), 'PPP')} at{' '}
                        {format(new Date(apt.scheduledAt), 'p')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={apt.status === 'CONFIRMED' ? 'default' : 'secondary'}
                      >
                        {apt.status}
                      </Badge>
                      <Badge variant="outline">{apt.type}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Consultations */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Recent Consultations
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/patient/consultations">View All</Link>
              </Button>
            </div>
            <CardDescription>
              Your consultation history and summaries
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentConsultations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <FileText className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-2 text-sm text-muted-foreground">
                  No consultations yet
                </p>
                <p className="text-xs text-muted-foreground">
                  Book an appointment to get started
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentConsultations.map((consultation) => (
                  <div
                    key={consultation.id}
                    className="rounded-lg border p-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium">
                        Dr. {consultation.psychiatrist.firstName}{' '}
                        {consultation.psychiatrist.lastName}
                      </p>
                      <span className="text-sm text-muted-foreground">
                        {format(new Date(consultation.createdAt), 'PP')}
                      </span>
                    </div>
                    {consultation.summary && (
                      <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                        {consultation.summary.summary}
                      </p>
                    )}
                    <Button
                      variant="link"
                      size="sm"
                      className="mt-2 h-auto p-0"
                      asChild
                    >
                      <Link href={`/patient/consultations/${consultation.id}`}>
                        View Details
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Your Psychiatrist Card (if linked) */}
      {patientRecord?.psychiatrist && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5" />
              Your Psychiatrist
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary text-xl font-bold">
                {patientRecord.psychiatrist.firstName[0]}
                {patientRecord.psychiatrist.lastName[0]}
              </div>
              <div className="flex-1">
                <p className="font-medium text-lg">
                  Dr. {patientRecord.psychiatrist.firstName}{' '}
                  {patientRecord.psychiatrist.lastName}
                </p>
                {patientRecord.psychiatrist.psychiatristProfile?.specialization && (
                  <p className="text-sm text-muted-foreground">
                    {patientRecord.psychiatrist.psychiatristProfile.specialization}
                  </p>
                )}
                {patientRecord.psychiatrist.psychiatristProfile?.clinicName && (
                  <p className="text-sm text-muted-foreground">
                    {patientRecord.psychiatrist.psychiatristProfile.clinicName}
                  </p>
                )}
              </div>
              <Button asChild>
                <Link href="/patient/book">Book Appointment</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* No psychiatrist linked */}
      {!patientRecord && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Stethoscope className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-medium">Find a Psychiatrist</h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-sm">
              You haven't booked with any psychiatrist yet. Browse available
              psychiatrists and book your first appointment.
            </p>
            <Button className="mt-6" asChild>
              <Link href="/patient/book">
                <Plus className="mr-2 h-4 w-4" />
                Find Psychiatrist
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
