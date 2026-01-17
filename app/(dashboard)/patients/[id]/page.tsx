/**
 * Patient Detail Page
 *
 * Shows detailed information about a patient including medical history,
 * appointments, and consultations.
 */

import { Suspense } from 'react';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  Edit,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Heart,
  AlertCircle,
  Stethoscope,
  CalendarCheck,
  Clock,
  Plus,
  FileText,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

// ============================================================================
// Data Fetching
// ============================================================================

async function getPatient(patientId: string, psychiatristId: string) {
  const patient = await prisma.patient.findFirst({
    where: {
      id: patientId,
      psychiatristId,
    },
    include: {
      appointments: {
        orderBy: { scheduledAt: 'desc' },
        take: 10,
        include: {
          consultation: {
            select: {
              id: true,
              status: true,
            },
          },
        },
      },
      consultations: {
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          summary: {
            select: {
              id: true,
              chiefComplaint: true,
              diagnosis: true,
            },
          },
        },
      },
      _count: {
        select: {
          appointments: true,
          consultations: true,
        },
      },
    },
  });

  return patient;
}

// ============================================================================
// Info Card Component
// ============================================================================

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string | null | undefined;
}) {
  if (!value) return null;

  return (
    <div className="flex items-start gap-3">
      <Icon className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="font-medium">{value}</p>
      </div>
    </div>
  );
}

// ============================================================================
// Patient Header Component
// ============================================================================

