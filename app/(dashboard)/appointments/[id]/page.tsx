/**
 * Appointment Detail Page
 *
 * Shows detailed information about an appointment.
 */

import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  Edit,
  X,
  Play,
  Check,
  Calendar,
  Clock,
  User,
  Phone,
  FileText,
  CreditCard,
  AlertCircle,
  Stethoscope,
} from 'lucide-react';
import { format, isPast, isFuture, isToday } from 'date-fns';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

// ============================================================================
// Data Fetching
// ============================================================================

async function getAppointment(appointmentId: string, psychiatristId: string) {
  const appointment = await prisma.appointment.findFirst({
    where: {
      id: appointmentId,
      psychiatristId,
    },
    include: {
      patient: true,
      consultation: {
        include: {
          summary: true,
          transcript: true,
        },
      },
    },
  });

  return appointment;
}

// ============================================================================
// Helper Functions
// ============================================================================

function getStatusColor(status: string) {
  switch (status) {
    case 'COMPLETED':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
    case 'IN_PROGRESS':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
    case 'SCHEDULED':
      return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
    case 'CONFIRMED':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
    case 'CANCELLED':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    case 'NO_SHOW':
      return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
  }
}

function getTypeColor(type: string) {
  switch (type) {
    case 'IN_PERSON':
      return 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400';
    case 'VIDEO_CALL':
      return 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400';
    case 'PHONE_CALL':
      return 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400';
    case 'FOLLOW_UP':
      return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400';
    case 'EMERGENCY':
      return 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400';
    default:
      return '';
  }
}

function getPaymentStatusColor(status: string) {
  switch (status) {
    case 'PAID':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
    case 'PENDING':
      return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
    case 'WAIVED':
      return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    case 'REFUNDED':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
    default:
      return '';
  }
}

// ============================================================================
// Info Item Component
// ============================================================================

function InfoItem({
  icon: Icon,
  label,
  value,
  className,
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <Icon className="h-5 w-5 mt-0.5 text-muted-foreground shrink-0" />
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <div className="font-medium">{value}</div>
      </div>
    </div>
  );
}

// ============================================================================
// Main Page
// ============================================================================

