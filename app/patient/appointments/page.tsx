/**
 * Patient Appointments Page
 *
 * List of all patient appointments with status filters.
 */

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  CreditCard,
  Plus,
  ChevronRight,
} from 'lucide-react';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Status badge colors
const statusColors: Record<string, string> = {
  SCHEDULED: 'bg-blue-100 text-blue-800',
  CONFIRMED: 'bg-green-100 text-green-800',
  IN_PROGRESS: 'bg-yellow-100 text-yellow-800',
  COMPLETED: 'bg-gray-100 text-gray-800',
  CANCELLED: 'bg-red-100 text-red-800',
  NO_SHOW: 'bg-orange-100 text-orange-800',
};

const paymentStatusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PAID: 'bg-green-100 text-green-800',
  WAIVED: 'bg-blue-100 text-blue-800',
  REFUNDED: 'bg-purple-100 text-purple-800',
};

export default async function PatientAppointmentsPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  // Get patient profile
  const patientProfile = await prisma.patientProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!patientProfile?.patientRecordId) {
    return (
      <div className="flex flex-1 flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">My Appointments</h1>
            <p className="text-muted-foreground">View and manage your appointments</p>
          </div>
        </div>

        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Calendar className="h-12 w-12 text-muted-foreground/50" />
            <h3 className="mt-4 text-lg font-medium">No Appointments Yet</h3>
            <p className="mt-2 text-sm text-muted-foreground max-w-sm">
              You haven't booked any appointments yet. Find a psychiatrist and book your first appointment.
            </p>
            <Button className="mt-6" asChild>
              <Link href="/patient/book">
                <Plus className="mr-2 h-4 w-4" />
                Book Appointment
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Get appointments
  const [upcomingAppointments, pastAppointments] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        patientId: patientProfile.patientRecordId,
        scheduledAt: { gte: new Date() },
        status: { in: ['SCHEDULED', 'CONFIRMED'] },
      },
      include: {
        psychiatrist: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            psychiatristProfile: {
              select: {
                clinicName: true,
                clinicAddress: true,
              },
            },
          },
        },
        payment: true,
      },
      orderBy: { scheduledAt: 'asc' },
    }),
    prisma.appointment.findMany({
      where: {
        patientId: patientProfile.patientRecordId,
        OR: [
          { scheduledAt: { lt: new Date() } },
          { status: { in: ['COMPLETED', 'CANCELLED', 'NO_SHOW'] } },
        ],
      },
      include: {
        psychiatrist: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            psychiatristProfile: {
              select: {
                clinicName: true,
              },
            },
          },
        },
        payment: true,
        consultation: {
          select: {
            id: true,
            status: true,
          },
        },
      },
      orderBy: { scheduledAt: 'desc' },
      take: 20,
    }),
  ]);

  const AppointmentCard = ({ appointment, showPayment = true }: { appointment: typeof upcomingAppointments[0], showPayment?: boolean }) => (
    <Card key={appointment.id}>
      <CardContent className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-medium">
              {appointment.psychiatrist.firstName[0]}
              {appointment.psychiatrist.lastName[0]}
            </div>
            <div>
              <p className="font-medium">
                Dr. {appointment.psychiatrist.firstName} {appointment.psychiatrist.lastName}
              </p>
              {appointment.psychiatrist.psychiatristProfile?.clinicName && (
                <p className="text-sm text-muted-foreground">
                  {appointment.psychiatrist.psychiatristProfile.clinicName}
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {format(new Date(appointment.scheduledAt), 'PPP')}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {format(new Date(appointment.scheduledAt), 'p')}
                </span>
                <span className="flex items-center gap-1">
                  {appointment.type === 'IN_PERSON' ? (
                    <MapPin className="h-4 w-4" />
                  ) : (
                    <Video className="h-4 w-4" />
                  )}
                  {appointment.type === 'IN_PERSON' ? 'In Person' : 'Video Call'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2">
              <Badge className={statusColors[appointment.status]}>
                {appointment.status.replace('_', ' ')}
              </Badge>
              {showPayment && appointment.paymentStatus !== 'WAIVED' && (
                <Badge className={paymentStatusColors[appointment.paymentStatus]}>
                  {appointment.paymentStatus}
                </Badge>
              )}
            </div>

            {showPayment && appointment.paymentStatus === 'PENDING' && appointment.fee && (
              <Button size="sm" asChild>
                <Link href={`/patient/appointments/${appointment.id}/pay`}>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Pay Rs. {Number(appointment.fee)}
                </Link>
              </Button>
            )}

            {(appointment as any).consultation && (
              <Button variant="outline" size="sm" asChild>
                <Link href={`/patient/consultations/${(appointment as any).consultation.id}`}>
                  View Consultation
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>
        </div>

        {appointment.reasonForVisit && (
          <div className="mt-4 pt-4 border-t">
            <p className="text-sm">
              <span className="font-medium">Reason: </span>
              <span className="text-muted-foreground">{appointment.reasonForVisit}</span>
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Appointments</h1>
          <p className="text-muted-foreground">View and manage your appointments</p>
        </div>
        <Button asChild>
          <Link href="/patient/book">
            <Plus className="mr-2 h-4 w-4" />
            Book Appointment
          </Link>
        </Button>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="upcoming" className="space-y-4">
        <TabsList>
          <TabsTrigger value="upcoming">
            Upcoming ({upcomingAppointments.length})
          </TabsTrigger>
          <TabsTrigger value="past">Past</TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          {upcomingAppointments.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Calendar className="h-12 w-12 text-muted-foreground/50" />
                <h3 className="mt-4 text-lg font-medium">No Upcoming Appointments</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  You don't have any upcoming appointments scheduled.
                </p>
                <Button className="mt-4" asChild>
                  <Link href="/patient/book">Book Now</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            upcomingAppointments.map((apt) => (
              <AppointmentCard key={apt.id} appointment={apt} />
            ))
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-4">
          {pastAppointments.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Clock className="h-12 w-12 text-muted-foreground/50" />
                <p className="mt-4 text-muted-foreground">No past appointments</p>
              </CardContent>
            </Card>
          ) : (
            pastAppointments.map((apt) => (
              <AppointmentCard key={apt.id} appointment={apt as any} showPayment={false} />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
