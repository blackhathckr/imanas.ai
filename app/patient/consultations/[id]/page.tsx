/**
 * Patient Consultation Detail Page
 *
 * Shows consultation summary and details for patients.
 * Displays patient-facing information only (no audio/transcript/notes).
 */

import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  FileText,
  User,
  Calendar,
  Clock,
  MapPin,
  Video,
  Pill,
  ClipboardList,
  Stethoscope,
  CalendarPlus,
} from 'lucide-react';
import { format } from 'date-fns';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

// ============================================================================
// Data Fetching
// ============================================================================

async function getPatientConsultation(consultationId: string, patientRecordId: string) {
  return prisma.consultation.findFirst({
    where: {
      id: consultationId,
      patientId: patientRecordId,
      status: 'COMPLETED',
    },
    include: {
      psychiatrist: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          psychiatristProfile: {
            select: {
              specialization: true,
              clinicName: true,
              clinicAddress: true,
            },
          },
        },
      },
      appointment: {
        select: {
          scheduledAt: true,
          type: true,
          duration: true,
        },
      },
      summary: {
        select: {
          chiefComplaint: true,
          summary: true,
          diagnosis: true,
          treatment: true,
          medications: true,
          followUpNotes: true,
          nextSteps: true,
          keywords: true,
          generatedAt: true,
        },
      },
    },
  });
}

// ============================================================================
// Main Page
// ============================================================================

export default async function PatientConsultationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  // Get patient profile
  const patientProfile = await prisma.patientProfile.findUnique({
    where: { userId: session.user.id },
  });

  if (!patientProfile?.patientRecordId) {
    redirect('/patient');
  }

  const { id } = await params;
  const consultation = await getPatientConsultation(id, patientProfile.patientRecordId);

  if (!consultation) {
    notFound();
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/patient/consultations">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Consultation Summary</h1>
          <p className="text-muted-foreground">
            {format(new Date(consultation.createdAt), 'EEEE, MMMM d, yyyy')}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Summary Card */}
          {consultation.summary ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Consultation Summary
                </CardTitle>
                <CardDescription>
                  AI-generated summary of your consultation
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {consultation.summary.chiefComplaint && (
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                      Reason for Visit
                    </h4>
                    <p className="text-sm">{consultation.summary.chiefComplaint}</p>
                  </div>
                )}

                {consultation.summary.summary && (
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                      Summary
                    </h4>
                    <p className="text-sm whitespace-pre-wrap">
                      {consultation.summary.summary}
                    </p>
                  </div>
                )}

                {consultation.summary.diagnosis && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                        <Stethoscope className="h-4 w-4" />
                        Diagnosis
                      </h4>
                      <Badge variant="outline" className="text-sm">
                        {consultation.summary.diagnosis}
                      </Badge>
                    </div>
                  </>
                )}

                {consultation.summary.treatment && (
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                      <ClipboardList className="h-4 w-4" />
                      Treatment Plan
                    </h4>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <p className="text-sm whitespace-pre-wrap">
                        {consultation.summary.treatment}
                      </p>
                    </div>
                  </div>
                )}

                {consultation.summary.medications && (
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                      <Pill className="h-4 w-4" />
                      Medications
                    </h4>
                    <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg border border-blue-100 dark:border-blue-900">
                      <p className="text-sm whitespace-pre-wrap">
                        {consultation.summary.medications}
                      </p>
                    </div>
                  </div>
                )}

                {consultation.summary.followUpNotes && (
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                      Follow-up Notes
                    </h4>
                    <p className="text-sm whitespace-pre-wrap">
                      {consultation.summary.followUpNotes}
                    </p>
                  </div>
                )}

                {consultation.summary.nextSteps && (
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground mb-2 flex items-center gap-2">
                      <CalendarPlus className="h-4 w-4" />
                      Next Steps
                    </h4>
                    <div className="bg-green-50 dark:bg-green-950/30 p-4 rounded-lg border border-green-100 dark:border-green-900">
                      <p className="text-sm whitespace-pre-wrap">
                        {consultation.summary.nextSteps}
                      </p>
                    </div>
                  </div>
                )}

                {consultation.summary.keywords && consultation.summary.keywords.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                        Topics Discussed
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {consultation.summary.keywords.map((keyword: string, i: number) => (
                          <Badge key={i} variant="secondary" className="text-xs">
                            {keyword}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h3 className="font-semibold mb-2">Summary Not Available</h3>
                <p className="text-sm text-muted-foreground">
                  The consultation summary has not been generated yet.
                  Please check back later or contact your doctor.
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Doctor Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Your Doctor
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                  {consultation.psychiatrist.firstName[0]}
                  {consultation.psychiatrist.lastName[0]}
                </div>
                <div>
                  <p className="font-semibold">
                    Dr. {consultation.psychiatrist.firstName} {consultation.psychiatrist.lastName}
                  </p>
                  {consultation.psychiatrist.psychiatristProfile?.specialization && (
                    <p className="text-sm text-muted-foreground">
                      {consultation.psychiatrist.psychiatristProfile.specialization}
                    </p>
                  )}
                </div>
              </div>

              {consultation.psychiatrist.psychiatristProfile?.clinicName && (
                <div className="text-sm">
                  <p className="font-medium">
                    {consultation.psychiatrist.psychiatristProfile.clinicName}
                  </p>
                  {consultation.psychiatrist.psychiatristProfile.clinicAddress && (
                    <p className="text-muted-foreground">
                      {consultation.psychiatrist.psychiatristProfile.clinicAddress}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Appointment Details */}
          {consultation.appointment && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Appointment Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>{format(new Date(consultation.appointment.scheduledAt), 'PPP')}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>{format(new Date(consultation.appointment.scheduledAt), 'p')}</span>
                  {consultation.appointment.duration && (
                    <Badge variant="outline" className="ml-auto">
                      {consultation.appointment.duration} min
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {consultation.appointment.type === 'IN_PERSON' ? (
                    <>
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span>In Person</span>
                    </>
                  ) : (
                    <>
                      <Video className="h-4 w-4 text-muted-foreground" />
                      <span>Video Call</span>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/patient/book">
                  <CalendarPlus className="h-4 w-4 mr-2" />
                  Book Follow-up
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href="/patient/consultations">
                  <FileText className="h-4 w-4 mr-2" />
                  View All Consultations
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Summary Generated Info */}
          {consultation.summary?.generatedAt && (
            <div className="text-xs text-center text-muted-foreground">
              Summary generated on{' '}
              {format(new Date(consultation.summary.generatedAt), 'PPp')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
