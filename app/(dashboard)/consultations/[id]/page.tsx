/**
 * Consultation Detail Page
 *
 * Shows consultation details including recording, transcript, and AI summary.
 */

import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  Play,
  FileText,
  Clock,
  User,
  Calendar,
  Sparkles,
  Edit,
  Download,
  Headphones,
} from 'lucide-react';
import { format } from 'date-fns';

import { auth } from '@/lib/auth/auth-options';
import { prisma } from '@/lib/db/prisma';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SummaryActions } from '../_components/summary-actions';
import { AudioPlayer } from '../_components/audio-player';
import { SyncedTranscript } from '../_components/synced-transcript';

// ============================================================================
// Data Fetching
// ============================================================================

async function getConsultation(consultationId: string, psychiatristId: string) {
  return prisma.consultation.findFirst({
    where: {
      id: consultationId,
      psychiatristId,
    },
    include: {
      patient: true,
      appointment: true,
      transcript: true,
      summary: true,
      checklist: {
        include: {
          template: true,
        },
      },
    },
  });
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
    case 'PENDING_SUMMARY':
      return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400';
  }
}

function formatDuration(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// ============================================================================
// Main Page
// ============================================================================

export default async function ConsultationDetailPage({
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
  const consultation = await getConsultation(id, session.user.id);

  if (!consultation) {
    notFound();
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/consultations">
              <ChevronLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Consultation Details</h1>
            <p className="text-muted-foreground">
              {format(new Date(consultation.createdAt), 'EEEE, MMMM d, yyyy')}
            </p>
          </div>
        </div>
        <Badge className={getStatusColor(consultation.status)}>
          {consultation.status.replace('_', ' ')}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recording Player */}
          {consultation.audioUrl && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Headphones className="h-5 w-5" />
                    Audio Recording
                  </CardTitle>
                  {consultation.audioDuration && (
                    <Badge variant="outline">
                      <Clock className="h-3 w-3 mr-1" />
                      {formatDuration(consultation.audioDuration)}
                    </Badge>
                  )}
                </div>
                <CardDescription>
                  Consultation audio with waveform visualization
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AudioPlayer
                  src={consultation.audioUrl}
                  duration={consultation.audioDuration || undefined}
                />
              </CardContent>
            </Card>
          )}

          {/* Tabs for Transcript/Summary/Notes */}
          <Card>
            <Tabs defaultValue="summary">
              <CardHeader>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="summary">AI Summary</TabsTrigger>
                  <TabsTrigger value="transcript">Transcript</TabsTrigger>
                  <TabsTrigger value="notes">Notes</TabsTrigger>
                </TabsList>
              </CardHeader>

              <CardContent>
                {/* AI Summary Tab */}
                <TabsContent value="summary" className="mt-0">
                  {consultation.summary ? (
                    <div className="space-y-6">
                      {consultation.summary.chiefComplaint && (
                        <div>
                          <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                            Chief Complaint
                          </h4>
                          <p className="text-sm">{consultation.summary.chiefComplaint}</p>
                        </div>
                      )}

                      {consultation.summary.summary && (
                        <div>
                          <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                            Clinical Summary
                          </h4>
                          <p className="text-sm whitespace-pre-wrap">
                            {consultation.summary.summary}
                          </p>
                        </div>
                      )}

                      {consultation.summary.keywords && consultation.summary.keywords.length > 0 && (
                        <div>
                          <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                            Keywords
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {consultation.summary.keywords.map((keyword: string, i: number) => (
                              <Badge key={i} variant="secondary" className="text-xs">
                                {keyword}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {consultation.summary.diagnosis && (
                        <div>
                          <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                            Diagnosis
                          </h4>
                          <Badge variant="outline" className="text-sm">
                            {consultation.summary.diagnosis}
                          </Badge>
                        </div>
                      )}

                      {consultation.summary.treatment && (
                        <div>
                          <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                            Treatment Plan
                          </h4>
                          <p className="text-sm whitespace-pre-wrap">
                            {consultation.summary.treatment}
                          </p>
                        </div>
                      )}

                      {consultation.summary.medications && (
                        <div>
                          <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                            Medications
                          </h4>
                          <p className="text-sm whitespace-pre-wrap">
                            {consultation.summary.medications}
                          </p>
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
                          <h4 className="text-sm font-semibold text-muted-foreground mb-2">
                            Next Steps
                          </h4>
                          <p className="text-sm whitespace-pre-wrap">
                            {consultation.summary.nextSteps}
                          </p>
                        </div>
                      )}

                      <Separator />

                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                          Generated:{' '}
                          {consultation.summary.generatedAt
                            ? format(new Date(consultation.summary.generatedAt), 'PPp')
                            : 'N/A'}
                        </span>
                        {consultation.summary.editedAt && (
                          <span>
                            Last edited:{' '}
                            {format(new Date(consultation.summary.editedAt), 'PPp')}
                          </span>
                        )}
                      </div>

                      <SummaryActions
                        consultationId={consultation.id}
                        hasSummary={true}
                        hasTranscript={!!consultation.transcript?.fullText}
                        hasNotes={!!consultation.notes}
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <Sparkles className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="font-semibold mb-2">No Summary Generated</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Generate an AI-powered summary from the transcript and notes.
                      </p>
                      <SummaryActions
                        consultationId={consultation.id}
                        hasSummary={false}
                        hasTranscript={!!consultation.transcript?.fullText}
                        hasNotes={!!consultation.notes}
                      />
                    </div>
                  )}
                </TabsContent>

                {/* Transcript Tab */}
                <TabsContent value="transcript" className="mt-0">
                  {consultation.transcript ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className="bg-green-100 text-green-700"
                          >
                            Completed
                          </Badge>
                          {consultation.transcript.language && (
                            <Badge variant="secondary">
                              {consultation.transcript.language.toUpperCase()}
                            </Badge>
                          )}
                          {consultation.transcript.confidence && (
                            <Badge variant="secondary">
                              {Math.round(consultation.transcript.confidence * 100)}% confidence
                            </Badge>
                          )}
                        </div>
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-2" />
                          Export
                        </Button>
                      </div>

                      {consultation.audioUrl && consultation.transcript.fullText ? (
                        <SyncedTranscript
                          audioUrl={consultation.audioUrl}
                          segments={consultation.transcript.segments as Array<{
                            start: number;
                            end: number;
                            text: string;
                            speaker?: string;
                          }> | undefined}
                          fullText={consultation.transcript.fullText}
                        />
                      ) : consultation.transcript.fullText ? (
                        <div className="bg-muted p-4 rounded-lg">
                          <p className="text-sm whitespace-pre-wrap font-mono">
                            {consultation.transcript.fullText}
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground text-center py-8">
                          No transcript content available
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="font-semibold mb-2">No Transcript</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        {consultation.audioUrl
                          ? 'Start transcription from the recording'
                          : 'No recording available to transcribe'}
                      </p>
                      {consultation.audioUrl && (
                        <Button>
                          <FileText className="h-4 w-4 mr-2" />
                          Start Transcription
                        </Button>
                      )}
                    </div>
                  )}
                </TabsContent>

                {/* Notes Tab */}
                <TabsContent value="notes" className="mt-0">
                  {consultation.notes ? (
                    <div className="space-y-4">
                      <div className="bg-muted p-4 rounded-lg">
                        <p className="text-sm whitespace-pre-wrap">{consultation.notes}</p>
                      </div>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Notes
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                      <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                      <h3 className="font-semibold mb-2">No Notes</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        No session notes were recorded for this consultation.
                      </p>
                      <Button variant="outline">
                        <Edit className="h-4 w-4 mr-2" />
                        Add Notes
                      </Button>
                    </div>
                  )}
                </TabsContent>
              </CardContent>
            </Tabs>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Patient Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Patient
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                  {consultation.patient.firstName[0]}
                  {consultation.patient.lastName[0]}
                </div>
                <div>
                  <Link
                    href={`/patients/${consultation.patient.id}`}
                    className="font-semibold hover:underline"
                  >
                    {consultation.patient.firstName} {consultation.patient.lastName}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {consultation.patient.phone}
                  </p>
                </div>
              </div>

              <Button variant="outline" className="w-full" asChild>
                <Link href={`/patients/${consultation.patient.id}`}>
                  View Patient Profile
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Appointment Card */}
          {consultation.appointment && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Appointment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Date</span>
                  <span className="text-sm font-medium">
                    {format(new Date(consultation.appointment.scheduledAt), 'PPP')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Time</span>
                  <span className="text-sm font-medium">
                    {format(new Date(consultation.appointment.scheduledAt), 'p')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Type</span>
                  <Badge variant="outline">
                    {consultation.appointment.type.replace('_', ' ')}
                  </Badge>
                </div>

                <Button variant="outline" className="w-full mt-4" asChild>
                  <Link href={`/appointments/${consultation.appointment.id}`}>
                    View Appointment
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link href={`/appointments/new?patientId=${consultation.patient.id}`}>
                  <Calendar className="h-4 w-4 mr-2" />
                  Schedule Follow-up
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <Download className="h-4 w-4 mr-2" />
                Export Report
              </Button>
            </CardContent>
          </Card>

          {/* Session Info */}
          <Card>
            <CardHeader>
              <CardTitle>Session Info</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Created</span>
                <span>{format(new Date(consultation.createdAt), 'PPp')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Updated</span>
                <span>{format(new Date(consultation.updatedAt), 'PPp')}</span>
              </div>
              {consultation.audioDuration && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Recording</span>
                  <span>{formatDuration(consultation.audioDuration)}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