export default async function AppointmentDetailPage({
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
  const appointment = await getAppointment(id, session.user.id);

  if (!appointment) {
    notFound();
  }

  const scheduledDate = new Date(appointment.scheduledAt);
  const isUpcoming = isFuture(scheduledDate);
  const isTodayAppointment = isToday(scheduledDate);
  const canStart =
    (isTodayAppointment || isUpcoming) &&
    appointment.status !== 'CANCELLED' &&
    appointment.status !== 'COMPLETED';
  const canEdit =
    appointment.status !== 'CANCELLED' && appointment.status !== 'COMPLETED';
  const canCancel =
    appointment.status !== 'CANCELLED' && appointment.status !== 'COMPLETED';

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/appointments">
              <ChevronLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Appointment Details</h1>
            <p className="text-muted-foreground">
              {format(scheduledDate, 'EEEE, MMMM d, yyyy')} at {format(scheduledDate, 'h:mm a')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canStart && (
            <Button asChild>
              <Link href={`/consultations/new?appointmentId=${appointment.id}`}>
                <Play className="h-4 w-4 mr-2" />
                Start Consultation
              </Link>
            </Button>
          )}
          {canEdit && (
            <Button variant="outline" asChild>
              <Link href={`/appointments/${appointment.id}/edit`}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Link>
            </Button>
          )}
          {canCancel && (
            <Button variant="outline" className="text-red-600 hover:text-red-700">
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          )}
        </div>
      </div>

      {/* Status Banner */}
      {appointment.status === 'CANCELLED' && (
        <Card className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <div>
                <p className="font-medium text-red-700 dark:text-red-400">
                  This appointment has been cancelled
                </p>
                {appointment.cancelReason && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    Reason: {appointment.cancelReason}
                  </p>
                )}
                {appointment.cancelledAt && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    Cancelled on {format(new Date(appointment.cancelledAt), 'PPP')}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Appointment Details Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Appointment Information</CardTitle>
                <div className="flex items-center gap-2">
                  <Badge className={getStatusColor(appointment.status)}>
                    {appointment.status.replace('_', ' ')}
                  </Badge>
                  <Badge variant="outline" className={getTypeColor(appointment.type)}>
                    {appointment.type.replace('_', ' ')}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <InfoItem
                  icon={Calendar}
                  label="Date"
                  value={format(scheduledDate, 'EEEE, MMMM d, yyyy')}
                />
                <InfoItem
                  icon={Clock}
                  label="Time"
                  value={`${format(scheduledDate, 'h:mm a')} (${appointment.duration} minutes)`}
                />
              </div>

              {appointment.reasonForVisit && (
                <>
                  <Separator />
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground mb-2">
                      Reason for Visit
                    </h4>
                    <p className="text-sm">{appointment.reasonForVisit}</p>
                  </div>
                </>
              )}

              {appointment.notes && (
                <>
                  <Separator />
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground mb-2">Notes</h4>
                    <p className="text-sm whitespace-pre-wrap">{appointment.notes}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Payment Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-2xl font-bold">
                    ₹{appointment.fee?.toLocaleString() ?? '0'}
                  </p>
                  <p className="text-sm text-muted-foreground">Consultation Fee</p>
                </div>
                <Badge className={getPaymentStatusColor(appointment.paymentStatus)}>
                  {appointment.paymentStatus}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Consultation Card */}
          {appointment.consultation && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Stethoscope className="h-5 w-5" />
                    Consultation
                  </CardTitle>
                  <CardDescription>Session notes and summary</CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/consultations/${appointment.consultation.id}`}>
                    View Full Details
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Status</span>
                    <Badge
                      className={
                        appointment.consultation.status === 'COMPLETED'
                          ? 'bg-green-100 text-green-700'
                          : ''
                      }
                    >
                      {appointment.consultation.status}
                    </Badge>
                  </div>

                  {appointment.consultation.summary && (
                    <>
                      {appointment.consultation.summary.chiefComplaint && (
                        <div>
                          <h4 className="text-sm font-medium text-muted-foreground mb-1">
                            Chief Complaint
                          </h4>
                          <p className="text-sm">{appointment.consultation.summary.chiefComplaint}</p>
                        </div>
                      )}
                      {appointment.consultation.summary.diagnosis && (
                        <div>
                          <h4 className="text-sm font-medium text-muted-foreground mb-1">
                            Diagnosis
                          </h4>
                          <Badge variant="outline">
                            {appointment.consultation.summary.diagnosis}
                          </Badge>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Patient Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Patient
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary text-xl font-bold">
                  {appointment.patient.firstName[0]}
                  {appointment.patient.lastName[0]}
                </div>
                <div>
                  <Link
                    href={`/patients/${appointment.patient.id}`}
                    className="font-semibold text-lg hover:underline"
                  >
                    {appointment.patient.firstName} {appointment.patient.lastName}
                  </Link>
                  {appointment.patient.gender && (
                    <p className="text-sm text-muted-foreground">
                      {appointment.patient.gender}
                      {appointment.patient.dateOfBirth &&
                        ` • ${new Date().getFullYear() - new Date(appointment.patient.dateOfBirth).getFullYear()} years`}
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <InfoItem icon={Phone} label="Phone" value={appointment.patient.phone} />
                {appointment.patient.email && (
                  <InfoItem
                    icon={FileText}
                    label="Email"
                    value={appointment.patient.email}
                  />
                )}
              </div>

              <Separator />

              <Button variant="outline" className="w-full" asChild>
                <Link href={`/patients/${appointment.patient.id}`}>View Patient Profile</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href={`/appointments/new?patientId=${appointment.patient.id}`}>
                  <Calendar className="h-4 w-4 mr-2" />
                  Book Another Appointment
                </Link>
              </Button>
              {appointment.status === 'COMPLETED' && !appointment.consultation && (
                <Button variant="outline" className="w-full justify-start" asChild>
                  <Link href={`/consultations/new?appointmentId=${appointment.id}`}>
                    <Stethoscope className="h-4 w-4 mr-2" />
                    Add Consultation Notes
                  </Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