function PatientHeader({
  patient,
}: {
  patient: NonNullable<Awaited<ReturnType<typeof getPatient>>>;
}) {
  const age = patient.dateOfBirth
    ? new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()
    : null;

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex flex-col sm:flex-row sm:items-start gap-6">
          {/* Avatar */}
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 text-primary text-2xl font-bold shrink-0">
            {patient.firstName[0]}
            {patient.lastName[0]}
          </div>

          {/* Info */}
          <div className="flex-1 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="text-2xl font-bold">
                    {patient.firstName} {patient.lastName}
                  </h2>
                  <Badge
                    variant={patient.isActive ? 'default' : 'secondary'}
                    className={
                      patient.isActive
                        ? 'bg-green-100 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400'
                        : ''
                    }
                  >
                    {patient.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="text-muted-foreground">
                  {patient.gender && `${patient.gender}`}
                  {age && ` • ${age} years old`}
                  {patient.bloodGroup && ` • ${patient.bloodGroup}`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" asChild>
                  <Link href={`/patients/${patient.id}/edit`}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </Link>
                </Button>
                <Button asChild>
                  <Link href={`/appointments/new?patientId=${patient.id}`}>
                    <Plus className="h-4 w-4 mr-2" />
                    Book Appointment
                  </Link>
                </Button>
              </div>
            </div>

            <Separator />

            <div className="grid gap-4 sm:grid-cols-3">
              <InfoItem icon={Phone} label="Phone" value={patient.phone} />
              <InfoItem icon={Mail} label="Email" value={patient.email} />
              <InfoItem
                icon={Calendar}
                label="Date of Birth"
                value={patient.dateOfBirth ? format(new Date(patient.dateOfBirth), 'PPP') : null}
              />
            </div>

            {patient.address && (
              <>
                <Separator />
                <InfoItem icon={MapPin} label="Address" value={patient.address} />
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Stats Cards
// ============================================================================

function StatsCards({
  patient,
}: {
  patient: NonNullable<Awaited<ReturnType<typeof getPatient>>>;
}) {
  const upcomingAppointments = patient.appointments.filter(
    (apt) => new Date(apt.scheduledAt) > new Date() && apt.status !== 'CANCELLED'
  ).length;

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
              <CalendarCheck className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{patient._count.appointments}</p>
              <p className="text-sm text-muted-foreground">Total Appointments</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/30">
              <Stethoscope className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{patient._count.consultations}</p>
              <p className="text-sm text-muted-foreground">Consultations</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
              <Clock className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{upcomingAppointments}</p>
              <p className="text-sm text-muted-foreground">Upcoming</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================================
// Medical Info Card
// ============================================================================

function MedicalInfoCard({
  patient,
}: {
  patient: NonNullable<Awaited<ReturnType<typeof getPatient>>>;
}) {
  const hasMedicalInfo =
    patient.allergies ||
    patient.currentMedications ||
    patient.previousDiagnosis ||
    patient.medicalHistory;

  if (!hasMedicalInfo) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5" />
            Medical Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-8">
            No medical information recorded yet.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Heart className="h-5 w-5" />
          Medical Information
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {patient.allergies && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-2">Known Allergies</h4>
            <p className="text-sm bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-800">
              {patient.allergies}
            </p>
          </div>
        )}

        {patient.currentMedications && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-2">Current Medications</h4>
            <p className="text-sm bg-muted p-3 rounded-lg">{patient.currentMedications}</p>
          </div>
        )}

        {patient.previousDiagnosis && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-2">Previous Diagnosis</h4>
            <p className="text-sm bg-muted p-3 rounded-lg">{patient.previousDiagnosis}</p>
          </div>
        )}

        {patient.medicalHistory && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-2">Medical History</h4>
            <p className="text-sm bg-muted p-3 rounded-lg whitespace-pre-wrap">
              {patient.medicalHistory}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Emergency Contact Card
// ============================================================================

function EmergencyContactCard({
  patient,
}: {
  patient: NonNullable<Awaited<ReturnType<typeof getPatient>>>;
}) {
  if (!patient.emergencyContact && !patient.emergencyPhone) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5" />
          Emergency Contact
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {patient.emergencyContact && (
          <InfoItem icon={AlertCircle} label="Contact Name" value={patient.emergencyContact} />
        )}
        {patient.emergencyPhone && (
          <InfoItem icon={Phone} label="Contact Phone" value={patient.emergencyPhone} />
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Appointments List
// ============================================================================

function AppointmentsList({
  patient,
}: {
  patient: NonNullable<Awaited<ReturnType<typeof getPatient>>>;
}) {
  const getStatusColor = (status: string) => {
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
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <CalendarCheck className="h-5 w-5" />
            Appointments
          </CardTitle>
          <CardDescription>Recent and upcoming appointments</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/appointments?patientId=${patient.id}`}>View All</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {patient.appointments.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date & Time</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Consultation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {patient.appointments.map((apt) => (
                <TableRow key={apt.id}>
                  <TableCell>
                    <div>
                      <p className="font-medium">{format(new Date(apt.scheduledAt), 'PPP')}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(apt.scheduledAt), 'p')} • {apt.duration} min
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{apt.type.replace('_', ' ')}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(apt.status)}>
                      {apt.status.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {apt.consultation ? (
                      <Link
                        href={`/consultations/${apt.consultation.id}`}
                        className="text-primary hover:underline text-sm"
                      >
                        View Notes
                      </Link>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <CalendarCheck className="h-8 w-8 mb-2" />
            <p>No appointments yet</p>
            <Button variant="link" asChild className="mt-2">
              <Link href={`/appointments/new?patientId=${patient.id}`}>Schedule first appointment</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Consultations List
// ============================================================================

function ConsultationsList({
  patient,
}: {
  patient: NonNullable<Awaited<ReturnType<typeof getPatient>>>;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Recent Consultations
          </CardTitle>
          <CardDescription>Session notes and summaries</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href={`/consultations?patientId=${patient.id}`}>View All</Link>
        </Button>
      </CardHeader>
      <CardContent>
        {patient.consultations.length > 0 ? (
          <div className="space-y-4">
            {patient.consultations.map((consultation) => (
              <Link
                key={consultation.id}
                href={`/consultations/${consultation.id}`}
                className="block p-4 rounded-lg border hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium">
                      {format(new Date(consultation.createdAt), 'PPP')}
                    </p>
                    {consultation.summary?.chiefComplaint && (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                        {consultation.summary.chiefComplaint}
                      </p>
                    )}
                    {consultation.summary?.diagnosis && (
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-xs">
                          {consultation.summary.diagnosis}
                        </Badge>
                      </div>
                    )}
                  </div>
                  <Badge
                    variant={consultation.status === 'COMPLETED' ? 'default' : 'secondary'}
                    className={
                      consultation.status === 'COMPLETED'
                        ? 'bg-green-100 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-400'
                        : ''
                    }
                  >
                    {consultation.status}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
            <Stethoscope className="h-8 w-8 mb-2" />
            <p>No consultations recorded yet</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Loading Skeleton
// ============================================================================

function PatientDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-6">
            <div className="h-20 w-20 rounded-full bg-muted animate-pulse" />
            <div className="flex-1 space-y-4">
              <div className="h-8 w-48 bg-muted animate-pulse rounded" />
              <div className="h-4 w-32 bg-muted animate-pulse rounded" />
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className="pt-6">
              <div className="h-16 bg-muted animate-pulse rounded" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// Main Page
// ============================================================================

export default async function PatientDetailPage({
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
      {/* Back Button */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/patients">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Patient Profile</h1>
          <p className="text-muted-foreground">
            Patient since {format(new Date(patient.createdAt), 'MMMM yyyy')}
          </p>
        </div>
      </div>

      {/* Patient Header */}
      <PatientHeader patient={patient} />

      {/* Stats */}
      <StatsCards patient={patient} />

      {/* Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Column */}
        <div className="space-y-6">
          <MedicalInfoCard patient={patient} />
          <EmergencyContactCard patient={patient} />
          {patient.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm whitespace-pre-wrap">{patient.notes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <AppointmentsList patient={patient} />
          <ConsultationsList patient={patient} />
        </div>
      </div>
    </div>
  );
}
